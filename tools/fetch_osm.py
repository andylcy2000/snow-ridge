"""Download piste / lift / landmark geometry from OpenStreetMap (ODbL)."""
import sys, json, time, queue, urllib.request, urllib.parse, concurrent.futures as cf, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw"; OUT.mkdir(parents=True, exist_ok=True)
EP = ["https://overpass.private.coffee/api/interpreter", "https://overpass.openstreetmap.fr/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
FREE = queue.Queue()  # one request at a time per server
for u in EP: FREE.put(u)
def ask(body):
    for i in range(8):
        u = FREE.get()
        try:
            r = urllib.request.Request(u, urllib.parse.urlencode({"data": "[out:json][timeout:90];"+body}).encode(), {"User-Agent": "ski-terrain-prototype/0.1"})
            d = json.load(urllib.request.urlopen(r, timeout=100))
            if d.get("remark"): raise RuntimeError(d["remark"])
            return d
        except Exception as e: err = e; print("retry", u.split("/")[2], str(e)[:80], flush=True)
        finally: FREE.put(u)
        time.sleep(3+2*i)
    raise err
def q(name, body):
    f = OUT/f"{name}.json"
    if f.exists(): return name, "cached"
    try: d = ask(body)
    except Exception as e: return name, f"FAILED {e}"
    f.write_text(json.dumps(d, ensure_ascii=False), encoding="utf8"); return name, len(d["elements"])
jobs = []
for k, r in RESORTS.items():
    s,w,n,e = r["bbox"]; b = f"({s},{w},{n},{e})"; wide = f"({s-.25},{w-.3},{n+.25},{e+.3})"
    jobs.append((k+"_ski", f'(nwr["piste:type"]{b};nwr[aerialway]{b};nwr[landuse=winter_sports]{b};);out geom;' if k!="fuji" else f'(way[highway~"^(path|track|footway|steps)$"]{b};relation[route~"^(hiking|foot)$"]{b};);out geom;'))  # Mt. Fuji: the climbing routes are the runs
    jobs.append((k+"_ctx", f'(way[building]{b};way[highway~"^(primary|secondary|tertiary|residential|unclassified|service)$"]{b};way[natural=water]{b};way[waterway=river]{b};node[natural=peak]{b};node[tourism]{b};);out geom;'))
    jobs.append((k+"_peaks", f'node[natural~"^(peak|volcano)$"][name][ele]{wide};out;'))
if len(sys.argv)>1: jobs=[j for a in sys.argv[1:] for j in jobs if j[0].startswith(a) or j[0].endswith(a)]
with cf.ThreadPoolExecutor(2) as ex:
    for r in ex.map(lambda j: q(*j), jobs): print(*r, flush=True)
