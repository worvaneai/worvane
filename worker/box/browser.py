"""The browser inside a worker's cloud computer. The worker and, during a take-over, the user both drive it through here."""
import base64, hmac, json, os, re, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

PORT = int(sys.argv[1])
CHROME = sys.argv[2] if len(sys.argv) > 2 else ""
TOKEN = os.environ.pop("BROWSER_TOKEN", "")  # everything that comes in from outside has to carry it

pw = sync_playwright().start()
options = {"executable_path": CHROME} if CHROME else {}
screen = {"width": 1280, "height": 800}
# On a user's own computer the browser keeps its sign-ins in a folder. A worker's computer starts empty.
PROFILE = os.environ.pop("BROWSER_PROFILE", "")
ctx = pw.chromium.launch_persistent_context(PROFILE, viewport=screen, **options) if PROFILE else pw.chromium.launch(**options).new_context(viewport=screen)
page = ctx.pages[0] if ctx.pages else ctx.new_page()
hold = {"on": False, "seen": 0.0, "used": False}


def lines():
    return [l.strip() for l in page.inner_text("body").split("\n") if l.strip()]


def links(limit, text=""):
    """Links in the page's own content come first, then the menus."""
    found = page.evaluate("""() => { const m = document.querySelector('main,[role=main],#main,#content,article');
      const get = r => r ? [...r.querySelectorAll('a[href]')].map(x => [x.innerText.trim().replace(/\\s+/g, ' '), x.href.split('#')[0]]) : [];
      return [...get(m), ...get(document)]; }""")
    seen, out, n = {page.url.split("#")[0]}, [], 0
    for name, href in found:
        row = f"{name[:70]} -> {href}"
        if name and href.startswith("http") and href not in seen and text.lower() in row.lower() and n + len(row) < limit:
            seen.add(href)
            out.append(row)
            n += len(row) + 1
    return "\n".join(out)


def picture():
    return page.screenshot(type="jpeg", quality=52, timeout=8000)


def holding():
    # A closed tab must not keep the worker waiting.
    if hold["on"] and time.time() - hold["seen"] > 25:
        hold["on"] = False
    return hold["on"]


def run(a):
    global page
    if a["do"] == "state":
        return json.dumps({"hold": holding(), "used": hold["used"]})
    if a["do"] in ("open", "find", "links"):
        if holding():
            return "HOLD"
        note = ""
        if hold["used"]:
            hold["used"] = False
            note = f"NOTE The user used the browser and left it on this page: {page.url}\n" + "\n".join(lines())[:2500] + "\n\nWHAT YOU ASKED FOR\n"
        return note + work(a)
    if a["do"] == "shot":
        return base64.b64encode(picture()).decode()
    return "ERROR unknown action"


def work(a):
    global page
    if a["do"] == "open":
        if not re.match(r"https?://", a["url"]):
            return "ERROR only http and https addresses can be opened"
        # A new tab, so that the page already open stays usable when this one fails.
        new = ctx.new_page()
        try:
            r = new.goto(a["url"], timeout=12000, wait_until="domcontentloaded")
            new.wait_for_timeout(1200)
        except Exception:
            new.close()
            raise
        page.close()
        page = new
        head = f"[{r.status if r else '?'}] {page.url}\n{page.title()}\n\n"
        return head + "\n".join(lines())[: a.get("max", 4200)] + "\n\nLINKS\n" + links(1800)
    if a["do"] == "find":
        try:
            rx = re.compile(a["text"], re.I)
        except re.error:
            rx = re.compile(re.escape(a["text"]), re.I)
        L, keep = lines(), set()
        for i, l in enumerate(L):
            if rx.search(l):
                keep.update(range(max(0, i - 1), min(len(L), i + 3)))
        return "\n".join(L[i] for i in sorted(keep))[: a.get("max", 3500)] or "Nothing on this page matches."
    return links(2500, a.get("text", "")) or "No matching links."


KEYS = {"Enter", "Backspace", "Tab", "Escape", "Delete", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"}


def hand(a):
    """What the user does with the mouse and keyboard. Only during a take-over."""
    global page
    k = a.get("do")
    if k == "hold":
        hold.update(on=bool(a.get("on")), seen=time.time())
        if a.get("on"):
            hold["used"] = True
        return
    if not holding():
        return
    if len(ctx.pages) > 1:  # a click may have opened a new tab
        page = ctx.pages[-1]
    if k == "click":
        page.mouse.click(max(0, min(1280, float(a["x"]))), max(0, min(800, float(a["y"]))))
    elif k == "scroll":
        page.mouse.wheel(0, max(-3000, min(3000, float(a["y"]))))
    elif k == "type":
        page.keyboard.insert_text(str(a["text"])[:2000])
    elif k == "key" and a.get("key") in KEYS:
        page.keyboard.press(a["key"])
    elif k == "go" and re.match(r"https?://", str(a.get("url"))):
        page.goto(a["url"], timeout=15000, wait_until="domcontentloaded")
    elif k == "back":
        page.go_back(timeout=8000, wait_until="domcontentloaded")
    page.wait_for_timeout(120)


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def answer(self, code, body=b"", kind="text/plain; charset=utf-8", extra=()):
        self.send_response(code)
        for k, v in (("content-type", kind), ("content-length", str(len(body))), ("access-control-allow-origin", "*"), ("access-control-allow-headers", "content-type"), ("cache-control", "no-store"), *extra):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        t = parse_qs(urlparse(self.path).query).get("t", [""])[0]
        return not TOKEN or hmac.compare_digest(t.encode(), TOKEN.encode())

    def do_OPTIONS(self):
        self.answer(204)

    def do_GET(self):
        if not self.allowed():
            return self.answer(403)
        if hold["on"]:
            hold["seen"] = time.time()
        try:
            self.answer(200, picture(), "image/jpeg")
        except Exception:
            self.answer(503)

    def do_POST(self):
        if not self.allowed():
            return self.answer(403)
        a = {}
        try:
            a = json.loads(self.rfile.read(min(int(self.headers["content-length"]), 200_000)))
            if urlparse(self.path).path == "/hand":
                hand(a)
                out = json.dumps({"hold": hold["on"], "url": page.url})
            else:
                out = run(a)
        except Exception as e:
            out = "ERROR " + str(e).split("\n")[0][:300]
        self.answer(200, out.encode())


HTTPServer(("0.0.0.0" if TOKEN else "127.0.0.1", PORT), H).serve_forever()
