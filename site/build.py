#!/usr/bin/env python3
"""Makes the website (selfkeeper.app) from this folder: python site/build.py OUT_FOLDER

The pages here are copied as they are. The menu and footer of the privacy pages come from index.html, and their text is written from mobile/store/privacy-policy.md
and packaging/store/privacy-policy.md, so the apps' policies and the website's are one text. GitHub publishes the result (.github/workflows/site.yml). Standard library only.
"""
import hashlib
import html
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
POLICY = HERE.parent / "mobile" / "store" / "privacy-policy.md"
COMPUTER_POLICY = HERE.parent / "packaging" / "store" / "privacy-policy.md"
ADDRESS = "https://selfkeeper.app"

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{about}">
<link rel="canonical" href="{address}{path}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/style.css">
<script src="/site.js" defer></script>
</head>
<body class="plain">

<a class="skip" href="#main">Skip the menu</a>
{menu}

<main id="main" class="text">
{body}
</main>

{footer}

</body>
</html>
"""


def part(name):
    """The menu or the footer of the home page, so every page has the same one."""
    home = (HERE / "index.html").read_text(encoding="utf-8")
    return home.split(f"<!-- {name} -->\n")[1].split(f"\n<!-- /{name} -->")[0]


def words(text):
    """A line of the policy as HTML: [text](link) and bare links become links."""
    out, last = [], 0
    for found in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|(https?://[^\s<]+[^\s<.,;:)])", text):
        out.append(html.escape(text[last:found.start()], quote=False))
        link = found.group(2) or found.group(3)
        out.append(f'<a href="{html.escape(link)}">{html.escape(found.group(1) or link, quote=False)}</a>')
        last = found.end()
    return "".join(out) + html.escape(text[last:], quote=False)


def policy_page(text, path="/privacy/", about="Selfkeeper doesn't collect any information about you. It keeps what it reads on your phone and sends it nowhere."):
    """The privacy policy's Markdown (titles, paragraphs and lists) as the website's page."""
    body, items, title = [], [], "Privacy policy"

    def close_list():
        if items:
            body.append("  <ul>\n" + "".join(f"    <li>{item}</li>\n" for item in items) + "  </ul>")
            items.clear()

    for line in text.splitlines():
        line = line.strip()
        if line.startswith("- "):
            items.append(words(line[2:]))
            continue
        close_list()
        if line.startswith("# "):
            title = line[2:]
            body.append(f"  <h1>{words(title)}</h1>")
        elif line.startswith("## "):
            body.append(f"  <h2>{words(line[3:])}</h2>")
        elif line.startswith("Last updated:"):
            body.append(f'  <p class="date">{words(line)}</p>')
        elif line:
            body.append(f"  <p>{words(line)}</p>")
    close_list()
    return page(path, title, about, body)


def page(path, title, about, body):
    return PAGE.format(title=html.escape(title, quote=False), about=html.escape(about), address=ADDRESS, path=path, body="\n".join(body),
                       menu=part("menu"), footer=part("footer"))


def stamp(out):
    """Adds a mark made from its content to the address of each style and script, so a browser never shows a new page with the old look it has kept."""
    for name in ("style.css", "site.js"):
        mark = hashlib.sha256((out / name).read_bytes()).hexdigest()[:10]
        for page in out.rglob("*.html"):
            text = page.read_text(encoding="utf-8")
            page.write_bytes(text.replace(f'"/{name}"', f'"/{name}?v={mark}"').encode("utf-8"))


def build(out):
    out = Path(out)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(HERE, out, ignore=shutil.ignore_patterns("build.py", "__pycache__", "README.md"))
    (out / "privacy").mkdir()
    (out / "privacy" / "index.html").write_bytes(policy_page(POLICY.read_text(encoding="utf-8")).encode("utf-8"))
    (out / "privacy" / "computer").mkdir()
    (out / "privacy" / "computer" / "index.html").write_bytes(policy_page(
        COMPUTER_POLICY.read_text(encoding="utf-8"), "/privacy/computer/",
        "Selfkeeper for Windows and Mac works on your computer. It sends something only when you choose Google Gemini or Send to my phone.").encode("utf-8"))
    stamp(out)
    pages = ["/", "/privacy/"]  # the computer app's policy stays at its address for the people who have it, and nothing leads there
    (out / "sitemap.xml").write_bytes(('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                       + "".join(f"  <url><loc>{ADDRESS}{page}</loc></url>\n" for page in pages) + "</urlset>\n").encode("utf-8"))
    return out


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("python site/build.py OUT_FOLDER")
    print(f"Wrote the website to {build(sys.argv[1])}")
