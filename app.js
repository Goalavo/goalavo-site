(() => {
  window.__goalavoBoot?.();
  const controller = new AbortController();
  const { signal } = controller;
  let timer = 0;
  let viewRevision = 0;
  let refreshingRevision = -1;
  const token = {};
  window.__goalavoToken = token;
  const current = () => window.__goalavoToken === token;
  const activeView = (revision) => current() && revision === viewRevision;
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
  const newsCategories = [["personal", "Für dich"], ["top", "Top News"], ["club", "Mein Verein"], ["transfers", "Transfers"]];
  const settingsKey = "goalavo-web-settings";
  const xHost = "https://platform.twitter.com";
  const postImages = new Map();
  const liveStates = new Set(["1H", "2H", "HT", "ET", "BT", "P", "LIVE", "INT"]);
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

  const initialSession = readSession();
  const settings = readSettings();
  const state = {
    tab: settings.start,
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
    newsCategory: initialSession ? "personal" : "top",
    newsClub: "",
    clubNames: new Map(),
    article: null,
    chat: [],
    chatError: "",
    session: initialSession,
    overview: null,
    error: "",
    asking: false,
  };

  function readSession() {
    try { return JSON.parse(localStorage.getItem("goalavo-session") || "null"); }
    catch { return null; }
  }
  function readSettings() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(settingsKey) || "null"); }
    catch { saved = null; }
    return {
      start: tabs.some(([id]) => id === saved?.start) ? saved.start : "spiele",
      images: saved?.images !== false,
      hideRumors: saved?.hideRumors === true,
      autoX: saved?.autoX === true,
    };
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

  async function call(path, options = {}, credential = state.session?.token) {
    const headers = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(credential ? { Authorization: "Bearer " + credential } : {}),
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
  function drawChrome() {
    const liveCount = state.tab === "live" ? state.matches.filter((match) => liveStates.has(match.status)).length : 0;
    tabBar.innerHTML = tabs.map(([id, label]) => {
      const extra = id === "live" && liveCount ? `<em>${liveCount}</em>` : "";
      return `<button type="button" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ""}>${label}${extra}</button>`;
    }).join("");
    const account = document.querySelector("#account");
    if (account) account.textContent = state.session?.profile?.displayName || "Konto";
    const settingsButton = document.querySelector("#settings");
    if (state.tab === "einstellungen") settingsButton?.setAttribute("aria-current", "page");
    else settingsButton?.removeAttribute("aria-current");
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
    const score = match.score?.[side];
    return score == null ? '<b class="dash">–</b>' : `<b>${esc(score)}</b>`;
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
    const liveCount = document.querySelector("#live-count");
    if (liveCount) {
      const count = state.matches.filter((match) => liveStates.has(match.status)).length;
      const label = count === 1 ? "1 Spiel läuft gerade." : `${count} Spiele laufen gerade.`;
      if (liveCount.textContent !== label) liveCount.textContent = label;
    }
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
      ${state.error ? `<p class="banner" role="alert">${esc(state.error)} <button type="button" class="text" data-retry-matches>Erneut laden</button></p>` : ""}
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
        </div>` : '<p class="muted" id="live-count" role="status"></p>'}
        <input class="search" id="filter" aria-label="Mannschaft oder Wettbewerb suchen" placeholder="Mannschaft oder Wettbewerb" value="${esc(state.filter)}" autocomplete="off">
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
  async function loadBoard(tab, date, refresh = false) {
    const today = new Date();
    const days = tab === "live" ? [shift(today, -1), today] : [date];
    if (refresh) for (const day of days) state.cache.delete(dayKey(day));
    const games = await Promise.all(days.map(loadDay));
    return [...new Map(games.flat().map((match) => [match.id, match])).values()];
  }
  async function showMatches() {
    const revision = ++viewRevision;
    state.match = null;
    state.article = null;
    state.error = "";
    view.innerHTML = '<p class="empty" role="status">Spiele werden geladen.</p>';
    try {
      const matches = await loadBoard(state.tab, state.date);
      if (!activeView(revision)) return;
      state.matches = matches;
    } catch (error) {
      if (!activeView(revision)) return;
      state.error = error.message;
      state.matches = [];
    }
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
    return match.score ? match.score.map((score) => esc(score ?? "–")).join(" : ") : "– : –";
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
  async function loadMatch(match, revision) {
    const path = "/v1/live/matches/" + numericId(match.id);
    const [detail, standings] = await Promise.allSettled([
      call(path + "/details"),
      call(path + "/standings"),
    ]);
    if (!activeView(revision)) return;
    state.match = match;
    state.detail = detail.status === "fulfilled" ? detail.value : state.detail;
    state.standings = standings.status === "fulfilled" ? standings.value : state.standings;
    state.error = detail.status === "rejected" ? detail.reason.message : "";
    renderMatch();
  }
  async function openMatch(id) {
    const match = state.matches.find((item) => item.id === id);
    if (!match) return;
    const revision = ++viewRevision;
    state.match = match;
    state.detail = null;
    state.standings = null;
    state.panel = "verlauf";
    state.error = "";
    view.innerHTML = '<button class="back" type="button" id="back">‹ Zurück</button><p class="empty" role="status">Spiel wird geladen.</p>';
    await loadMatch(match, revision);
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
  function newsTag(article) {
    if (article.rumor) return "Gerücht";
    return article.category === "transfer" ? "Transfer" : "Fußball";
  }
  function httpsUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url : null;
    } catch { return null; }
  }
  function articleSources(article) {
    const sources = Array.isArray(article.sources) ? [...article.sources] : [];
    if (article.originalUrl) sources.push({ url: article.originalUrl, handle: article.publisher });
    const links = new Map();
    for (const source of sources) {
      const url = httpsUrl(source?.url);
      if (!url) continue;
      const post = /^(?:www\.|mobile\.)?(?:x|twitter)\.com$/.test(url.hostname)
        ? /^\/([a-z0-9_]{1,15})\/status\/(\d{1,22})\/?$/i.exec(url.pathname) : null;
      if (post) {
        const [, handle, id] = post;
        links.set("x:" + id, { url: `https://x.com/${handle}/status/${id}`, label: "@" + handle, id });
      } else {
        links.set(url.href, { url: url.href, label: url.hostname.replace(/^www\./, "") });
      }
    }
    return [...links.values()];
  }
  function newsImage(image, className) {
    const url = httpsUrl(image);
    return url ? `<img class="${className}" data-news-image src="${esc(url.href)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : "";
  }
  function articleImage(article, sources = articleSources(article)) {
    return httpsUrl(article.image)?.href || sources.map(({ id }) => postImages.get(id)).find(Boolean);
  }
  function renderNews({ clubs = [], message = "", loading = false } = {}) {
    const activeElement = document.activeElement;
    const focus = activeElement?.dataset?.newsCategory;
    const showClubSelect = state.newsCategory === "club" && clubs.length > 1;
    const feed = state.news.map((article, index) => {
      if (settings.hideRumors && article.rumor) return "";
      const sources = articleSources(article);
      const source = sources[0];
      const time = ago(article.publishedAt);
      const excerpt = String(article.body || "").replace(/\s+/g, " ").slice(0, 160);
      return `<article class="story">
        <button class="story-open" type="button" data-news="${index}">
          ${settings.images ? newsImage(articleImage(article, sources), "story-image") : ""}
          <span class="story-copy">
            <span class="kicker ${article.rumor ? "warn" : ""}">${newsTag(article)}</span>
            <strong>${esc(article.title)}</strong>
            <span class="story-excerpt">${esc(excerpt)}${excerpt.length >= 160 ? "…" : ""}</span>
          </span>
        </button>
        <div class="story-source">
          ${source
            ? `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer"${source.id ? ` aria-label="Originalpost von ${esc(source.label)} auf X öffnen"` : ""}>${source.id ? "X · " : ""}${esc(source.label)}</a>`
            : `<span>${esc(article.publisher || "Goalavo")}</span>`}
          ${time ? `<span>${esc(time)}</span>` : ""}
        </div>
      </article>`;
    }).join("");
    if (!feed && state.news.length && settings.hideRumors) message = "In dieser Kategorie sind alle Meldungen als Gerücht markiert.";
    view.innerHTML = `<section class="news-page" aria-labelledby="news-title">
      <header class="news-header">
        <h1 id="news-title">News</h1>
        <div class="news-categories" role="group" aria-label="News-Kategorien">
          ${newsCategories.map(([id, label]) => `<button type="button" data-news-category="${id}" aria-pressed="${state.newsCategory === id}">${label}</button>`).join("")}
        </div>
      </header>
      ${showClubSelect ? `<label class="news-club">Verein
        <select id="news-club-select">${clubs.map((id) => `<option value="${id}" ${id === state.newsClub ? "selected" : ""}>${esc(state.clubNames.get(id) || "Verein " + id)}</option>`).join("")}</select>
      </label>` : ""}
      ${state.error ? `<p class="banner" role="alert">${esc(state.error)} <button type="button" class="text" data-retry-news>Erneut laden</button></p>` : ""}
      ${message || loading ? `<div class="news-message" role="status"><p>${esc(message || "Nachrichten werden geladen.")}</p>
        ${!state.session?.token && ["personal", "club"].includes(state.newsCategory) && !loading ? '<button class="primary" type="button" id="to-account">Anmelden</button>' : ""}
      </div>` : ""}
      ${feed ? `<div class="feed">${feed}</div>` : ""}
    </section>`;
    if (focus) view.querySelector(`[data-news-category="${focus}"]`)?.focus();
    else if (activeElement?.id === "news-club-select") view.querySelector("#news-club-select")?.focus();
  }
  async function showNews() {
    const revision = ++viewRevision;
    state.article = null;
    state.match = null;
    state.error = "";
    state.news = [];
    const category = state.newsCategory;
    const profile = state.overview?.profile || state.session?.profile;
    const preferences = profile?.preferences;
    const clubs = category === "club" ? (preferences?.favoriteClubs || []).flatMap((key) => /^(?:api-football|goalise):([1-9]\d{0,15})$/.exec(key)?.[1] || []).slice(0, 12) : [];
    if (category === "personal") {
      if (!state.session?.token) return renderNews({ message: "Melde dich für Nachrichten zu deinen Favoriten an." });
      if (!preferences?.favoriteClubs?.length && !preferences?.favorites?.length) {
        return renderNews({ message: "Markiere in der Goalavo-App Vereine oder Ligen als Favoriten." });
      }
    }
    if (category === "club" && !clubs.length) return renderNews({ message: state.session?.token ?
      "Markiere in der Goalavo-App einen Verein als Favoriten." : "Melde dich für Nachrichten zu deinen Lieblingsvereinen an." });
    const club = clubs.includes(state.newsClub) ? state.newsClub : clubs[0];
    if (club) state.newsClub = club;
    const query = new URLSearchParams({ language: "de" });
    if (club) query.set("team", club);
    if (category === "transfers") query.set("category", "transfer");
    renderNews({ clubs, loading: true });
    const names = clubs.filter((id) => !state.clubNames.has(id)).map(async (id) => {
      const { data } = await call("/v1/live/sportradar/profiles/club/" + id, {}, null);
      if (data?.name) state.clubNames.set(id, data.name);
    });
    void Promise.allSettled(names).then(() => {
      if (!names.length || !activeView(revision)) return;
      const select = document.querySelector("#news-club-select");
      for (const option of select?.options || []) {
        if (state.clubNames.has(option.value)) option.textContent = state.clubNames.get(option.value);
      }
    });
    try {
      const { data } = await call("/v1/news?" + query, {}, category === "personal" ? state.session.token : null);
      if (!activeView(revision)) return;
      state.news = Array.isArray(data) ? data : [];
      renderNews({ clubs, message: state.news.length ? "" : {
        personal: "Zu deinen Favoriten gibt es gerade keine Nachrichten.",
        club: "Zu diesem Verein gibt es gerade keine Nachrichten.",
        transfers: "Es gibt gerade keine Transfermeldungen.",
        top: "Es gibt gerade keine Nachrichten.",
      }[category] });
    } catch (error) {
      if (!activeView(revision)) return;
      state.error = error.message;
      renderNews({ clubs });
    }
  }
  function sourceCards(sources) {
    if (!sources.length) return "";
    return `<section class="article-sources" aria-labelledby="sources-title">
      <h2 id="sources-title">${sources.some(source => source.id) ? "Quellen auf X" : "Quellen"}</h2>
      ${sources.map((source, index) => `<div class="source-card">
        <div class="source-header">
          <div class="source-label">${source.id ? '<span aria-hidden="true" class="source-mark">X</span>' : ""}
            <strong>${esc(source.label)}</strong>
          </div>
          <a class="source-link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${source.id ? "Originalpost öffnen" : "Originalquelle öffnen"}</a>
        </div>
        ${source.id ? `<button class="text x-preview-action" type="button" data-x-preview="${source.id}" aria-controls="x-preview-${index}" aria-expanded="false">X-Beitrag laden</button>
          <div id="x-preview-${index}" class="x-preview" hidden></div>` : ""}
      </div>`).join("")}
    </section>`;
  }
  function loadXPreview(button) {
    const id = button.dataset.xPreview;
    const container = document.getElementById(button.getAttribute("aria-controls"));
    if (!container || !/^\d{1,22}$/.test(id)) return;
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    button.textContent = open ? "X-Beitrag laden" : "X-Beitrag schließen";
    container.hidden = open;
    if (open) {
      container.replaceChildren();
      return;
    }
    const frame = document.createElement("iframe");
    frame.title = "Originalbeitrag auf X";
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    frame.src = xHost + "/embed/Tweet.html?" + new URLSearchParams({ id, lang: "de", dnt: "true", theme: "light", hideThread: "true" });
    container.replaceChildren(frame);
  }
  async function renderArticle() {
    const article = state.article;
    if (!article) return;
    const revision = ++viewRevision;
    const paragraphs = String(article.body || "").split(/\n{2,}|\n/).filter(Boolean);
    const sources = articleSources(article);
    const image = settings.images ? articleImage(article, sources) : "";
    view.innerHTML = `<div class="news-article-page">
      <button class="back" type="button" id="news-back">Zurück zu News</button>
      <article class="article news-article">
        <header>
          <span class="kicker ${article.rumor ? "warn" : ""}">${newsTag(article)}</span>
          <h1>${esc(article.title)}</h1>
          <p class="muted">${[article.publisher || "Goalavo", ago(article.publishedAt)].filter(Boolean).map(esc).join(" · ")}</p>
        </header>
        <div id="article-photo">${image ? articlePhoto(image, article.imageCredit) : ""}</div>
        <div class="article-body">${paragraphs.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}</div>
        ${sourceCards(sources)}
      </article>
    </div>`;
    if (settings.autoX) view.querySelectorAll("[data-x-preview]").forEach(loadXPreview);
    if (image || !settings.images) return;
    const source = sources.find((entry) => entry.id && !postImages.has(entry.id));
    if (!source) return;
    const { image: fallback } = await call("/v1/news/media/" + source.id, {}, null).catch(() => ({}));
    const picture = httpsUrl(fallback)?.href;
    if (fallback !== undefined) postImages.set(source.id, picture || null);
    const slot = activeView(revision) && document.querySelector("#article-photo");
    if (slot && picture) slot.innerHTML = articlePhoto(picture, source.label);
  }
  function articlePhoto(image, credit) {
    return `<figure class="article-photo">${newsImage(image, "article-image")}
      ${credit ? `<figcaption>Bild: ${esc(credit)}</figcaption>` : ""}</figure>`;
  }

  function renderChat() {
    const signedIn = Boolean(state.session);
    const suggestions = [
      ["Tabelle", "Wer führt die Bundesliga an?"],
      ["Live-Spiele", "Wie steht es in den Live-Spielen?"],
      ["News", "Was ist die letzte Meldung?"],
    ];
    const disabled = state.asking ? "disabled" : "";
    view.innerHTML = `<section class="chat-page" aria-labelledby="chat-title">
      <header class="chat-header">
        <img src="/favicon.svg" alt="" width="56" height="56">
        <div><h1 id="chat-title">Goalavo AI</h1><p>Frag nach Spielen, Spielern und Vereinen.</p></div>
      </header>
      <div class="chat-layout">
        <div class="chat-main">
          <div class="thread" id="chat-thread" role="log" aria-label="Gespräch">
            ${state.chat.length ? state.chat.map((message) => {
              const isUser = message.role === "user";
              return `<div class="bubble ${isUser ? "user" : ""}">
                <span class="speaker">${isUser ? "Du" : "Goalavo AI"}</span><p>${esc(message.content)}</p>
              </div>`;
            }).join("") : `<div class="chat-empty"><h2>Was möchtest du wissen?</h2>
              <p>${signedIn ? "Schreib eine Frage oder wähle einen Vorschlag." : "Melde dich an, um eine Frage zu stellen."}</p></div>`}
            ${state.asking ? '<p class="chat-pending" role="status">Goalavo AI sucht nach einer Antwort …</p>' : ""}
          </div>
          <div class="chat-input">
            ${state.chatError ? `<p class="banner" role="alert">${esc(state.chatError)}</p>` : ""}
            ${signedIn ? `<form class="composer" id="ask">
              <label for="chat-question">Deine Frage</label>
              <div class="composer-row">
                <textarea id="chat-question" name="question" rows="2" placeholder="Frag Goalavo AI …" required ${disabled}></textarea>
                <button class="primary" type="submit" ${disabled}>${state.asking ? "Sucht …" : "Fragen"}</button>
              </div>
            </form>` : '<button class="primary" type="button" id="to-account">Anmelden und fragen</button>'}
          </div>
        </div>
        <aside class="chat-side" aria-label="Fragen und Credit-Kosten">
          ${signedIn ? `<h2>Fragevorschläge</h2><div class="suggestions">
            ${suggestions.map(([label, question]) => `<button type="button" data-suggest="${esc(question)}" ${disabled}><strong>${label}</strong><span>${esc(question)}</span></button>`).join("")}
          </div>` : ""}
          <div class="chat-costs"><h2>Credit-Kosten</h2><dl>
            <div><dt>Spieldaten</dt><dd>1 Credit</dd></div>
            <div><dt>Suche im Web und auf X</dt><dd>3 Credits</dd></div>
          </dl></div>
        </aside>
      </div>
    </section>`;
    const thread = document.querySelector("#chat-thread");
    if (thread && state.chat.length) thread.scrollTop = thread.scrollHeight;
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
    const revision = ++viewRevision;
    state.match = null;
    state.article = null;
    drawChrome();
    if (state.session) {
      view.innerHTML = '<p class="empty" role="status">Konto wird geladen.</p>';
      const overview = await call("/v1/account/overview").catch(() => null);
      if (!activeView(revision)) return;
      state.overview = overview;
    }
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

  function showSettings() {
    viewRevision++;
    state.article = null;
    view.innerHTML = `<section class="settings-page" aria-labelledby="settings-title">
      <h1 id="settings-title">Einstellungen</h1>
      <div class="settings-grid">
        <section>
          <h2>Anzeige</h2>
          <label class="setting-row" for="setting-start">Startbereich
            <select id="setting-start" data-setting="start">${tabs.map(([id, label]) => `<option value="${id}" ${settings.start === id ? "selected" : ""}>${label}</option>`).join("")}</select>
          </label>
        </section>
        <section>
          <h2>News</h2>
          <label class="setting-row">Bilder anzeigen <input type="checkbox" data-setting="images" ${settings.images ? "checked" : ""}></label>
          <label class="setting-row">Gerüchte ausblenden <input type="checkbox" data-setting="hideRumors" ${settings.hideRumors ? "checked" : ""}></label>
          <label class="setting-row">X-Vorschauen automatisch laden <input type="checkbox" data-setting="autoX" ${settings.autoX ? "checked" : ""}></label>
          <p>Zum Laden der Vorschau verbindet sich dein Browser mit X.</p>
        </section>
        <section>
          <h2>Konto</h2>
          <a class="source-link" href="/konto-loeschen/">Konto löschen</a>
        </section>
      </div>
      <p class="settings-status" id="settings-status" role="status">Die Einstellungen gelten für diesen Browser.</p>
    </section>`;
    view.querySelector("#settings-title")?.setAttribute("tabindex", "-1");
    view.querySelector("#settings-title")?.focus({ preventScroll: true });
  }

  async function openTab(tab) {
    state.tab = tab;
    state.error = "";
    state.match = null;
    drawChrome();
    if (tab === "spiele" || tab === "live") return showMatches();
    if (tab === "news") return showNews();
    if (tab === "einstellungen") return showSettings();
    if (tab === "ai") {
      viewRevision++;
      return renderChat();
    }
    return showAccount();
  }

  document.querySelector("#account")?.addEventListener("click", () => openTab("konto"), { signal });
  document.querySelector("#settings")?.addEventListener("click", () => openTab("einstellungen"), { signal });
  window.addEventListener("message", (event) => {
    if (event.origin !== xHost) return;
    const frame = [...view.querySelectorAll(".x-preview iframe")].find((item) => item.contentWindow === event.source);
    if (!frame) return;
    let data = event.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data.replace(/^twttr\.embed/, "")); }
      catch { return; }
    }
    const message = data?.["twttr.embed"] || data;
    const params = Array.isArray(message?.params) ? message.params[0] : message?.params;
    const height = Number(params?.height);
    if (message?.method === "twttr.private.resize" && Number.isFinite(height) && height >= 40 && height <= 3200) {
      frame.style.height = Math.ceil(height) + "px";
    } else if (message?.method === "twttr.private.no_results") {
      const notice = document.createElement("p");
      notice.textContent = "Die Vorschau ist nicht verfügbar. Du kannst den Originalpost über den Link öffnen.";
      frame.replaceWith(notice);
    }
  }, { signal });
  document.addEventListener("error", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.closest(".goalavo")) return;
    if (img.hasAttribute("data-news-image")) {
      (img.closest(".article-photo") || img).remove();
      return;
    }
    if (!img.dataset.letter) return;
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
    const preview = target.closest("[data-x-preview]");
    if (preview) return loadXPreview(preview);
    if (target.closest("[data-retry-matches]")) return showMatches();
    const category = target.closest("[data-news-category]");
    if (category) {
      state.newsCategory = category.dataset.newsCategory;
      return showNews();
    }
    if (target.closest("[data-retry-news]")) return showNews();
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
    if (match) return openMatch(match.dataset.id);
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
      const input = document.querySelector("#chat-question");
      if (input) input.value = suggest.dataset.suggest;
      document.querySelector("#ask")?.requestSubmit();
      document.querySelector("#chat-thread")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (target.id === "back") {
      viewRevision++;
      state.match = null;
      state.detail = null;
      state.error = "";
      return listShell();
    }
    if (target.id === "news-back") return showNews();
    if (target.id === "to-account") return openTab("konto");
    if (target.id === "logout") {
      saveSession(null);
      state.overview = null;
      state.error = "";
      state.chat = [];
      state.chatError = "";
      return showAccount();
    }
  }, { signal });
  document.addEventListener("input", (event) => {
    if (event.target.id !== "filter") return;
    state.filter = event.target.value;
    renderBoard();
  }, { signal });
  document.addEventListener("change", (event) => {
    const setting = event.target.dataset?.setting;
    if (setting === "start" || ["images", "hideRumors", "autoX"].includes(setting)) {
      settings[setting] = setting === "start" ? event.target.value : event.target.checked;
      const status = document.querySelector("#settings-status");
      try {
        localStorage.setItem(settingsKey, JSON.stringify(settings));
        if (status) status.textContent = "Einstellungen gespeichert.";
      } catch {
        if (status) status.textContent = "Die Änderung gilt bis zum Neuladen.";
      }
      return;
    }
    if (event.target.id !== "news-club-select") return;
    state.newsClub = event.target.value;
    return showNews();
  }, { signal });
  document.addEventListener("keydown", (event) => {
    if (event.target.id !== "chat-question" || event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    event.target.form?.requestSubmit();
  }, { signal });
  document.addEventListener("submit", async (event) => {
    if (event.target.id === "ask") {
      event.preventDefault();
      const question = new FormData(event.target).get("question").toString().trim();
      if (!question || state.asking) return;
      const session = state.session;
      state.chat.push({ role: "user", content: question });
      state.chatError = "";
      state.asking = true;
      renderChat();
      try {
        const result = await call("/v1/ai/chat", {
          method: "POST",
          body: JSON.stringify({ messages: chatPayload(), answerLength: "normal" }),
        });
        if (state.session === session) state.chat.push({ role: "assistant", content: result.text || result.answer || "Keine Antwort." });
      } catch (error) {
        if (state.session === session) state.chatError = error.message;
      } finally {
        state.asking = false;
        if (current() && state.tab === "ai") {
          renderChat();
          document.querySelector("#chat-question")?.focus({ preventScroll: true });
        }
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
      const revision = viewRevision;
      try {
        const result = await call("/v1/account/" + mode, { method: "POST", body: JSON.stringify(payload) });
        if (!current()) return;
        saveSession({ token: result.token, profile: result.profile });
        if (activeView(revision)) {
          state.error = "";
          await showAccount();
        }
      } catch (error) {
        if (!activeView(revision)) return;
        state.error = error.message;
        showAccount();
      }
    }
  }, { signal });

  timer = setInterval(async () => {
    const revision = viewRevision;
    if (!current() || refreshingRevision === revision) return;
    if (state.tab !== "live" && state.tab !== "spiele") return;
    const match = state.match;
    if (match) {
      if (!liveStates.has(match.status) || (!state.detail && !state.error)) return;
    } else if (!document.querySelector("#board")) return;
    refreshingRevision = revision;
    try {
      const matches = await loadBoard(state.tab, state.date, true);
      if (!activeView(revision)) return;
      state.matches = matches;
      if (match) {
        await loadMatch(matches.find((item) => item.id === match.id) || match, revision);
        return;
      }
      drawChrome();
      if (state.error) {
        state.error = "";
        listShell();
      } else renderBoard();
    } catch { /* Keep the last successful view during a failed background refresh. */ }
    finally {
      if (refreshingRevision === revision) refreshingRevision = -1;
    }
  }, 20000);

  drawChrome();
  openTab(settings.start);
})();
