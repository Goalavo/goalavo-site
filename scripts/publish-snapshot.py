#!/usr/bin/env python3
"""Write the public result pages from the live match and news feeds."""
import html
import json
import re
import shutil
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = "https://goalavo-api.onrender.com"
FEATURED = [
    ("Germany", "Bundesliga"), ("Europe", "UEFA Champions League"), ("World", "UEFA Champions League"),
    ("Europe", "UEFA Europa League"), ("World", "UEFA Europa League"),
    ("Europe", "UEFA Europa Conference League"), ("World", "UEFA Europa Conference League"),
    ("England", "Premier League"), ("Spain", "La Liga"), ("Italy", "Serie A"), ("France", "Ligue 1"),
    ("Germany", "2. Bundesliga"), ("Germany", "DFB Pokal"), ("Germany", "3. Liga"),
    ("England", "Championship"), ("England", "FA Cup"), ("England", "EFL Cup"),
    ("Netherlands", "Eredivisie"), ("Portugal", "Primeira Liga"), ("Turkey", "Süper Lig"),
    ("Spain", "Segunda División"), ("Spain", "Copa del Rey"), ("Italy", "Serie B"), ("Italy", "Coppa Italia"),
    ("France", "Ligue 2"), ("France", "Coupe de France"), ("Germany", "Frauen-Bundesliga"),
    ("Austria", "Bundesliga"), ("Switzerland", "Super League"), ("Belgium", "Jupiler Pro League"),
    ("Belgium", "Pro League"), ("Scotland", "Premiership"), ("USA", "Major League Soccer"),
    ("United-States", "Major League Soccer"), ("Saudi-Arabia", "Saudi Pro League"),
    ("Saudi-Arabia", "Pro League"), ("Mexico", "Liga MX"), ("Brazil", "Serie A"),
    ("Argentina", "Liga Profesional Argentina"),
]
RANK = {pair: index for index, pair in enumerate(FEATURED)}
COUNTRIES = {
    "Germany": "Deutschland", "England": "England", "Spain": "Spanien", "Italy": "Italien",
    "France": "Frankreich", "Netherlands": "Niederlande", "Portugal": "Portugal", "Turkey": "Türkei",
    "Austria": "Österreich", "Switzerland": "Schweiz", "Belgium": "Belgien", "Scotland": "Schottland",
    "USA": "USA", "United-States": "USA", "Saudi-Arabia": "Saudi-Arabien", "Mexico": "Mexiko",
    "Brazil": "Brasilien", "Argentina": "Argentinien", "Europe": "Europa", "World": "International",
}
SITEMAP_BASE = [
    "https://goalavo.com/",
    "https://goalavo.com/spiele/",
    "https://goalavo.com/news/",
    "https://goalavo.com/live/",
    "https://goalavo.com/ergebnisse/",
    "https://goalavo.com/impressum/",
    "https://goalavo.com/datenschutz/",
    "https://goalavo.com/agb/",
    "https://goalavo.com/konto-loeschen/",
    "https://goalavo.com/en/impressum/",
    "https://goalavo.com/en/datenschutz/",
    "https://goalavo.com/en/agb/",
    "https://goalavo.com/en/konto-loeschen/",
]


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "GoalavoSnapshot/1.0"})
    last = None
    for delay in (0, 15, 20, 30):
        if delay:
            time.sleep(delay)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            last = error
            if error.code not in {429, 500, 502, 503, 504}:
                raise
            print(f"{error.code} from the feed, trying again", flush=True)
        except (urllib.error.URLError, TimeoutError) as error:
            last = error
            print(f"The feed did not answer, trying again", flush=True)
    raise last


def esc(value):
    return html.escape("" if value is None else str(value), quote=True)


def country_name(value):
    return COUNTRIES.get(value, (value or "").replace("-", " "))


def matches_for(today):
    seen = set()
    rows = []
    failed = 0
    for day in (today, today - timedelta(days=1)):
        try:
            payload = fetch(f"{API}/v1/live/matches?date={day.isoformat()}&catalog=with-cups")
        except (urllib.error.URLError, TimeoutError) as error:
            failed += 1
            print(f"Match feed for {day.isoformat()} unavailable ({error}).", flush=True)
            continue
        for match in payload.get("data") or []:
            if match.get("id") in seen:
                continue
            info = match.get("competitionInfo") or {}
            pair = (info.get("country") or "", info.get("name") or "")
            if day != today and pair not in RANK:
                continue
            seen.add(match.get("id"))
            rows.append(match)
    if failed == 2:
        raise urllib.error.URLError("match feed unavailable")
    return rows


def news_items():
    try:
        for language in ("de", "en"):
            payload = fetch(f"{API}/v1/news?language={language}")
            items = [item for item in (payload.get("data") or []) if item.get("title") and item.get("body")]
            if items:
                return items
    except (urllib.error.URLError, TimeoutError) as error:
        print(f"News feed unavailable ({error}). Publishing scores only.")
    return []


def slug(article, used):
    raw = str(article.get("id") or article.get("title") or "meldung").lower()
    base = re.sub(r"[^a-z0-9]+", "-", raw).strip("-")[:70] or "meldung"
    slug_value = base
    number = 2
    while slug_value in used:
        slug_value = f"{base}-{number}"
        number += 1
    used.add(slug_value)
    return slug_value


def article_block(items):
    if not items:
        return []
    parts = ["<h2>Meldungen</h2>"]
    for item in items:
        parts.append("<article class=\"article\">")
        parts.append(f"<h3><a href=\"/meldung/{esc(item['_slug'])}/\">{esc(item.get('title'))}</a></h3>")
        for paragraph in str(item.get("body") or "").splitlines():
            if paragraph.strip():
                parts.append(f"<p>{esc(paragraph.strip())}</p>")
        parts.append("</article>")
    return parts


def article_page(item):
    paragraphs = "".join(
        f"<p>{esc(line.strip())}</p>" for line in str(item.get("body") or "").splitlines() if line.strip()
    )
    published = esc((item.get("publishedAt") or "")[:10])
    publisher = esc(item.get("publisher") or "Goalavo")
    title = esc(item.get("title"))
    return f"""<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} · Goalavo</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css?v=20261221l">
</head>
<body class="goalavo">
  <header class="top"><div class="bar"><a class="mark" href="/spiele/">Goal<span>avo</span></a></div></header>
  <main>
    <article class="article page-section">
      <p><a href="/news/">News</a></p>
      <h1>{title}</h1>
      <p class="muted">{publisher}{(" · " + published) if published else ""}</p>
      {paragraphs}
    </article>
  </main>
  <footer><p><a href="/impressum/">Impressum</a> · <a href="/datenschutz/">Datenschutz</a> · <a href="/agb/">AGB</a></p></footer>
</body>
</html>
"""


def result_sections(rows):
    groups = {}
    for match in rows:
        score = match.get("score") or [None, None]
        if score[0] in (None, "") or score[1] in (None, ""):
            continue
        info = match.get("competitionInfo") or {}
        key = (info.get("country") or "", info.get("name") or "Weitere Spiele")
        groups.setdefault(key, []).append(match)
    parts = []
    for key in sorted(groups, key=lambda item: (RANK.get(item, 500), country_name(item[0]), item[1])):
        parts.append(f"<h3>{esc(key[1])} <small>{esc(country_name(key[0]))}</small></h3>")
        for match in sorted(groups[key], key=lambda item: item.get("kickoff") or ""):
            score = match.get("score") or [None, None]
            parts.append(
                f"<p>{esc(match.get('home'))} gegen {esc(match.get('away'))} endete {esc(score[0])}:{esc(score[1])}.</p>"
            )
    return parts, sum(len(games) for games in groups.values())


def results_markup(today, rows, items):
    sections, finished = result_sections(rows)
    parts = [
        '<section class="page-section" id="ergebnisse">',
        "<h2>Ergebnisse</h2>",
        f"<p>{finished} beendete Spiele vom {today.strftime('%d.%m.%Y')}. "
        f'<a href="/ergebnisse/">Alle Ergebnisse</a></p>',
        *sections,
        *article_block(items),
        "</section>",
        "",
    ]
    return "\n".join(parts)


def results_page(markup):
    return f"""<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ergebnisse · Goalavo</title>
  <meta name="description" content="Beendete Fußballspiele mit Ergebnis.">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css?v=20261221l">
</head>
<body class="goalavo">
  <header class="top"><div class="bar"><a class="mark" href="/spiele/">Goal<span>avo</span></a></div></header>
  <main>
    {markup}
  </main>
  <footer><p><a href="/impressum/">Impressum</a> · <a href="/datenschutz/">Datenschutz</a> · <a href="/agb/">AGB</a></p></footer>
</body>
</html>
"""


def write_sitemap(urls):
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url in urls:
        lines.append(f"  <url><loc>{html.escape(url)}</loc></url>")
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    today = date.today()
    try:
        rows = matches_for(today)
    except (urllib.error.URLError, TimeoutError) as error:
        print(f"Match feed unavailable ({error}). Leaving the published pages unchanged.")
        return
    items = news_items()
    used = set()
    for item in items:
        item["_slug"] = slug(item, used)
    markup = results_markup(today, rows, items)
    (ROOT / "_includes" / "results.html").write_text(markup, encoding="utf-8")
    publisher = ROOT / "_includes" / "publisher.html"
    if publisher.exists():
        publisher.unlink()
    folder = ROOT / "ergebnisse"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(results_page(markup), encoding="utf-8")
    stories = ROOT / "meldung"
    if stories.exists():
        shutil.rmtree(stories)
    urls = list(SITEMAP_BASE)
    for item in items:
        target = stories / item["_slug"]
        target.mkdir(parents=True)
        (target / "index.html").write_text(article_page(item), encoding="utf-8")
        urls.append(f"https://goalavo.com/meldung/{item['_slug']}/")
    write_sitemap(urls)
    print(f"{len(rows)} matches, {len(items)} articles")


if __name__ == "__main__":
    main()
