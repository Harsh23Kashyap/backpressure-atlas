import hashlib,json
from pathlib import Path
for name,digest in json.loads(Path('EVIDENCE_SEAL.json').read_text()).items():
 assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,name
assert Path('website/atlas.json').read_bytes()==Path('data/atlas.json').read_bytes()
for a in range(3):
 assert Path(f'results/arm{a}.csv').read_bytes()==Path(f'results/fresh/arm{a}.csv').read_bytes()
print('PASS: frozen evidence hashes, fresh byte equality and website data projection')
