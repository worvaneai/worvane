"""Reads the user's files and writes documents. Usage: files.py read NAME [SHEET] | files.py make SOURCE.md OUT.docx|OUT.pdf"""
import re, sys


def read(name, sheet=None):
    ext = name.rsplit(".", 1)[-1].lower()
    if ext in ("xlsx", "xlsm", "csv", "tsv"):
        import pandas as pd
        if ext in ("csv", "tsv"):
            sheets = {"": pd.read_csv(name, sep=None, engine="python", encoding_errors="replace")}
        else:
            sheets = pd.read_excel(name, sheet_name=sheet or None)
            sheets = sheets if isinstance(sheets, dict) else {sheet: sheets}
        for s, d in sheets.items():
            print(f"{'SHEET ' + s + ', ' if s else ''}{len(d)} rows, {len(d.columns)} columns")
            print("Types:", ", ".join(f"{c} ({t})" for c, t in d.dtypes.items())[:1500])
            print("Empty cells:", int(d.isna().sum().sum()))
            print(d.head(12).to_csv(index=False)[:3000])
            if len(d) > 16:
                print("...\n" + d.tail(4).to_csv(index=False, header=False)[:900])
    elif ext == "docx":
        import docx
        d = docx.Document(name)
        print("\n".join(p.text for p in d.paragraphs))
        for t in d.tables:
            print("\n".join(" | ".join(c.text for c in r.cells) for r in t.rows))
    elif ext == "pdf":
        from pypdf import PdfReader
        r = PdfReader(name)
        for i, p in enumerate(r.pages[:60]):
            print(f"PAGE {i + 1} of {len(r.pages)}\n{p.extract_text()}\n")
    else:
        print(open(name, encoding="utf-8", errors="replace").read())


def blocks(md):
    """Headings, lists, tables and paragraphs."""
    L, i = md.replace("\r", "").split("\n"), 0
    while i < len(L):
        l = L[i].rstrip()
        i += 1
        if not l.strip() or re.fullmatch(r"\s*([-*_])\1{2,}\s*", l):
            continue
        if m := re.match(r"(#{1,4})\s+(.*)", l):
            yield "h", len(m[1]), m[2]
        elif m := re.match(r"\s*[-*•]\s+(.*)", l):
            yield "ul", 0, m[1]
        elif m := re.match(r"\s*(\d+)[.)]\s+(.*)", l):
            yield "ol", int(m[1]), m[2]
        elif l.lstrip().startswith("|") and i < len(L) and re.fullmatch(r"[\s|:-]+", L[i]):
            rows = [l]
            i += 1
            while i < len(L) and L[i].lstrip().startswith("|"):
                rows.append(L[i])
                i += 1
            rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
            n = len(rows[0])
            yield "t", n, [(r + [""] * n)[:n] for r in rows]
        else:
            yield "p", 0, l


def spans(s):
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r"\1 (\2)", s)
    for part in re.split(r"(\*\*.+?\*\*)", s):
        if part:
            yield (part[2:-2], True) if part.startswith("**") and part.endswith("**") and len(part) > 4 else (part, False)


def make_docx(md, out):
    import docx
    from docx.shared import Pt
    d = docx.Document()
    d.styles["Normal"].font.name = "Calibri"
    d.styles["Normal"].font.size = Pt(11)

    def put(p, s):
        for t, b in spans(s):
            p.add_run(t).bold = b

    for k, n, v in blocks(md):
        if k == "h":
            d.add_heading("".join(t for t, _ in spans(v)), 0 if n == 1 else n - 1)
        elif k == "t":
            t = d.add_table(len(v), n, style="Light Grid Accent 1")
            for r, row in enumerate(v):
                for c, cell in enumerate(row):
                    put(t.cell(r, c).paragraphs[0], cell)
            d.add_paragraph()
        else:
            put(d.add_paragraph(style={"ul": "List Bullet", "ol": "List Number"}.get(k)), v)
    d.save(out)


def make_pdf(md, out):
    import matplotlib, os
    from xml.sax.saxutils import escape
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
    f = os.path.join(matplotlib.get_data_path(), "fonts/ttf/")
    pdfmetrics.registerFont(TTFont("D", f + "DejaVuSans.ttf"))
    pdfmetrics.registerFont(TTFont("DB", f + "DejaVuSans-Bold.ttf"))
    pdfmetrics.registerFontFamily("D", normal="D", bold="DB", italic="D", boldItalic="DB")
    P = ParagraphStyle("p", fontName="D", fontSize=10.5, leading=16, spaceAfter=8)
    size = {1: 21, 2: 15, 3: 12.5, 4: 11}
    tx = lambda s: "".join(f"<b>{escape(t)}</b>" if b else escape(t) for t, b in spans(s))
    S = []
    for k, n, v in blocks(md):
        if k == "h":
            S.append(Paragraph(tx(v), ParagraphStyle("h", parent=P, fontName="DB", fontSize=size[n], leading=size[n] * 1.25, spaceBefore=0 if not S else 12, spaceAfter=7, keepWithNext=1)))
        elif k == "t":
            cell = ParagraphStyle("c", parent=P, fontSize=9, leading=12.5, spaceAfter=0)
            t = Table([[Paragraph(tx(c), cell) for c in r] for r in v], hAlign="LEFT", repeatRows=1)
            t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.5, colors.HexColor("#C9D0DA")), ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EEF1F5")), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
            S += [t, Spacer(1, 10)]
        elif k == "p":
            S.append(Paragraph(tx(v), P))
        else:
            S.append(Paragraph(tx(v), ParagraphStyle("l", parent=P, leftIndent=18, spaceAfter=4), bulletText="•" if k == "ul" else f"{n}."))
    SimpleDocTemplate(out, pagesize=letter, leftMargin=64, rightMargin=64, topMargin=60, bottomMargin=60, title=os.path.basename(out).rsplit(".", 1)[0]).build(S)


if sys.argv[1] == "read":
    read(*sys.argv[2:4])
else:
    text = open(sys.argv[2], encoding="utf-8").read()
    (make_pdf if sys.argv[3].endswith(".pdf") else make_docx)(text, sys.argv[3])
