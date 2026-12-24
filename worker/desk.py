"""The terminal and files of a user's own computer. Everything needs the token that only the owner's dashboard gets."""
import base64, fcntl, hmac, json, os, pty, re, select, signal, struct, sys, termios, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

PORT, HOME = int(sys.argv[1]), os.path.abspath(sys.argv[2])
TOKEN = os.environ.pop("DESK_TOKEN")
KEEP = 400_000  # output that a reopened terminal can still show
MOST = 50_000_000
terms, guard = {}, threading.Lock()


def first(name, says, how):
    """Opens an agent. One that is not on this computer yet is installed before that, once."""
    return f"command -v {name} >/dev/null || {{ printf '\\e[1mInstalling {says}\\e[0m\\nThis happens once.\\n\\n'; {how}; hash -r; clear; }}; command -v {name} >/dev/null && {name} || echo 'It could not be started. Open it again to try once more.'"


NPM = 'npm i -g --prefix "$HOME/.npm-global" --no-fund --no-audit --loglevel=error --update-notifier=false'
RUN = {
    "": "", "claude": "claude", "codex": "codex", "opencode": "opencode",
    "openclaw": first("openclaw", "OpenClaw, which takes about a minute", NPM + " --allow-scripts=openclaw openclaw@latest"),
    "hermes": first("hermes", "Hermes Agent, which takes about two minutes", "curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --non-interactive --skip-browser --skip-computer-use --no-gateway-service"),
    "gemini": first("gemini", "Gemini CLI, which takes under a minute", NPM + " @google/gemini-cli@latest"),
}


class Term:
    def __init__(self, cols, rows, run):
        self.buf, self.start, self.alive, self.cond = b"", 0, True, threading.Condition()
        self.pid, self.fd = pty.fork()
        if self.pid == 0:
            os.chdir(HOME)
            env = {k: v for k, v in os.environ.items() if not k.startswith(("BROWSER_", "DESK_"))}
            env.update(TERM="xterm-256color", COLORTERM="truecolor", LANG="C.UTF-8", HOME=HOME)
            env["PATH"] = f"{HOME}/.local/bin:{HOME}/.npm-global/bin:" + env.get("PATH", "")
            # An agent that ends leaves an ordinary shell behind.
            os.execvpe("bash", ["bash", "-lc", f"{run}; exec bash -l"] if run else ["bash", "-l"], env)
        self.size(cols, rows)
        threading.Thread(target=self.read, daemon=True).start()

    def size(self, cols, rows):
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", max(5, min(200, rows)), max(20, min(400, cols)), 0, 0))

    def read(self):
        while True:
            try:
                b = os.read(self.fd, 65536)
            except OSError:
                b = b""
            with self.cond:
                if b:
                    self.buf += b
                    if len(self.buf) > KEEP:
                        cut = len(self.buf) - KEEP
                        self.buf, self.start = self.buf[cut:], self.start + cut
                else:
                    self.alive = False
                self.cond.notify_all()
            if not b:
                try:
                    os.waitpid(self.pid, 0)
                except ChildProcessError:
                    pass
                return

    def since(self, at, wait):
        with self.cond:
            self.cond.wait_for(lambda: self.start + len(self.buf) > at or not self.alive, wait)
            end = self.start + len(self.buf)
            a = max(self.start, min(at, end))
            return {"at": end, "data": base64.b64encode(self.buf[a - self.start:]).decode(), "alive": self.alive}

    def keys(self, b):
        while b:
            select.select([], [self.fd], [], 5)
            b = b[os.write(self.fd, b[:4096]):]


def inside(p):
    """A path in the user's folder, also after links are followed."""
    full = os.path.realpath(os.path.join(HOME, p.lstrip("/")))
    if full != HOME and not full.startswith(HOME + os.sep):
        raise ValueError("That is outside your folder.")
    return full


def cpu():
    f = open("/proc/stat").readline().split()[1:]
    return int((sum(map(int, f)) - int(f[3]) - int(f[4])) * 1000 / os.sysconf("SC_CLK_TCK"))


FIRST = cpu()  # only the work since this computer was switched on


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def answer(self, code, body=b"", kind="application/json", extra=()):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        for k, v in (("content-type", kind), ("content-length", str(len(body))), ("access-control-allow-origin", "*"), ("access-control-allow-headers", "x-token, content-type"), ("access-control-allow-methods", "GET, POST"), ("access-control-max-age", "600"), ("cache-control", "no-store"), ("x-content-type-options", "nosniff"), *extra):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.answer(204)

    def go(self, post):
        u = urlparse(self.path)
        a = {k: v[0] for k, v in parse_qs(u.query).items()}
        n = int(self.headers.get("content-length") or 0)
        if not hmac.compare_digest(self.headers.get("x-token", "").encode(), TOKEN.encode()):
            self.close_connection = True
            return self.answer(403, {"error": "no"})
        if n > MOST:
            self.close_connection = True
            return self.answer(413, {"error": "The most is 50 MB."})
        body = self.rfile.read(n) if n else b""
        try:
            r = self.act(u.path, a, body, post)
            if r is not None:
                self.answer(200, r)
        except (KeyError, FileNotFoundError):
            self.answer(404, {"error": "That is gone."})
        except Exception as e:
            self.answer(400, {"error": str(e)[:200]})

    def do_GET(self):
        self.go(False)

    def do_POST(self):
        self.go(True)

    def act(self, path, a, body, post):
        if path == "/stat":
            return {"cpu": cpu() - FIRST, "terms": [k for k, t in terms.items() if t.alive]}
        if path == "/open" and post:
            o = json.loads(body)
            k = o["id"]
            if not re.fullmatch(r"[a-z]{1,12}", k) or o.get("run", "") not in RUN:
                raise ValueError("Unknown terminal.")
            with guard:
                if k not in terms or not terms[k].alive:
                    terms[k] = Term(int(o["cols"]), int(o["rows"]), RUN[o.get("run", "")])
                else:
                    terms[k].size(int(o["cols"]), int(o["rows"]))
            return {"ok": True}
        if path == "/out":
            return terms[a["id"]].since(int(a["at"]), 20)
        if path == "/keys" and post:
            terms[a["id"]].keys(body)
            return {"ok": True}
        if path == "/size" and post:
            o = json.loads(body)
            terms[o["id"]].size(int(o["cols"]), int(o["rows"]))
            return {"ok": True}
        if path == "/close" and post:
            t = terms.pop(a["id"])
            try:
                os.killpg(os.getpgid(t.pid), signal.SIGHUP)
            except OSError:
                pass
            return {"ok": True}
        if path == "/files":
            d = inside(unquote(a.get("path", "")))
            rows = []
            for e in os.scandir(d):
                if not e.name.startswith("."):
                    s = e.stat(follow_symlinks=False)
                    rows.append({"name": e.name, "dir": e.is_dir(follow_symlinks=False), "size": s.st_size, "at": int(s.st_mtime * 1000)})
            return {"rows": sorted(rows, key=lambda r: (not r["dir"], r["name"].lower()))[:500]}
        if path == "/file":
            p = inside(unquote(a["path"]))
            if post:
                with open(p, "wb") as f:
                    f.write(body)
                return {"ok": True}
            if os.path.getsize(p) > MOST:
                raise ValueError("The most is 50 MB.")
            self.answer(200, open(p, "rb").read(), "application/octet-stream")
            return None
        raise KeyError(path)


ThreadingHTTPServer(("0.0.0.0", PORT), H).serve_forever()
