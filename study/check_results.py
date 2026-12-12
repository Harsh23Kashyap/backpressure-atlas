"""Independent raw-trace scoreboard and projection check. No analyzer imports."""
import csv,json,itertools
from collections import deque
from pathlib import Path
words=Path('data/words.txt').read_text().split()
expected=[]
for n in range(1,5):
 for digits in itertools.product(range(4),repeat=n):
  if all(tuple(digits[i%d] for i in range(n))!=digits for d in range(1,n) if n%d==0):
   expected.append(''.join(map(str,digits)))
assert words==expected and len(words)==316
atlas=json.loads(Path('data/atlas.json').read_text())
for arm in range(3):
 with Path(f'results/arm{arm}.csv').open() as f:
  stream=csv.DictReader(f)
  for case,word in enumerate(words):
   queues=[deque() for _ in range(4)]; seq=[0]*4; counts=[0]*4; opportunity=[0,0]
   public=[]
   for cycle in range(176):
    r={k:int(v) for k,v in next(stream).items()}
    assert r['case']==case and r['cycle']==cycle
    assert r['vin']==(15 if cycle<160 else 0)
    assert r['ready']==(int(word[cycle%len(word)]) if cycle<160 else 3)
    for src in range(4):
     token=(src<<24)|seq[src]
     assert r[f'in{src}']==token
     if r['vin'] & r['rin'] & (1<<src):
      queues[src].append(token);seq[src]+=1
    delivered=[]
    for lane in range(2):
     fires=bool(r['ready'] & r['vout'] & (1<<lane))
     token=r[f'out{lane}']; src=token>>24
     delivered.append(src if fires else -1)
     if fires:
      assert src<4 and src%2==lane and queues[src] and queues[src].popleft()==token
     if 32<=cycle<160:
      opportunity[lane]+=bool(r['ready'] & (1<<lane))
      if fires: counts[src]+=1
    if 32<=cycle<160: public.append([r['ready'],*delivered])
   assert not any(queues)
   p=atlas['cases'][case]['arms'][arm]
   assert p['counts']==counts and p['trace']==public and p['opportunities']==opportunity and p['transfers']==sum(counts)
   assert p['nonservice']==[i for i,n in enumerate(counts) if not n and opportunity[i%2]]
   if word=='3': assert counts==[64]*4
  assert next(stream,None) is None
for arm in range(3):
 entries=[c['arms'][arm] for c in atlas['cases']]
 assert atlas['summary'][arm]=={'arm':arm,'cases_with_nonservice':sum(bool(e['nonservice']) for e in entries),'input_case_nonservice':sum(map(lambda e:len(e['nonservice']),entries)),'transfers':sum(e['transfers'] for e in entries)}
print('PASS: 948 arm-cases, 166848 cycles, complete token scoreboards, full-ready controls and public projections')
