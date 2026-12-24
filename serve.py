"""Local static server for the game.  python serve.py [--open] [--dev]  ->  http://localhost:8765
--dev opens the page in developer mode (all resorts, jump to any part of the story).
--open starts Edge or Chrome in its own window on the high-performance GPU (own profile, normal browser untouched)."""
import http.server, functools, pathlib, sys, webbrowser, os, subprocess, urllib.request
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,".js":"text/javascript",".json":"application/json"}
    def end_headers(self): self.send_header("Cache-Control","no-cache"); super().end_headers()
    def log_message(self,*a): pass
class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address=os.name!="nt"  # Windows would let a second server take the same port
port=8765; url=f"http://localhost:{port}"; page=url+("/?dev" if "--dev" in sys.argv else "")
def launch():
    env=os.environ.get
    for root in (env("ProgramFiles(x86)"),env("ProgramFiles"),env("LOCALAPPDATA")):
        for exe in (r"Google\Chrome\Application\chrome.exe",r"Microsoft\Edge\Application\msedge.exe"):
            p=pathlib.Path(root or "")/exe
            if root and p.exists():
                prof=pathlib.Path(env("LOCALAPPDATA") or ".")/"SkiGameBrowser"
                subprocess.Popen([str(p),"--force_high_performance_gpu",f"--app={page}",f"--user-data-dir={prof}","--start-maximized","--no-first-run","--no-default-browser-check"]); return
    webbrowser.open(page)
def ours():
    """is it this game that answers on the port?"""
    try: return "雪稜" in urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url,timeout=4).read(600).decode("utf-8","replace")
    except OSError: return False
if __name__=="__main__":
    try: s=Server(("127.0.0.1",port),functools.partial(H,directory=str(pathlib.Path(__file__).parent/"web")))
    except OSError: s=None
    if not s and not ours(): sys.exit(f"Port {port} is used by another program. Close that program, then start the game again.")
    if "--open" in sys.argv: launch()
    if s: print(url,flush=True); s.serve_forever()
    else: print("already running:",url)
