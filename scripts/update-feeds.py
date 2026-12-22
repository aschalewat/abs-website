#!/usr/bin/env python3
"""Fetch the latest YouTube videos and Ethiopia news into site/data/*.json.

Standard library only. No API keys needed: uses the public YouTube channel
RSS feed and the Google News RSS search feed.
"""
import html
import json
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

HANDLE = "AsratSatelliteTV"
DATA = Path(__file__).resolve().parent.parent / "site" / "data"
UA = {"User-Agent": "Mozilla/5.0 (compatible; abs-site-feed/1.0)"}
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
      "m": "http://search.yahoo.com/mrss/"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def channel_id():
    page = get(f"https://www.youtube.com/@{HANDLE}").decode("utf-8", "replace")
    m = re.search(r'"channelId":"(UC[\w-]{22})"', page) or re.search(r'channel_id=(UC[\w-]{22})', page)
    if not m:
        raise RuntimeError("could not resolve channel id")
    return m.group(1)


def videos():
    root = ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel_id()))
    out = []
    for e in root.findall("a:entry", NS)[:6]:
        out.append({"id": e.find("yt:videoId", NS).text,
                    "title": e.find("a:title", NS).text,
                    "published": e.find("a:published", NS).text})
    return out


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    return re.sub(r"\s+", " ", text).strip()


def summarize(desc, title, source):
    s = clean(desc)
    s = re.sub(re.escape(title), "", s, flags=re.I).strip(" -–—")
    s = re.sub(r"\s*" + re.escape(source) + r"\s*$", "", s).strip()
    if len(s) < 40:
        return ""
    sentences = re.split(r"(?<=[.!?])\s+", s)
    out = " ".join(sentences[:2])
    return out if len(out) <= 300 else out[:297].rsplit(" ", 1)[0] + "..."


PUBLISHER_FEEDS = (
    ("BBC News", "https://feeds.bbci.co.uk/news/world/africa/rss.xml"),
    ("Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"),
    ("allAfrica", "https://allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf"),
)
RELEVANT = re.compile(r"ethiopia|addis ababa|tigray|amhara|oromia|abiy|tplf|fano|gerd", re.I)


def parse_date(value):
    from email.utils import parsedate_to_datetime
    try:
        return parsedate_to_datetime(value).astimezone(timezone.utc).isoformat()
    except (TypeError, ValueError):
        return value if value and value[:2] == "20" else None


def publisher_news():
    """Items with real publisher-written summaries, filtered for Ethiopia."""
    out = []
    for source, url in PUBLISHER_FEEDS:
        try:
            root = ET.fromstring(get(url))
        except Exception as exc:
            print(f"{source}: skipped: {exc}", file=sys.stderr)
            continue
        for it in root.iter():
            if it.tag.split("}")[-1] not in ("item", "entry"):
                continue
            def f(name):
                for c in it:
                    if c.tag.split("}")[-1] == name:
                        return c.text or c.get("href")
                return None
            title, desc = clean(f("title")), clean(f("description") or f("summary"))
            if not RELEVANT.search(title + " " + desc):
                continue
            summary = summarize(desc, title, source) or (desc[:297] + "..." if len(desc) > 300 else desc)
            m = re.match(r"\[([^\]]+)\]\s*(?:[\w .'-]+ --\s*)?", summary)
            outlet = source
            if m:
                outlet, summary = f"{m.group(1)} via {source}", summary[m.end():]
            link = f("link")
            if summary and link and link.startswith("https://"):
                out.append({"title": title, "url": link, "source": outlet,
                            "published": parse_date(f("pubDate") or f("published") or f("date")),
                            "summary": summary})
    out.sort(key=lambda a: a["published"] or "", reverse=True)
    return out


def news():
    direct, counts = [], {}
    for a in publisher_news():
        base = a["source"].split(" via ")[-1]
        if counts.get(base, 0) < 4:  # keep one outlet from dominating
            counts[base] = counts.get(base, 0) + 1
            direct.append(a)
    seen = {a["title"].lower() for a in direct}
    merged = direct[:10]
    for a in google_news():
        if len(merged) >= 10:
            break
        if a["title"].lower() not in seen:
            merged.append(a)
    return merged


def google_news():
    q = urllib.parse.quote("Ethiopia when:3d")
    url = f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"
    root = ET.fromstring(get(url))
    out, seen_titles, per_source = [], set(), {}
    for it in root.iter("item"):
        title = clean(it.findtext("title"))
        src_el = it.find("source")
        source = clean(src_el.text) if src_el is not None else ""
        title = re.sub(r"\s+-\s+" + re.escape(source) + r"$", "", title)
        key = title.lower()
        if key in seen_titles or per_source.get(source, 0) >= 2:
            continue
        seen_titles.add(key)
        per_source[source] = per_source.get(source, 0) + 1
        pub = it.findtext("pubDate")
        try:
            pub = datetime.strptime(pub, "%a, %d %b %Y %H:%M:%S %Z").replace(tzinfo=timezone.utc).isoformat()
        except (TypeError, ValueError):
            pub = None
        out.append({"title": title, "url": it.findtext("link"), "source": source,
                    "published": pub, "summary": summarize(it.findtext("description"), title, source)})
        if len(out) == 10:
            break
    return out


def write(name, key, items):
    if not items:
        print(f"{name}: no items, keeping previous file", file=sys.stderr)
        return False
    payload = {"updated": datetime.now(timezone.utc).isoformat(), key: items}
    (DATA / name).write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{name}: wrote {len(items)} items")
    return True


if __name__ == "__main__":
    ok = True
    for name, key, fn in (("videos.json", "videos", videos), ("news.json", "articles", news)):
        try:
            ok &= write(name, key, fn())
        except Exception as exc:  # keep one feed failing from blocking the other
            print(f"{name}: failed: {exc}", file=sys.stderr)
            ok = False
    sys.exit(0 if ok else 1)
