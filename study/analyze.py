"""Aggregate measured output handshakes; raw evidence remains authoritative."""
import csv, json
from pathlib import Path

words=Path('data/words.txt').read_text().split()
cases=[{'id':i,'word':w,'arms':[]} for i,w in enumerate(words)]
for arm in range(3):
 rows=list(csv.DictReader(Path(f'results/arm{arm}.csv').open()))
 assert len(rows)==316*176
 for case in cases:
  chunk=rows[case['id']*176:(case['id']+1)*176]
  counts=[0]*4; opportunities=[0]*2
  trace=[]
  for raw in chunk:
   r={k:int(v) for k,v in raw.items()}
   assert r['case']==case['id']
   delivered=[]
   for lane in range(2):
    fire=(r['ready'] & r['vout']) & (1<<lane)
    delivered.append(r[f'out{lane}']>>24 if fire else -1)
    if 32<=r['cycle']<160:
     opportunities[lane]+=bool(r['ready'] & (1<<lane))
     if fire: counts[delivered[-1]]+=1
   if 32<=r['cycle']<160:
    trace.append([r['ready'],*delivered])
  case['arms'].append({'counts':counts,'opportunities':opportunities,'nonservice':[i for i in range(4) if opportunities[i%2]>0 and counts[i]==0],'transfers':sum(counts),'trace':trace})
summary=[]
for a in range(3):
 summary.append({'arm':a,'cases_with_nonservice':sum(bool(c['arms'][a]['nonservice']) for c in cases),'input_case_nonservice':sum(len(c['arms'][a]['nonservice']) for c in cases),'transfers':sum(c['arms'][a]['transfers'] for c in cases)})
comparisons=[]
for a,b in [(0,1),(0,2),(1,2)]:
 differences=[c['arms'][b]['transfers']-c['arms'][a]['transfers'] for c in cases]
 comparisons.append({'from':a,'to':b,'transfer_wins':sum(d>0 for d in differences),'transfer_losses':sum(d<0 for d in differences),'ties':sum(d==0 for d in differences)})
Path('results/summary.json').write_text(json.dumps({'arms':summary,'comparisons':comparisons},indent=2)+'\n')
Path('data/atlas.json').write_text(json.dumps({'cases':cases,'summary':summary,'comparisons':comparisons},separators=(',',':'))+'\n')
print(json.dumps({'arms':summary,'comparisons':comparisons},indent=2))
