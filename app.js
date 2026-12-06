(() => {
  window.__goalavoBoot?.();
  const controller = new AbortController();
  const { signal } = controller;
  let timer = 0;
  const token = {};
  window.__goalavoToken = token;
  const current = () => window.__goalavoToken === token;
  window.__goalavoBoot = () => {
    controller.abort();
    clearInterval(timer);
    if (window.__goalavoToken === token) window.__goalavoToken = null;
  };

  const view = document.querySelector("#view");
  const tabBar = document.querySelector("#tabs");
  if (!view || !tabBar) return;

  const host = location.hostname;
  const API = host === "goalavo.com" || host === "www.goalavo.com"
    ? "https://goalavo-api.onrender.com"
    : "";

  const tabs = [["spiele", "Spiele"], ["live", "Live"], ["news", "News"], ["ai", "KI"]];
  const liveStates = new Set(["1H", "2H", "HT", "ET", "BT", "P", "LIVE", "INT"]);
  const finished = new Set(["FT", "AET", "PEN"]);
  const featured = [
    ["Germany", "Bundesliga"],
    ["Europe", "UEFA Champions League"],
    ["World", "UEFA Champions League"],
    ["Europe", "UEFA Europa League"],
    ["World", "UEFA Europa League"],
    ["Europe", "UEFA Europa Conference League"],
    ["World", "UEFA Europa Conference League"],
    ["England", "Premier League"],
    ["Spain", "La Liga"],
    ["Italy", "Serie A"],
    ["France", "Ligue 1"],
    ["Germany", "2. Bundesliga"],
    ["Germany", "DFB Pokal"],
    ["Germany", "3. Liga"],
    ["England", "Championship"],
    ["England", "FA Cup"],
    ["England", "EFL Cup"],
    ["Netherlands", "Eredivisie"],
    ["Portugal", "Primeira Liga"],
    ["Turkey", "Süper Lig"],
    ["Spain", "Segunda División"],
    ["Spain", "Copa del Rey"],
    ["Italy", "Serie B"],
    ["Italy", "Coppa Italia"],
    ["France", "Ligue 2"],
    ["France", "Coupe de France"],
    ["Germany", "Frauen-Bundesliga"],
    ["Austria", "Bundesliga"],
    ["Switzerland", "Super League"],
    ["Belgium", "Jupiler Pro League"],
    ["Belgium", "Pro League"],
    ["Scotland", "Premiership"],
    ["USA", "Major League Soccer"],
    ["United-States", "Major League Soccer"],
    ["Saudi-Arabia", "Saudi Pro League"],
    ["Saudi-Arabia", "Pro League"],
    ["Mexico", "Liga MX"],
    ["Brazil", "Serie A"],
    ["Argentina", "Liga Profesional Argentina"],
  ];
  const countryNames = {
    Germany: "Deutschland", England: "England", Spain: "Spanien", Italy: "Italien", France: "Frankreich",
    Netherlands: "Niederlande", Portugal: "Portugal", Turkey: "Türkei", Belgium: "Belgien",
    Austria: "Österreich", Switzerland: "Schweiz", Scotland: "Schottland", Brazil: "Brasilien",
    Argentina: "Argentinien", Mexico: "Mexiko", World: "International", Europe: "Europa",
    USA: "USA", "United-States": "USA", "Saudi-Arabia": "Saudi-Arabien", Japan: "Japan",
    Poland: "Polen", Greece: "Griechenland", Croatia: "Kroatien", "South-Africa": "Südafrika",
  };
  const statNames = {
    "ball possession": "Ballbesitz",
    expected_goals: "Expected Goals",
    "total shots": "Schüsse",
    "shots on goal": "Aufs Tor",
    "shots off goal": "Daneben",
    "blocked shots": "Geblockt",
    "shots insidebox": "Im Strafraum",
    "shots outsidebox": "Außerhalb",
    "corner kicks": "Ecken",
    offsides: "Abseits",
    fouls: "Fouls",
    "yellow cards": "Gelbe Karten",
    "red cards": "Rote Karten",
    "goalkeeper saves": "Paraden",
    "total passes": "Pässe",
    "passes accurate": "Angekommen",
    "passes %": "Passquote",
  };

  const state = {
    tab: "spiele",
    date: new Date(),
    scope: "top",
    cache: new Map(),
    matches: [],
    filter: "",
    open: new Set(),
    closed: new Set(),
    match: null,
    detail: null,
    standings: null,
    panel: "verlauf",
    news: [],
    article: null,
    chat: [],
    session: readSession(),
    overview: null,
    error: "",
    asking: false,
  };

  function readSession() {
    try { return JSON.parse(localStorage.getItem("goalavo-session") || "null"); }
    catch { return null; }
  }
  function dayKey(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }
  function shift(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => "&#" + char.charCodeAt(0) + ";");
  }
  function countryLabel(value) {
    if (!value) return "";
    return countryNames[value] || String(value).replaceAll("-", " ");
  }
  function leagueName(match) {
    return match.competitionInfo?.name || "Weitere Spiele";
  }
  function isTop(info) {
    const name = info?.name || "";
    const country = info?.country || "";
    if (featured.some(([place, title]) => place === country && title === name)) return true;
    if (!/champions league|europa league|conference league|world cup|nations league/i.test(name)) return false;
    return country === "World" || country === "Europe" || /uefa|fifa/i.test(name);
  }
  function rankOf(info) {
    const name = info?.name || "";
    const country = info?.country || "";
    const listed = featured.findIndex(([place, title]) => place === country && title === name);
    if (listed >= 0) return listed;
    if (/champions league/i.test(name)) return 1;
    if (/europa league/i.test(name)) return 3;
    if (/conference league/i.test(name)) return 5;
    const countryIndex = ["Germany", "England", "Spain", "Italy", "France", "World", "Europe"].indexOf(country);
    return 200 + (countryIndex >= 0 ? countryIndex : 40);
  }
  function crest(url, alt) {
    const letter = esc((alt || "?").trim().slice(0, 1).toUpperCase() || "?");
    if (!url) return `<span class="crest" aria-hidden="true">${letter}</span>`;
    return `<img class="logo" alt="" data-letter="${letter}" src="${esc(url)}">`;
  }
  function numericId(id) {
    return String(id).split(":").pop();
  }
  function nameOf(player) {
    if (!player) return "";
    return typeof player === "string" ? player : player.name || "";
  }

  async function call(path, options = {}) {
    const headers = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(state.session?.token ? { Authorization: "Bearer " + state.session.token } : {}),
    };
    const url = API ? API + path : "/api/goalavo?path=" + encodeURIComponent(path);
    let response;
    try {
      response = await fetch(url, { ...options, headers });
    } catch {
      throw new Error("Der Server ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.");
    }
    if (!response.ok) {
      let message = "Diese Daten sind gerade nicht verfügbar.";
      try {
        const body = await response.json();
        const raw = Array.isArray(body.message) ? body.message.join(" ") : body.message;
        if (raw === "Invalid password.") message = "Das Passwort braucht mindestens 12 Zeichen.";
        else if (raw === "Invalid display name.") message = "Bitte einen Namen eintragen.";
        else if (typeof raw === "string" && raw.length < 180 && !raw.includes("<")) message = raw;
      } catch { /* keep the fallback */ }
      if (response.status === 401) message = path.includes("/account/login") ? "E-Mail oder Passwort ist falsch." : "Bitte melde dich an.";
      if (response.status === 402) message = "Deine Credits sind aufgebraucht.";
      throw new Error(message);
    }
    return response.json();
  }

  function saveSession(session) {
    state.session = session;
    if (session) localStorage.setItem("goalavo-session", JSON.stringify(session));
    else localStorage.removeItem("goalavo-session");
    drawChrome();
  }
  function kickoff(match) {
    const time = new Date(match.kickoff);
    if (Number.isNaN(time.getTime())) return "";
    return time.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }
  function statusLabel(match) {
    if (match.status === "HT") return "HZ";
    if (liveStates.has(match.status)) return match.elapsed ? match.elapsed + "′" : "Live";
    if (match.status === "FT") return "Ende";
    if (match.status === "AET") return "n. V.";
    if (match.status === "PEN") return "n. E.";
    if (match.status === "PST") return "verlegt";
    if (match.status === "CANC" || match.status === "ABD" || match.status === "AWD") return "abgesagt";
    if (match.status === "NS" || match.status === "TBD") return kickoff(match);
    return match.status || kickoff(match);
  }
  function loser(match) {
    if (!finished.has(match.status) || !match.score || match.score[0] === match.score[1]) return -1;
    return match.score[0] < match.score[1] ? 0 : 1;
  }

  function drawChrome() {
    const liveCount = state.tab === "live" ? state.matches.filter((match) => liveStates.has(match.status)).length : 0;
    tabBar.innerHTML = tabs.map(([id, label]) => {
      const extra = id === "live" && liveCount ? `<em>${liveCount}</em>` : "";
      return `<button type="button" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ""}>${label}${extra}</button>`;
    }).join("");
    const account = document.querySelector("#account");
    if (account) account.textContent = state.session?.profile?.displayName || "Konto";
  }

  function groupsOf(matches) {
    const groups = new Map();
    for (const match of matches) {
      const key = match.competition || leagueName(match);
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          name: leagueName(match),
          country: match.competitionInfo?.country || "",
          logo: match.leagueLogo,
          info: match.competitionInfo,
          games: [],
        });
      }
      groups.get(key).games.push(match);
    }
    return [...groups.values()]
      .map((group) => ({ ...group, games: group.games.sort((a, b) => String(a.kickoff).localeCompare(String(b.kickoff))) }))
      .sort((a, b) => rankOf(a.info) - rankOf(b.info) || countryLabel(a.country).localeCompare(countryLabel(b.country), "de") || a.name.localeCompare(b.name, "de"));
  }
  function visibleMatches() {
    const query = state.filter.trim().toLowerCase();
    return state.matches.filter((match) => {
      if (state.tab === "live" && !liveStates.has(match.status)) return false;
      if (query) {
        return `${match.home} ${match.away} ${leagueName(match)} ${match.competitionInfo?.country || ""}`.toLowerCase().includes(query);
      }
      if (state.tab === "spiele" && state.scope === "top" && !isTop(match.competitionInfo)) return false;
      return true;
    });
  }
  function expanded(group) {
    if (state.filter.trim()) return true;
    if (state.tab === "live" || state.scope === "top") return !state.closed.has(group.key);
    return state.open.has(group.key);
  }
  function scoreCell(match, side) {
    if (!match.score) return '<b class="dash">–</b>';
    const lost = loser(match) === side ? " loss" : "";
    return `<b class="${lost.trim()}">${esc(match.score[side])}</b>`;
  }
  function fixture(match) {
    const live = liveStates.has(match.status);
    return `<button class="fixture" type="button" data-id="${esc(match.id)}">
      <span class="status ${live ? "live" : ""}">${live ? '<i class="live-dot"></i>' : ""}${esc(statusLabel(match))}</span>
      <span class="sides">
        <span class="side">${crest(match.homeLogo, match.home)}<span>${esc(match.home)}</span>${scoreCell(match, 0)}</span>
        <span class="side">${crest(match.awayLogo, match.away)}<span>${esc(match.away)}</span>${scoreCell(match, 1)}</span>
      </span>
    </button>`;
  }
  function renderBoard() {
    const hostBoard = document.querySelector("#board");
    if (!hostBoard) return;
    const groups = groupsOf(visibleMatches());
    hostBoard.innerHTML = groups.length ? groups.map((group) => {
      const open = expanded(group);
      return `<section class="league">
        <button class="league-head" type="button" data-league="${esc(group.key)}" aria-expanded="${open}">
          ${crest(group.logo, group.name)}
          <span><strong>${esc(group.name)}</strong><small>${esc(countryLabel(group.country))}</small></span>
          <span class="count">${group.games.length}</span>
          <span class="chev">${open ? "–" : "+"}</span>
        </button>
        ${open ? group.games.map(fixture).join("") : ""}
      </section>`;
    }).join("") : `<p class="empty">${state.filter ? "Kein Spiel passt zu der Suche." : state.tab === "live" ? "Gerade läuft kein Spiel." : "Für diesen Tag liegen keine Spiele vor."}</p>`;
  }
  function listShell() {
    const today = dayKey(new Date());
    const days = Array.from({ length: 7 }, (_, index) => shift(state.date, index - 3));
    const selected = dayKey(state.date);
    view.innerHTML = `
      ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
      <div class="toolbar">
        ${state.tab === "spiele" ? `<div class="days">
          <button class="icon-button" type="button" data-shift="-1" aria-label="Vorheriger Tag">‹</button>
          <div class="strip">${days.map((date) => {
            const key = dayKey(date);
            const weekday = key === today ? "Heute" : date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
            return `<button type="button" data-day="${key}" ${key === selected ? 'aria-current="page"' : ""}><small>${esc(weekday)}</small><strong>${esc(date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }))}</strong></button>`;
          }).join("")}</div>
          <button class="icon-button" type="button" data-shift="1" aria-label="Nächster Tag">›</button>
        </div>
        <div class="scope">
          <button type="button" data-scope="top" ${state.scope === "top" ? 'aria-current="page"' : ""}>Topspiele</button>
          <button type="button" data-scope="all" ${state.scope === "all" ? 'aria-current="page"' : ""}>Alle Ligen</button>
        </div>` : `<p class="muted">${state.matches.filter((match) => liveStates.has(match.status)).length} Spiele laufen gerade.</p>`}
        <input class="search" id="filter" placeholder="Mannschaft oder Wettbewerb" value="${esc(state.filter)}" autocomplete="off">
      </div>
      <div id="board"></div>`;
    renderBoard();
  }

  async function loadDay(date) {
    const key = dayKey(date);
    if (state.cache.has(key)) return state.cache.get(key);
    const result = await call("/v1/live/matches?date=" + key + "&catalog=with-cups");
    const matches = Array.isArray(result.data) ? result.data : [];
    state.cache.set(key, matches);
    return matches;
  }
  async function showMatches() {
    state.match = null;
    state.article = null;
    state.error = "";
    view.innerHTML = '<p class="empty">Spiele werden geladen.</p>';
    try {
      if (state.tab === "live") {
        const [today, yesterday] = await Promise.all([loadDay(new Date()), loadDay(shift(new Date(), -1))]);
        state.matches = [...new Map([...yesterday, ...today].map((match) => [match.id, match])).values()];
      } else {
        state.matches = await loadDay(state.date);
      }
    } catch (error) {
      if (!current()) return;
      state.error = error.message;
      state.matches = [];
    }
    if (!current()) return;
    drawChrome();
    listShell();
  }

  function standingGroups(data) {
    if (!Array.isArray(data) || !data.length) return [];
    return Array.isArray(data[0]) ? data.filter((group) => group.length) : [data];
  }
  function formHtml(form) {
    return `<span class="form">${[...String(form || "")].slice(-5).map((letter) => `<i class="${esc(letter)}">${esc(letter)}</i>`).join("")}</span>`;
  }
  function sameClub(rowName, club) {
    const left = String(rowName || "").toLowerCase();
    const right = String(club || "").toLowerCase();
    return left && right && (left === right || left.includes(right) || right.includes(left));
  }
  function tableHtml(groups) {
    if (!groups.length) return '<p class="empty">Keine Tabelle zu diesem Spiel.</p>';
    return groups.map((rows) => `
      <h2>${esc(rows[0]?.group || "Tabelle")}</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>#</th><th>Verein</th><th>Sp</th><th class="hide-sm">S</th><th class="hide-sm">U</th><th class="hide-sm">N</th><th>Diff</th><th>Pkt</th><th>Form</th></tr></thead>
        <tbody>${rows.map((row) => `<tr class="${sameClub(row.name, state.match?.home) || sameClub(row.name, state.match?.away) ? "me" : ""}">
          <td>${esc(row.rank)}</td>
          <td><span class="team-cell">${crest(row.logo, row.name)}<span>${esc(row.name)}</span></span></td>
          <td>${esc(row.played)}</td>
          <td class="hide-sm">${esc(row.wins)}</td>
          <td class="hide-sm">${esc(row.draws)}</td>
          <td class="hide-sm">${esc(row.losses)}</td>
          <td>${esc(row.difference)}</td>
          <td>${esc(row.points)}</td>
          <td>${formHtml(row.form)}</td>
        </tr>`).join("")}</tbody>
      </table></div>`).join("");
  }
  function minuteLabel(event) {
    const minute = event.minute ?? "";
    return event.added ? `${minute}+${event.added}′` : `${minute}′`;
  }
  function eventBody(event) {
    const type = String(event.type || "").toLowerCase();
    const detail = String(event.detail || "");
    const player = nameOf(event.player);
    const other = nameOf(event.assist);
    if (type === "goal") {
      const kind = /own/i.test(detail) ? "Eigentor" : /miss/i.test(detail) ? "Verschossen" : /penalty/i.test(detail) ? "Elfmeter" : "Tor";
      return `<span class="badge goal">${esc(kind)}</span>${esc(player)}${other && kind === "Tor" ? `<small>Vorlage ${esc(other)}</small>` : ""}`;
    }
    if (type === "card") {
      const red = /red/i.test(detail);
      return `<span class="badge ${red ? "red" : "yellow"}">${red ? "Rot" : "Gelb"}</span>${esc(player)}`;
    }
    if (type.includes("subst")) {
      return `<span class="badge sub">Wechsel</span>${esc(player)}${other ? `<small>für ${esc(other)}</small>` : ""}`;
    }
    if (type === "var") return `<span class="badge sub">VAR</span>${esc(detail || player)}`;
    return `${esc(detail || event.type || "Ereignis")}${player ? " · " + esc(player) : ""}`;
  }
  function sideOf(event, match) {
    const team = String(event.team || "").toLowerCase();
    if (!team) return "home";
    if (team === String(match.home).toLowerCase() || String(match.home).toLowerCase().includes(team)) return "home";
    if (team === String(match.away).toLowerCase() || String(match.away).toLowerCase().includes(team)) return "away";
    return "home";
  }
  function eventsHtml(events, match) {
    if (!events.length) return '<p class="empty">Noch kein Spielverlauf.</p>';
    const ordered = [...events].sort((a, b) => (a.minute || 0) - (b.minute || 0) || (a.added || 0) - (b.added || 0));
    return ordered.map((event) => {
      const body = `<div class="event-body">${eventBody(event)}<small>${esc(event.team || "")}</small></div>`;
      const time = `<time>${esc(minuteLabel(event))}</time>`;
      return sideOf(event, match) === "away"
        ? `<div class="event away"><span></span>${time}${body}</div>`
        : `<div class="event home">${body}${time}<span></span></div>`;
    }).join("");
  }
  function pitchHtml(team) {
    const starters = team.starters || [];
    const rows = new Map();
    for (const player of starters) {
      const parts = String(player.grid || "").split(":");
      const row = Number(parts[0]);
      const col = Number(parts[1]);
      if (!row) continue;
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row).push({ ...player, col });
    }
    const ordered = [...rows.keys()].sort((a, b) => b - a);
    const pitch = ordered.length > 1 ? `<div class="pitch">${ordered.map((row) => `<div class="pitch-row">${rows.get(row).sort((a, b) => a.col - b.col).map((player) => `<span><b>${esc(player.number ?? "")}</b>${esc(String(player.name || "").split(" ").slice(-1)[0])}</span>`).join("")}</div>`).join("")}</div>` : "";
    const list = (title, people) => people?.length ? `<div class="bench"><h2>${title}</h2>${people.map((player) => `<div class="player">${crest(player.photo, player.name)}<span>${esc(player.number ?? "")} ${esc(nameOf(player))}${player.captain ? " (C)" : ""}</span></div>`).join("")}</div>` : "";
    return `<div class="pitch-wrap"><h2>${esc(team.team)}${team.formation ? " · " + esc(team.formation) : ""}${team.coach ? `<small>${esc(nameOf(team.coach))}</small>` : ""}</h2>${pitch || list("Startelf", starters)}${pitch ? list("Bank", team.substitutes) : list("Bank", team.substitutes)}</div>`;
  }
  function lineupsHtml(lineups) {
    if (!lineups.length) return '<p class="empty">Keine Aufstellung.</p>';
    return `<div class="pitches">${lineups.map(pitchHtml).join("")}</div>`;
  }
  function statValue(metrics, name) {
    const found = metrics.find((metric) => String(metric.name || "").toLowerCase() === name);
    return found ? found.value : null;
  }
  function statsHtml(sides) {
    const left = sides[0]?.metrics || [];
    const right = sides[1]?.metrics || [];
    if (!left.length && !right.length) return '<p class="empty">Keine Statistik.</p>';
    const names = [];
    for (const metric of [...left, ...right]) {
      const key = String(metric.name || "");
      if (key && !names.some((item) => item.toLowerCase() === key.toLowerCase())) names.push(key);
    }
    names.sort((a, b) => {
      const ia = Object.keys(statNames).indexOf(a.toLowerCase());
      const ib = Object.keys(statNames).indexOf(b.toLowerCase());
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return names.map((name) => {
      const a = statValue(left, name.toLowerCase());
      const b = statValue(right, name.toLowerCase());
      const label = statNames[name.toLowerCase()] || name.replaceAll("_", " ");
      const na = parseFloat(String(a ?? "").replace("%", "").replace(",", "."));
      const nb = parseFloat(String(b ?? "").replace("%", "").replace(",", "."));
      const total = (Number.isFinite(na) ? na : 0) + (Number.isFinite(nb) ? nb : 0);
      const leftWidth = total > 0 && Number.isFinite(na) ? Math.round(na / total * 100) : 0;
      const rightWidth = total > 0 && Number.isFinite(nb) ? Math.round(nb / total * 100) : 0;
      return `<div class="stat"><p><b>${esc(a ?? "–")}</b><span>${esc(label)}</span><b>${esc(b ?? "–")}</b></p>
        <div class="bar-track"><i style="--w:${leftWidth}%"></i><i class="right" style="--w:${rightWidth}%"></i></div></div>`;
    }).join("");
  }
  function scoreLine(match) {
    if (!match.score) return "– : –";
    const lost = loser(match);
    const home = lost === 0 ? `<span class="loss">${esc(match.score[0])}</span>` : esc(match.score[0]);
    const away = lost === 1 ? `<span class="loss">${esc(match.score[1])}</span>` : esc(match.score[1]);
    return `${home} : ${away}`;
  }
  function renderMatch() {
    const match = state.match;
    if (!match) return;
    const data = state.detail?.data || {};
    const live = liveStates.has(match.status);
    let body = "";
    if (state.panel === "verlauf") body = eventsHtml(data.events || [], match);
    else if (state.panel === "aufstellung") body = lineupsHtml(data.lineups || []);
    else if (state.panel === "statistik") body = statsHtml(data.statistics || []);
    else body = tableHtml(standingGroups(state.standings?.data));
    const meta = [data.round || match.round, data.venue, data.referee].filter(Boolean).join(" · ");
    view.innerHTML = `
      <button class="back" type="button" id="back">‹ Zurück</button>
      <p class="muted">${esc(leagueName(match))}${match.competitionInfo?.country ? " · " + esc(countryLabel(match.competitionInfo.country)) : ""}</p>
      <section class="scoreboard">
        <div class="club">${crest(match.homeLogo, match.home)}<span>${esc(match.home)}</span></div>
        <div class="result"><strong>${scoreLine(match)}</strong><small class="${live ? "status live" : ""}">${live ? '<i class="live-dot"></i>' : ""}${esc(statusLabel(match))}</small></div>
        <div class="club">${crest(match.awayLogo, match.away)}<span>${esc(match.away)}</span></div>
      </section>
      ${meta ? `<p class="meta">${esc(meta)}</p>` : ""}
      <div class="panels">
        ${[["verlauf", "Verlauf"], ["aufstellung", "Aufstellung"], ["statistik", "Statistik"], ["tabelle", "Tabelle"]].map(([id, label]) => `<button type="button" data-panel="${id}" ${state.panel === id ? 'aria-current="page"' : ""}>${label}</button>`).join("")}
      </div>
      <section class="sheet">${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}${body}</section>`;
  }
  async function openMatch(id) {
    const match = state.matches.find((item) => item.id === id) || state.match;
    if (!match) return;
    state.match = match;
    state.panel = state.panel || "verlauf";
    state.error = "";
    if (!state.detail) view.innerHTML = '<p class="empty">Spiel wird geladen.</p>';
    const number = numericId(id);
    const requested = match.id;
    const [detail, standings] = await Promise.all([
      call("/v1/live/matches/" + number + "/details").catch((error) => { state.error = error.message; return null; }),
      call("/v1/live/matches/" + number + "/standings").catch(() => null),
    ]);
    if (!current() || state.match?.id !== requested) return;
    state.detail = detail;
    state.standings = standings;
    const fresh = (state.matches.find((item) => item.id === id));
    if (fresh) state.match = fresh;
    renderMatch();
  }

  function ago(iso) {
    const time = new Date(iso).getTime();
    if (!Number.isFinite(time)) return "";
    const minutes = Math.max(0, Math.round((Date.now() - time) / 60000));
    if (minutes < 60) return `vor ${minutes} Min.`;
    const hours = Math.round(minutes / 60);
    if (hours < 36) return `vor ${hours} Std.`;
    return `vor ${Math.round(hours / 24)} Tagen`;
  }
  async function showNews() {
    state.article = null;
    state.match = null;
    view.innerHTML = '<p class="empty">Nachrichten werden geladen.</p>';
    try {
      state.news = (await call("/v1/news?language=de")).data || [];
      state.error = "";
    } catch (error) {
      state.error = error.message;
      state.news = [];
    }
    if (!current()) return;
    view.innerHTML = (state.error ? `<p class="banner">${esc(state.error)}</p>` : "") + (state.news.length ? `<div class="feed">${state.news.map((article, index) => {
      const source = article.sources?.[0]?.handle ? "@" + article.sources[0].handle : article.publisher || "Goalavo";
      const excerpt = String(article.body || "").replace(/\s+/g, " ").slice(0, 160);
      return `<button class="story" type="button" data-news="${index}">
        <span class="kicker ${article.rumor ? "warn" : ""}">${esc(article.rumor ? "Gerücht" : (article.category || "News"))}</span>
        <strong>${esc(article.title)}</strong>
        <span class="muted">${esc(excerpt)}${excerpt.length >= 160 ? "…" : ""}</span>
        <span class="muted">${esc(source)} · ${esc(ago(article.publishedAt))}</span>
      </button>`;
    }).join("")}</div>` : '<p class="empty">Keine Nachrichten.</p>');
  }
  function renderArticle() {
    const article = state.article;
    if (!article) return;
    const paragraphs = String(article.body || "").split(/\n{2,}|\n/).filter(Boolean);
    const sources = (article.sources || []).map((source) => source.url ? `<a href="${esc(source.url)}" rel="noreferrer">${esc(source.handle ? "@" + source.handle : "Quelle")}</a>` : "").filter(Boolean).join(" · ");
    view.innerHTML = `<button class="back" type="button" id="news-back">‹ Zurück</button>
      <article class="article">
        <span class="kicker ${article.rumor ? "warn" : ""}">${esc(article.rumor ? "Gerücht" : (article.category || "News"))}</span>
        <h1>${esc(article.title)}</h1>
        <p class="muted">${esc(ago(article.publishedAt))}${sources ? " · " + sources : ""}</p>
        ${paragraphs.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}
      </article>`;
  }

  function renderChat() {
    const signedIn = Boolean(state.session);
    const suggestions = ["Wer führt die Bundesliga an?", "Wie steht es in den Live-Spielen?", "Was ist die letzte Meldung?"];
    view.innerHTML = `<article class="article">
      <h1>Goalavo AI</h1>
      <p class="muted">Fragen an die Spieldaten kosten einen Credit. Wenn dort nichts steht, suchen Netz und X für drei Credits.</p>
      ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
      <div class="thread">${state.chat.map((message) => `<p class="bubble ${message.role === "user" ? "user" : ""}">${esc(message.content)}</p>`).join("")}</div>
      ${signedIn
        ? `<form class="composer" id="ask"><input name="question" placeholder="Frag nach einem Spiel, Spieler oder Verein" required ${state.asking ? "disabled" : ""}><button class="primary" type="submit" ${state.asking ? "disabled" : ""}>${state.asking ? "Sucht …" : "Fragen"}</button></form>`
        : '<button class="primary" type="button" id="to-account">Anmelden und fragen</button>'}
      ${signedIn && !state.chat.length ? `<div class="suggestions">${suggestions.map((item) => `<button type="button" data-suggest="${esc(item)}">${esc(item)}</button>`).join("")}</div>` : ""}
    </article>`;
  }
  function chatPayload() {
    const items = state.chat.filter((item) => item.role === "user" || item.role === "assistant");
    const out = [];
    for (const item of items) {
      if (!out.length && item.role !== "user") continue;
      if (out.length && out[out.length - 1].role === item.role) out.pop();
      out.push(item);
    }
    if (out.length && out[out.length - 1].role !== "user") out.pop();
    return out.slice(-9);
  }

  async function showAccount() {
    state.tab = "konto";
    state.match = null;
    state.article = null;
    drawChrome();
    if (state.session) {
      try { state.overview = await call("/v1/account/overview"); }
      catch { state.overview = null; }
    }
    if (!current()) return;
    const profile = state.session?.profile;
    const credits = state.overview?.credits;
    view.innerHTML = profile ? `<article class="article">
        <h1>${esc(profile.displayName || "Konto")}</h1>
        <p>${esc(profile.email || "")}</p>
        <p>Tarif ${esc(profile.plan || "free")}${credits ? ` · ${esc(credits.remaining)} von ${esc(credits.monthly)} Credits übrig` : ""}</p>
        <p class="muted">Abo und Credit-Pakete laufen in der Android-App über Google Play. Auf der Website kannst du Spiele, News und die KI nutzen.</p>
        <button class="primary" type="button" id="logout">Abmelden</button>
      </article>` : `<article class="article"><h1>Konto</h1>
        <p class="muted">Ein Konto gilt in der App und hier. Das Passwort hat mindestens 12 Zeichen.</p>
        ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
        <form class="auth" id="auth">
          <input name="email" type="email" placeholder="E-Mail" autocomplete="username" required>
          <input name="password" type="password" placeholder="Passwort, mindestens 12 Zeichen" autocomplete="current-password" required minlength="12">
          <input name="displayName" placeholder="Name, nur für die Registrierung" autocomplete="nickname" maxlength="60">
          <button class="primary" name="mode" value="login">Anmelden</button>
          <button class="text" name="mode" value="register">Registrieren</button>
        </form></article>`;
  }

  async function openTab(tab) {
    state.tab = tab;
    state.error = "";
    state.match = null;
    drawChrome();
    if (tab === "spiele" || tab === "live") return showMatches();
    if (tab === "news") return showNews();
    if (tab === "ai") return renderChat();
    return showAccount();
  }

  document.querySelector("#account")?.addEventListener("click", () => openTab("konto"), { signal });
  document.addEventListener("error", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.letter || !img.closest(".goalavo")) return;
    const span = document.createElement("span");
    span.className = "crest";
    span.textContent = img.dataset.letter;
    img.replaceWith(span);
  }, { capture: true, signal });
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest(".goalavo")) return;
    const tab = target.closest("[data-tab]");
    if (tab) return openTab(tab.dataset.tab);
    const shiftBy = target.closest("[data-shift]");
    if (shiftBy) {
      state.date = shift(state.date, Number(shiftBy.dataset.shift));
      state.filter = "";
      return showMatches();
    }
    const day = target.closest("[data-day]");
    if (day) {
      const [year, month, date] = day.dataset.day.split("-").map(Number);
      state.date = new Date(year, month - 1, date);
      state.filter = "";
      return showMatches();
    }
    const scope = target.closest("[data-scope]");
    if (scope) {
      state.scope = scope.dataset.scope;
      state.open.clear();
      state.closed.clear();
      return listShell();
    }
    const league = target.closest("[data-league]");
    if (league) {
      const key = league.dataset.league;
      const bag = state.filter.trim() || state.tab === "live" || state.scope === "top" ? state.closed : state.open;
      if (bag.has(key)) bag.delete(key);
      else bag.add(key);
      return renderBoard();
    }
    const match = target.closest("[data-id]");
    if (match) {
      state.detail = null;
      state.panel = "verlauf";
      return openMatch(match.dataset.id);
    }
    const story = target.closest("[data-news]");
    if (story) {
      state.article = state.news[Number(story.dataset.news)];
      return renderArticle();
    }
    const panel = target.closest("[data-panel]");
    if (panel) {
      state.panel = panel.dataset.panel;
      return renderMatch();
    }
    const suggest = target.closest("[data-suggest]");
    if (suggest) {
      const input = document.querySelector('#ask input[name="question"]');
      if (input) input.value = suggest.dataset.suggest;
      document.querySelector("#ask")?.requestSubmit();
      return;
    }
    if (target.id === "back") {
      state.match = null;
      state.detail = null;
      return listShell();
    }
    if (target.id === "news-back") return showNews();
    if (target.id === "to-account") return openTab("konto");
    if (target.id === "logout") {
      saveSession(null);
      state.overview = null;
      state.error = "";
      return showAccount();
    }
  }, { signal });
  document.addEventListener("input", (event) => {
    if (event.target.id !== "filter") return;
    state.filter = event.target.value;
    renderBoard();
  }, { signal });
  document.addEventListener("submit", async (event) => {
    if (event.target.id === "ask") {
      event.preventDefault();
      const question = new FormData(event.target).get("question").toString().trim();
      if (!question || state.asking) return;
      state.chat.push({ role: "user", content: question });
      state.error = "";
      state.asking = true;
      renderChat();
      try {
        const result = await call("/v1/ai/chat", {
          method: "POST",
          body: JSON.stringify({ messages: chatPayload(), answerLength: "normal" }),
        });
        state.chat.push({ role: "assistant", content: result.text || result.answer || "Keine Antwort." });
      } catch (error) {
        state.error = error.message;
      } finally {
        state.asking = false;
        if (current()) renderChat();
      }
    }
    if (event.target.id === "auth") {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.target));
      const mode = event.submitter?.value || "login";
      if (mode === "register" && !String(data.displayName || "").trim()) {
        state.error = "Zum Registrieren fehlt noch der Name.";
        return showAccount();
      }
      const payload = mode === "login"
        ? { email: data.email, password: data.password }
        : { email: data.email, password: data.password, displayName: String(data.displayName).trim() };
      try {
        const result = await call("/v1/account/" + mode, { method: "POST", body: JSON.stringify(payload) });
        state.error = "";
        saveSession({ token: result.token, profile: result.profile });
        if (!current()) return;
        await showAccount();
      } catch (error) {
        if (!current()) return;
        state.error = error.message;
        showAccount();
      }
    }
  }, { signal });

  timer = setInterval(() => {
    if (!current()) return;
    const typing = document.activeElement && document.activeElement.id === "filter";
    if (typing) return;
    if (state.match && liveStates.has(state.match.status)) {
      const id = state.match.id;
      state.cache.delete(dayKey(state.date));
      loadDay(state.date).then((matches) => {
        if (!current() || state.match?.id !== id) return;
        state.matches = matches;
        const fresh = matches.find((item) => item.id === id);
        if (fresh) state.match = fresh;
        return openMatch(id);
      }).catch(() => {});
      return;
    }
    if (state.tab !== "live" && state.tab !== "spiele") return;
    if (state.match || state.article) return;
    const key = state.tab === "live" ? dayKey(new Date()) : dayKey(state.date);
    state.cache.delete(key);
    if (state.tab === "live") state.cache.delete(dayKey(shift(new Date(), -1)));
    const loader = state.tab === "live"
      ? Promise.all([loadDay(new Date()), loadDay(shift(new Date(), -1))]).then(([today, yesterday]) => [...new Map([...yesterday, ...today].map((match) => [match.id, match])).values()])
      : loadDay(state.date);
    loader.then((matches) => {
      if (!current() || state.match || state.tab === "news" || state.tab === "ai" || state.tab === "konto") return;
      state.matches = matches;
      drawChrome();
      if (document.querySelector("#board")) renderBoard();
    }).catch(() => {});
  }, 20000);

  drawChrome();
  openTab("spiele");
})();
