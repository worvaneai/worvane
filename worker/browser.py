"""Small browser server that runs inside the worker's cloud computer."""
import base64, json, re, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from playwright.sync_api import sync_playwright

pw = sync_playwright().start()
browser = pw.chromium.launch(**({"executable_path": sys.argv[2]} if len(sys.argv) > 2 else {}))
ctx = browser.new_context(viewport={"width": 1280, "height": 800})
page = ctx.new_page()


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


def run(a):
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
    if a["do"] == "links":
        return links(2500, a.get("text", "")) or "No matching links."
    if a["do"] == "shot":
        return base64.b64encode(page.screenshot(type="jpeg", quality=52, timeout=8000)).decode()
    return "ERROR unknown action"


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        try:
            out = run(json.loads(self.rfile.read(int(self.headers["content-length"]))))
        except Exception as e:
            out = "ERROR " + str(e).split("\n")[0][:300]
        self.send_response(200)
        self.end_headers()
        self.wfile.write(out.encode())


HTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
