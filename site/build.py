#!/usr/bin/env python3
"""Makes the website (selfkeeper.app) from this folder: python site/build.py OUT_FOLDER

The pages here are copied as they are. The privacy page is written from mobile/store/privacy-policy.md, so the app's
policy and the website's are one text. GitHub publishes the result (.github/workflows/site.yml). Standard library only.
"""
import html
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
POLICY = HERE.parent / "mobile" / "store" / "privacy-policy.md"
ADDRESS = "https://selfkeeper.app"

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="Selfkeeper doesn't collect any information about you. It keeps what it reads on your phone and sends it nowhere.">
<link rel="canonical" href="{address}/privacy/">
<link rel="icon" href="/img/logo.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/style.css">
</head>
<body class="plain">

<a class="skip" href="#main">Skip the menu</a>
<div class="masthead">
  <div class="wrap top">
    <a href="/"><picture><source media="(prefers-color-scheme: dark)" srcset="/img/lockup-dark.svg"><img src="/img/lockup.svg" width="172" height="33" alt="Selfkeeper"></picture></a>
  </div>
</div>
<nav class="menu wrap" aria-label="Menu">
  <div>
    <a href="/#computer">Computer</a>
    <a href="/#phone">Phone</a>
    <a href="/#privacy">Privacy</a>
    <a href="/#help">Help</a>
    <a class="out" href="https://github.com/claudiakitova/selfkeeper">GitHub</a>
  </div>
</nav>

<main id="main" class="text">
{body}
</main>

<footer>
  <div class="wrap">
    <a href="/">Selfkeeper</a>
    <a href="https://github.com/claudiakitova/selfkeeper">GitHub</a>
    <a class="by" href="https://nubifere.com/">Made by Claudia Kitova</a>
  </div>
</footer>

</body>
</html>
"""


def words(text):
    """A line of the policy as HTML: [text](link) and bare links become links."""
    out, last = [], 0
    for found in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|(https?://[^\s<]+[^\s<.,;:)])", text):
        out.append(html.escape(text[last:found.start()], quote=False))
        link = found.group(2) or found.group(3)
        out.append(f'<a href="{html.escape(link)}">{html.escape(found.group(1) or link, quote=False)}</a>')
        last = found.end()
    return "".join(out) + html.escape(text[last:], quote=False)


def policy_page(text):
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
    return PAGE.format(title=html.escape(title, quote=False), address=ADDRESS, body="\n".join(body))


def build(out):
    out = Path(out)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(HERE, out, ignore=shutil.ignore_patterns("build.py", "__pycache__"))
    (out / "privacy").mkdir()
    (out / "privacy" / "index.html").write_bytes(policy_page(POLICY.read_text(encoding="utf-8")).encode("utf-8"))
    pages = ["/", "/privacy/"]
    (out / "sitemap.xml").write_bytes(('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                       + "".join(f"  <url><loc>{ADDRESS}{page}</loc></url>\n" for page in pages) + "</urlset>\n").encode("utf-8"))
    return out


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("python site/build.py OUT_FOLDER")
    print(f"Wrote the website to {build(sys.argv[1])}")
