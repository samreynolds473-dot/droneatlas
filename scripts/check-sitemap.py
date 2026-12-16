#!/usr/bin/env python3
"""Validate sitemap.xml before it is committed.

The two Hebrew guides were inserted with a string splice that left an extra
</url> after the previous entry. XML parsers reject that file. This check
counts the tags first, then parses the document, so the same splice fails
here instead of shipping.
"""

import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SITEMAP = Path(__file__).resolve().parents[1] / "sitemap.xml"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def main() -> int:
    text = SITEMAP.read_text(encoding="utf-8")
    opened = text.count("<url>")
    closed = text.count("</url>")
    if opened != closed:
        print(f"sitemap.xml has {opened} <url> and {closed} </url>", file=sys.stderr)
        return 1
    try:
        root = ET.fromstring(text)
    except ET.ParseError as err:
        print(f"sitemap.xml is not well-formed XML: {err}", file=sys.stderr)
        return 1
    urls = root.findall("sm:url", NS)
    if len(urls) != opened:
        print(f"parsed {len(urls)} url entries, counted {opened} <url>", file=sys.stderr)
        return 1
    missing = [i for i, url in enumerate(urls, 1) if url.find("sm:loc", NS) is None]
    if missing:
        print(f"url entries missing <loc>: {missing}", file=sys.stderr)
        return 1
    print(f"sitemap.xml ok ({len(urls)} urls)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
