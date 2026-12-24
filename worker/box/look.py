"""Opens a finished site the way a visitor would, and tells the builder what is wrong with it."""
import base64, functools, json, os, re, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

if os.path.isdir("/vercel/sandbox/.browsers"):
    os.environ["PLAYWRIGHT_BROWSERS_PATH"] = "/vercel/sandbox/.browsers"
from playwright.sync_api import sync_playwright

ROOT, RULES, ALLOW = "site", open(".rules").read(), json.loads(open(".allow").read())


class Site(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Content-Security-Policy", RULES)
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def log_message(self, *a):
        pass


web = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Site, directory=ROOT))
threading.Thread(target=web.serve_forever, daemon=True).start()
home = f"http://127.0.0.1:{web.server_port}/"
pages = sorted(os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(ROOT) for f in fs if f.endswith(".html"))
pages.sort(key=lambda p: (p != "index.html", p))
have = {os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(ROOT) for f in fs}
found, shots = [], []


def say(page, text):
    line = f"{page}: {text}"[:400]
    if line not in found and len(found) < 30:
        found.append(line)


with sync_playwright() as pw:
    chrome = os.environ.get("CHROME")
    browser = pw.chromium.launch(**({"executable_path": chrome} if chrome else {}))
    for name, size in (("desktop", (1280, 860)), ("phone", (390, 844))):
        ctx = browser.new_context(viewport={"width": size[0], "height": size[1]}, is_mobile=name == "phone", has_touch=name == "phone")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith((home, "data:", "blob:")) or any(re.match(rf"https://{re.escape(h)}/", r.request.url) for h in ALLOW) else r.abort())
        for path in pages[:6]:
            page = ctx.new_page()
            page.on("pageerror", lambda e, p=path: say(p, "error in the script: " + str(e)))
            page.on("console", lambda m, p=path: m.type == "error" and "favicon" not in m.text + str(m.location) and say(p, "console: " + m.text))
            page.on("dialog", lambda d: d.dismiss())
            try:
                page.goto(home + path, wait_until="load", timeout=15000)
                page.wait_for_timeout(900)
                r = page.evaluate("""(full) => {
                  const w = document.documentElement, o = [];
                  if (w.scrollWidth > full + 1) { const wide = [...document.body.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > full + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 3).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')); o.push('wider than the screen by ' + (w.scrollWidth - full) + 'px' + (wide.length ? ', because of ' + wide.join(', ') : '')); }
                  for (const i of document.images) if (i.complete && !i.naturalWidth) o.push('picture does not load: ' + (i.getAttribute('src') || '').slice(0, 80));
                  if (!document.title) o.push('has no title');
                  if (document.body.innerText.trim().length < 20 && !document.querySelector('canvas,svg,img,button,input')) o.push('looks empty');
                  const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
                  for (const l of links) if (l.startsWith('#') && l.length > 1 && !document.getElementById(decodeURIComponent(l.slice(1)))) o.push('link goes nowhere: ' + l);
                  return { o, links };
                }""", size[0])
                for x in r["o"]:
                    say(path, f"{x} ({name})")
                for l in r["links"]:
                    if re.match(r"^(https?:|mailto:|tel:|#|javascript:|data:)", l) or not l:
                        continue
                    t = os.path.normpath(os.path.join(os.path.dirname(path), l.split("#")[0].split("?")[0])) if l.split("#")[0].split("?")[0] else path
                    if t not in have and t + ".html" not in have and os.path.join(t, "index.html") not in have and t != ".":
                        say(path, "link goes nowhere: " + l[:80])
                if path == pages[0]:
                    tall = min(page.evaluate("document.documentElement.scrollHeight"), size[1] * 4)
                    shots.append(base64.b64encode(page.screenshot(type="jpeg", quality=55, full_page=True, clip={"x": 0, "y": 0, "width": size[0], "height": max(tall, size[1])})).decode())
            except Exception as e:
                say(path, "did not open: " + str(e).split("\n")[0])
            page.close()
        ctx.close()
    browser.close()
print(json.dumps({"found": found, "shots": shots, "pages": pages}))
