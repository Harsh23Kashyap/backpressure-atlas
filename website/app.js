"use strict";
const $ = (id) => document.getElementById(id);
const names = ["Grouped", "Buffered", "Per lane"];
const source = "aeb3e323e43b152e2d4a0bb490568bb2495be55e";
let atlas,
  selected,
  arm = 0,
  cycle = 0,
  timer,
  remaining = 0,
  oldNote = null;
let notes = {},
  storageIssue = "";
try {
  notes = JSON.parse(localStorage.getItem("backpressure-notes-v1") || "{}");
  if (!notes || Array.isArray(notes) || typeof notes !== "object")
    throw Error("Unexpected note format");
} catch {
  notes = {};
  storageIssue =
    "Saved notes could not be read. New notes can still be exported.";
  $("notice").textContent = storageIssue;
}
function noteFor(word) {
  return typeof notes[word] === "string" ? notes[word] : "";
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Play 16 cycles";
}
function candidates() {
  return atlas.cases.filter(
    (c) =>
      $("filter").value === "all" ||
      Boolean(c.arms[0].nonservice.length) === ($("filter").value === "uneven"),
  );
}
function options() {
  if (!atlas) return;
  const choices = candidates();
  $("pattern").replaceChildren(
    ...choices.map(
      (c) =>
        new Option(
          `${c.word} · ${c.arms[0].nonservice.length ? "uneven" : "no nonservice"}`,
          c.id,
        ),
    ),
  );
  if (!choices.length) {
    stop();
    selected = undefined;
    selectionAvailability(false);
    $("selection").textContent =
      "No saved patterns match this view. Choose All 316 patterns to continue.";
    $("case-title").textContent = "No pattern selected";
    for (const id of ["flow", "tape", "counts", "comparison"])
      $(id).replaceChildren();
    for (const id of ["verdict", "cycle-status"]) $(id).textContent = "";
    $("flow").setAttribute("hidden", "");
    return;
  }
  $("flow").removeAttribute("hidden");
  selectionAvailability(true);
  if (!choices.some((c) => c.id === selected?.id)) selected = choices[0];
  $("pattern").value = selected.id;
  $("selection").textContent =
    `${choices.length} patterns in this view. Rotations retain their reset phase.`;
  render();
}
function svgNode(tag, attrs, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
  if (text !== undefined) node.textContent = text;
  return node;
}
function draw() {
  if (!selected) return;
  const dark = document.documentElement.dataset.theme === "dark";
  const ink = dark ? "#edf2f1" : "#253d4b";
  const idle = dark ? "#8da1ac" : "#748793";
  const active = dark ? "#b4cbe6" : "#304f70";
  const record = selected.arms[arm].trace[cycle];
  const svg = $("flow"),
    width = Math.max(230, svg.clientWidth);
  const scale =
    Number(
      getComputedStyle(document.documentElement).getPropertyValue(
        "--font-scale",
      ),
    ) || 1;
  const vertical = width < 560 * scale;
  const sx = (value) => (value * width) / 640;
  svg.setAttribute("viewBox", `0 0 ${width} ${vertical ? 374 : 300}`);
  svg.dataset.layout = vertical ? "vertical" : "horizontal";
  svg.replaceChildren(
    svgNode("title", { id: "flow-title" }, "Selected-cycle arbitration flow"),
    svgNode(
      "desc",
      { id: "flow-desc" },
      "Inputs 0 and 2 feed lane 0. Inputs 1 and 3 feed lane 1. Highlighted rails indicate accepted tokens.",
    ),
  );
  const add = (tag, attrs, value) => {
    const node = svgNode(tag, attrs, value);
    svg.append(node);
    return node;
  };
  const label = (x, y, value, size = 14, fill = ink) =>
    svgNode(
      "text",
      { x, y, "text-anchor": "middle", fill, "font-size": size * scale },
      value,
    );
  const moduleX = vertical ? (width - Math.min(190, width - 32)) / 2 : sx(248);
  const moduleWidth = vertical ? Math.min(190, width - 32) : sx(130);
  add("rect", {
    x: moduleX,
    y: vertical ? 160 : 55,
    width: moduleWidth,
    height: vertical ? 60 : 190,
    rx: 8,
    fill: dark ? "#344e5e" : "#e2e8ec",
    stroke: idle,
  });
  svg.append(
    label(
      vertical ? width / 2 : sx(313),
      vertical ? 184 : 135,
      arm === 2 ? "Per-lane" : "Shared group",
      16,
    ),
  );
  svg.append(
    label(
      vertical ? width / 2 : sx(313),
      vertical ? 209 : 159,
      arm === 1 ? "2-slot outputs" : "round-robin",
    ),
  );
  const order = [0, 1, 2, 3].sort(
    (a, b) =>
      Number(record[(a % 2) + 1] === a) - Number(record[(b % 2) + 1] === b),
  );
  for (const src of order) {
    const lane = src % 2,
      fire = record[lane + 1] === src;
    const group = svgNode("g", {
      "data-source": src,
      ...(fire ? { class: "rail-pulse" } : {}),
    });
    let d, boxX, boxY, boxWidth, textX, textY;
    if (vertical) {
      boxWidth = (width - 36) / 2;
      boxX = lane ? width - 12 - boxWidth : 12;
      boxY = src < 2 ? 22 : 82;
      textX = boxX + boxWidth / 2;
      textY = boxY + 23;
      const entry = width * (lane ? 0.62 : 0.38),
        exit = width * (lane ? 0.62 : 0.38);
      const output = lane ? width - 12 - boxWidth / 2 : 12 + boxWidth / 2;
      if (src < 2) {
        const inner = lane ? boxX : boxX + boxWidth,
          bus = width / 2 + (lane ? 4 : -4);
        d = `M ${inner} ${boxY + 18} H ${bus} V 133 Q ${bus} 147 ${entry} 160`;
      } else d = `M ${textX} ${boxY + 36} Q ${textX} 142 ${entry} 160`;
      d += ` M ${exit} 220 Q ${exit} 238 ${output} 250`;
    } else {
      const y = 48 + src * 65,
        end = lane ? 210 : 90;
      d = `M ${sx(135)} ${y} C ${sx(210)} ${y} ${sx(205)} ${end} ${sx(270)} ${end} L ${sx(470)} ${end}`;
      boxX = sx(23);
      boxY = y - 18;
      boxWidth = sx(110);
      textX = sx(78);
      textY = y + 5;
    }
    group.append(
      svgNode("path", {
        d,
        fill: "none",
        stroke: fire ? active : idle,
        "stroke-width": fire ? 5 : 1.5,
        "stroke-dasharray": fire ? "none" : "4 5",
      }),
    );
    group.append(
      svgNode("rect", {
        x: boxX,
        y: boxY,
        width: boxWidth,
        height: 36,
        rx: 6,
        fill: fire ? active : dark ? "#233440" : "#edf0ef",
        stroke: fire ? active : idle,
      }),
    );
    group.append(
      label(
        textX,
        textY,
        `Input ${src}`,
        14,
        fire ? (dark ? "#233440" : "#ffffff") : ink,
      ),
    );
    svg.append(group);
  }
  for (let lane = 0; lane < 2; lane++) {
    const ready = Boolean(record[0] & (1 << lane));
    const boxWidth = vertical ? (width - 36) / 2 : sx(145);
    const x = vertical ? (lane ? width - 12 - boxWidth : 12) : sx(470);
    const y = vertical ? 250 : lane ? 183 : 63,
      center = x + boxWidth / 2;
    add("rect", {
      x,
      y,
      width: boxWidth,
      height: 54,
      rx: 7,
      fill: "none",
      stroke: ready ? active : idle,
      "stroke-width": ready ? 2 : 1,
      "data-lane": lane,
    });
    svg.append(label(center, y + 20, `Lane ${lane}`, 16));
    svg.append(label(center, y + 44, ready ? "Ready" : "Paused"));
  }
  if (vertical) {
    svg.append(label(width / 2, 332, `Measured cycle ${cycle + 1} / 128`));
    svg.append(label(width / 2, 355, `${names[arm]} · saved RTL trace`));
  } else
    svg.append(
      label(
        width / 2,
        285,
        `Saved measured cycle ${cycle + 1} · ${names[arm]}`,
      ),
    );
}
function render() {
  stop();
  const a = selected.arms[arm];
  $("case-title").textContent =
    `Pattern ${selected.word} · period ${selected.word.length}`;
  $("verdict").textContent = !a.opportunities.some(Boolean)
    ? "Neither lane is ready in this pattern. No input had a service opportunity in the measured window."
    : a.nonservice.length
      ? `${a.nonservice.length === 1 ? "Input" : "Inputs"} ${a.nonservice.join(" and ")} received no tokens in the measured window despite readiness on their lane.`
      : "Every input with a ready opportunity received tokens in the measured window.";
  $("comparison").replaceChildren(
    ...selected.arms.map((s, i) => {
      const d = document.createElement("div");
      d.className = "compact";
      const n = document.createElement("span");
      n.textContent = names[i];
      const v = document.createElement("strong");
      v.textContent = `${s.nonservice.length} unserved`;
      d.append(n, v);
      return d;
    }),
  );
  $("counts").replaceChildren(
    ...a.counts.map((n, i) => {
      const d = document.createElement("div");
      d.className = `count${a.nonservice.includes(i) ? " zero" : ""}`;
      const label = document.createElement("span");
      label.textContent = `Input ${i}`;
      const value = document.createElement("strong");
      value.textContent = n;
      const unit = document.createElement("span");
      unit.textContent = a.opportunities[i % 2] ? "tokens" : "lane never ready";
      d.append(label, value, unit);
      return d;
    }),
  );
  document
    .querySelectorAll("[data-arm]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.arm) === arm),
    );
  $("note-text").textContent =
    typeof notes[selected.word] === "string" && notes[selected.word]
      ? notes[selected.word]
      : "No note for this pattern.";
  $("undo").disabled = !oldNote;
  tick();
}
function tick() {
  $("cycle").value = cycle;
  $("cycle").setAttribute(
    "aria-valuetext",
    `Measured cycle ${cycle + 1} of 128`,
  );
  $("cycle-number").textContent = `${cycle + 1} / 128`;
  $("prev").disabled = cycle === 0;
  $("next").disabled = cycle === 127;
  $("tape").replaceChildren(
    ...[...selected.word].map((mask, i) => {
      const span = document.createElement("span");
      span.textContent = mask;
      span.className =
        i === (32 + cycle) % selected.word.length ? "current" : "";
      return span;
    }),
  );
  const t = selected.arms[arm].trace[cycle];
  $("cycle-status").textContent =
    `Cycle ${cycle + 1}: ${[0, 1].map((l) => `lane ${l} ${t[l + 1] >= 0 ? `accepted input ${t[l + 1]}` : t[0] & (1 << l) ? "ready, no transfer" : "paused"}`).join("; ")}.`;
  draw();
}
function selectionAvailability(available) {
  for (const element of document.querySelectorAll(
    "[data-arm], #pattern, #cycle, #play, #edit, #export",
  ))
    element.disabled = !available;
  if (!available)
    for (const id of ["prev", "next", "undo"]) $(id).disabled = true;
}
function clearEvidence() {
  stop();
  atlas = selected = undefined;
  $("workspace").hidden = true;
  selectionAvailability(false);
  $("filter").disabled = true;
  for (const id of ["pattern", "flow", "tape", "counts", "comparison"])
    $(id).replaceChildren();
}
async function load(retrying = false) {
  const retry = $("retry");
  if (retrying && retry.getAttribute("aria-disabled") === "true") return;
  if (retrying) retry.setAttribute("aria-disabled", "true");
  clearEvidence();
  if (!retrying) $("error").hidden = true;
  $("load").hidden = false;
  try {
    const response = await fetch("atlas.json");
    if (!response.ok) throw Error(response.status);
    const value = await response.json();
    if (
      value.cases?.length !== 316 ||
      value.cases.some(
        (c) =>
          !c ||
          typeof c.word !== "string" ||
          c.arms?.length !== 3 ||
          c.arms.some(
            (a) =>
              !a ||
              a.trace?.length !== 128 ||
              a.counts?.length !== 4 ||
              a.opportunities?.length !== 2 ||
              !Array.isArray(a.nonservice) ||
              a.trace.some(
                (t) =>
                  !Array.isArray(t) ||
                  t.length !== 3 ||
                  !t.every(Number.isInteger),
              ),
          ),
      )
    )
      throw Error("Incomplete saved atlas");
    atlas = value;
    selected =
      atlas.cases.find((c) => c.word === "13") ||
      atlas.cases.find((c) => c.arms[0].nonservice.length);
    $("workspace").hidden = false;
    $("filter").disabled = false;
    $("export").disabled = false;
    options();
    if (document.activeElement === retry) $("pattern").focus({ preventScroll: true });
    $("error").hidden = true;
  } catch {
    clearEvidence();
    $("error").hidden = false;
  } finally {
    if (retrying) retry.removeAttribute("aria-disabled");
    $("load").hidden = true;
  }
}
$("retry").addEventListener("click", () => load(true));
$("filter").addEventListener("change", options);
$("pattern").addEventListener("change", () => {
  selected = atlas.cases[Number($("pattern").value)];
  cycle = 0;
  render();
});
document.querySelectorAll("[data-arm]").forEach((b) =>
  b.addEventListener("click", () => {
    arm = Number(b.dataset.arm);
    render();
  }),
);
$("prev").addEventListener("click", () => {
  stop();
  cycle = Math.max(0, cycle - 1);
  tick();
});
$("next").addEventListener("click", () => {
  stop();
  cycle = Math.min(127, cycle + 1);
  tick();
});
$("cycle").addEventListener("input", () => {
  stop();
  cycle = Number($("cycle").value);
  tick();
});
$("play").addEventListener("click", () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("notice").textContent =
      "Reduced motion is enabled. Use Previous, Next or the cycle slider.";
    return;
  }
  if (cycle === 127) {
    cycle = 0;
    tick();
  }
  remaining = Math.min(16, 127 - cycle);
  $("play").textContent = "Pause";
  timer = setInterval(() => {
    cycle++;
    remaining--;
    tick();
    if (!remaining || cycle === 127) stop();
  }, 450);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting) stop();
}).observe($("flow"));
$("edit").addEventListener("click", () => {
  stop();
  $("note").value = noteFor(selected.word);
  $("storage-status").textContent = storageIssue;
  $("ui-editor-modal").showModal();
});
$("ui-editor-modal").addEventListener("close", () => {
  if ($("ui-editor-modal").returnValue !== "save") return;
  oldNote = { word: selected.word, value: notes[selected.word] };
  notes[selected.word] = $("note").value;
  persist();
  $("undo").disabled = false;
  $("note-text").textContent =
    typeof notes[selected.word] === "string" && notes[selected.word]
      ? notes[selected.word]
      : "No note for this pattern.";
  $("undo").disabled = !oldNote;
});
function persist() {
  try {
    localStorage.setItem("backpressure-notes-v1", JSON.stringify(notes));
    storageIssue = "";
    $("notice").textContent = "Note saved in this browser.";
    return true;
  } catch {
    storageIssue =
      "Browser storage is unavailable. Your note remains in this tab and can be exported.";
    $("notice").textContent = storageIssue;
    return false;
  }
}
$("undo").addEventListener("click", () => {
  if (!oldNote) return;
  if (oldNote.value === undefined) delete notes[oldNote.word];
  else notes[oldNote.word] = oldNote.value;
  const persisted = persist();
  oldNote = null;
  $("undo").disabled = true;
  render();
  if (persisted) $("notice").textContent = "Last note save undone.";
});
$("export").addEventListener("click", () => {
  const packet = {
    title: "Backpressure atlas regression",
    upstream_commit: source,
    protocol_commit: "8d20ce6",
    aggregation_freeze: "b75790f",
    case_id: selected.id,
    ready_word: selected.word,
    reset_cycles: 2,
    warmup_cycles: 32,
    measured_cycles: 128,
    drain_cycles: 16,
    selected_configuration: names[arm],
    selected_cycle: cycle + 1,
    arms: selected.arms.map((a, i) => ({ configuration: names[i], ...a })),
    reviewer_note: noteFor(selected.word),
    limits:
      "Saved CPU RTL component traces; no full-GPU speedup or infinite-starvation claim.",
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(packet, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `backpressure-pattern-${selected.word}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("notice").textContent =
    "Regression JSON exported with all three saved traces.";
});
$("theme").addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme").textContent = dark ? "Light" : "Dark";
  $("theme").setAttribute("aria-pressed", dark);
  if (selected) draw();
});
let scale = 1;
$("font").addEventListener("click", () => {
  scale = scale === 1 ? 1.15 : scale === 1.15 ? 1.3 : 1;
  document.documentElement.style.setProperty("--font-scale", scale);
  if (selected) draw();
  $("font").textContent = scale === 1 ? "A+" : `${Math.round(scale * 100)}%`;
  $("font").setAttribute(
    "aria-label",
    $("font").textContent + " " + (scale === 1
      ? "Increase text size"
      : scale === 1.15
        ? "Increase text size to 130 percent"
        : "Reset text size to 100 percent"),
  );
});
load();

matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    if (event.matches) stop();
  },
);
let resizeFrame;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(draw);
});
