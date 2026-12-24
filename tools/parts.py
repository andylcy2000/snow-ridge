"""web/data/hehuan/runs.json: the runs of 合歡山 and of the three maps that lead on to 太魯閣, in one list, with the frame of each map."""
import json
from pathlib import Path
D=Path(__file__).resolve().parent.parent/"web/data"; P=("hehuan","hehuan2","hehuan3","hehuan4"); out=dict(parts={},courses=[],lifts=0)
for p in P:
    m=json.load(open(D/p/"meta.json",encoding="utf8")); out["parts"][p]=dict(lat=m["lat"],lon=m["lon"],hx=(m["nx"]-1)*m["cell"]/2,hz=(m["nz"]-1)*m["cell"]/2); out["lifts"]+=len(m["lifts"])
    if p!="hehuan": print(p,"lifts",[l["name"]+"/"+l["type"] for l in m["lifts"]])
    for c in m["courses"]: out["courses"].append({k:c[k] for k in("name","level","len","max","top","bot","zone")}|dict(part=p,s=[round(v) for v in c["pts"][0][:2]],e=[round(v) for v in c["pts"][-1][:2]]))
n=[c["name"] for c in out["courses"]]; assert len(n)==len(set(n)),"two runs with one name"
(D/"hehuan/runs.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf8"); print(len(n),"runs")
