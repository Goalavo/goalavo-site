#!/usr/bin/env python3
"""Write the public HTML from the live match and news feeds."""
import html
import json
import re
import shutil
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
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def esc(value):
    return html.escape("" if value is None else str(value), quote=True)


def place(value):
    return "–" if value is None or value == "" else esc(value)


def country_name(value):
    return COUNTRIES.get(value, (value or "").replace("-", " "))


def status(match):
    code = match.get("status") or ""
    if code == "HT":
        return "Halbzeit"
    if code in {"1H", "2H", "ET", "BT", "P", "LIVE", "INT"}:
        return f"{match.get('elapsed')}′" if match.get("elapsed") else "Live"
    labels = {"FT": "Beendet", "AET": "nach Verlängerung", "PEN": "nach Elfmetern", "PST": "verlegt"}
    if code in labels:
        return labels[code]
    if code in {"CANC", "ABD", "AWD"}:
        return "abgesagt"
    return ((match.get("kickoff") or "")[11:16] or "angesetzt")


def matches_for(today):
    seen = set()
    rows = []
    for day in (today, today - timedelta(days=1)):
        payload = fetch(f"{API}/v1/live/matches?date={day.isoformat()}&catalog=with-cups")
        for match in payload.get("data") or []:
            if match.get("id") in seen:
                continue
            info = match.get("competitionInfo") or {}
            pair = (info.get("country") or "", info.get("name") or "")
            if day != today and pair not in RANK:
                continue
            seen.add(match.get("id"))
            match["_day"] = day.isoformat()
            rows.append(match)
    return rows


def news_items():
    for language in ("de", "en"):
        payload = fetch(f"{API}/v1/news?language={language}")
        items = [item for item in (payload.get("data") or []) if item.get("title") and item.get("body")]
        if items:
            return items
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


def scoreboard(today, rows):
    groups = {}
    for match in rows:
        info = match.get("competitionInfo") or {}
        key = (info.get("country") or "", info.get("name") or "Weitere Spiele")
        groups.setdefault(key, []).append(match)
    parts = [
        '<section class="page-section" id="publisher">',
        "<h1>Fußball heute</h1>",
        f'<p>Spielstände vom {today.strftime("%d.%m.%Y")}. {len(rows)} Spiele mit Verein, Ergebnis und Wettbewerb.</p>',
        '<div id="board">',
    ]
    for key in sorted(groups, key=lambda item: (RANK.get(item, 500), country_name(item[0]), item[1])):
        parts.append('<section class="league">')
        parts.append(f"<h2>{esc(key[1])} <small>{esc(country_name(key[0]))}</small></h2>")
        for match in sorted(groups[key], key=lambda item: item.get("kickoff") or ""):
            score = match.get("score") or [None, None]
            href = "/spiel/?id=" + html.escape(str(match.get("id") or ""), quote=True) + "&datum=" + match["_day"]
            parts.append(
                f'<a class="fixture" href="{href}">'
                f'<span class="fixture-time"><span class="status">{esc(status(match))}</span></span>'
                '<span class="sides">'
                f'<span class="side"><span class="fixture-team">{esc(match.get("home"))}</span><b>{place(score[0])}</b></span>'
                f'<span class="side"><span class="fixture-team">{esc(match.get("away"))}</span><b>{place(score[1])}</b></span>'
                "</span></a>"
            )
        parts.append("</section>")
    parts += ["</div>", "<h2>Ergebnisse in Worten</h2>", '<article class="article">']
    for match in rows:
        score = match.get("score") or [None, None]
        if score[0] in (None, "") or score[1] in (None, ""):
            continue
        info = match.get("competitionInfo") or {}
        parts.append(
            f"<p>{esc(match.get('home'))} gegen {esc(match.get('away'))} endete {esc(score[0])}:{esc(score[1])}. "
            f"{esc(info.get('name') or 'Spiel')}, {esc(country_name(info.get('country') or ''))}. Stand: {esc(status(match))}.</p>"
        )
    parts += ["</article>"]
    return parts


def article_block(items):
    if not items:
        return []
    parts = ["<h2>Meldungen</h2>"]
    for item in items:
        parts.append('<article class="article">')
        parts.append(f'<h3><a href="/meldung/{esc(item["_slug"])}/">{esc(item.get("title"))}</a></h3>')
        for paragraph in str(item.get("body") or "").splitlines():
            if paragraph.strip():
                parts.append(f"<p>{esc(paragraph.strip())}</p>")
        parts.append("</article>")
    return parts


def article_page(item):
    paragraphs = "".join(f"<p>{esc(line.strip())}</p>" for line in str(item.get("body") or "").splitlines() if line.strip())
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
  <link rel="stylesheet" href="/styles.css?v=20261221k">
</head>
<body class="goalavo">
  <header class="top"><div class="bar"><a class="mark" href="/spiele/">Goal<span>avo</span></a></div></header>
  <main>
    <article class="article">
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


def write_sitemap(urls):
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url in urls:
        lines.append(f"  <url><loc>{html.escape(url)}</loc></url>")
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    today = date.today()
    rows = matches_for(today)
    items = news_items()
    used = set()
    for item in items:
        item["_slug"] = slug(item, used)
    parts = scoreboard(today, rows) + article_block(items) + ["</section>", ""]
    (ROOT / "_includes" / "publisher.html").write_text("\n".join(parts), encoding="utf-8")
    folder = ROOT / "meldung"
    if folder.exists():
        shutil.rmtree(folder)
    urls = list(SITEMAP_BASE)
    for item in items:
        target = folder / item["_slug"]
        target.mkdir(parents=True)
        (target / "index.html").write_text(article_page(item), encoding="utf-8")
        urls.append(f"https://goalavo.com/meldung/{item['_slug']}/")
    write_sitemap(urls)
    print(f"{len(rows)} matches, {len(items)} articles, {datetime.utcnow().isoformat()}Z")


if __name__ == "__main__":
    main()
