(() => {
  window.__goalavoBoot?.();
  const controller = new AbortController();
  const { signal } = controller;
  let timer = 0;
  let viewRevision = 0;
  let refreshingRevision = -1;
  let navigationMarkup = "";
  const token = {};
  window.__goalavoToken = token;
  const uiLang = (() => {
    try {
      const saved = localStorage.getItem("goalavo-ui");
      if (saved === "de" || saved === "en") return saved;
    } catch {}
    return (navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en";
  })();
  document.documentElement.lang = uiLang;
  const L = (de, en) => (uiLang === "en" ? en : de);
  const uiLocale = uiLang === "en" ? "en-GB" : "de-DE";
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
  const adRails = [...document.querySelectorAll("[data-ad-rail]")];
  let sideAdsRequest;
  let countryRequest;
  let consentAdsBound = false;

  const host = location.hostname;
  const API = host === "goalavo.com" || host === "www.goalavo.com"
    ? "https://goalavo-api.onrender.com"
    : "";

  const tabs = [["home", "Home"], ["spiele", L("Spiele", "Matches")], ["live", "Live"], ["news", "News"], ["ai", L("KI", "AI")]];
  const routes = new Set([...tabs.map(([id]) => id), "admin", "profil", "einstellungen", "tarife", "suche", "spiel", "tabelle", "verein", "spieler"]);
  const ADMIN_EMAIL = "rostpeter94@gmail.com";
  const matchPanels = [["verlauf", L("Verlauf", "Events")], ["aufstellung", L("Aufstellung", "Lineups")], ["statistik", L("Statistik", "Stats")], ["tabelle", L("Tabelle", "Table")]];
  const newsCategories = [["personal", L("Für dich", "For you")], ["top", "Top News"], ["club", L("Mein Verein", "My club")], ["transfers", "Transfers"]];
  const newsLanguages = Object.entries({ de: "Deutsch", en: "English", es: "Español", fr: "Français", it: "Italiano", pt: "Português", nl: "Nederlands", tr: "Türkçe", el: "Ελληνικά", ar: "العربية", ja: "日本語" });
  const settingChoices = {
    start: tabs, theme: [[ "light", L("Hell", "Light") ], [ "dark", L("Dunkel", "Dark") ], [ "system", "System" ]],
    readingSize: [["1", "Standard"], ["1.15", L("Groß", "Large")], ["1.3", L("Sehr groß", "Extra large")]],
    kickoffClock: [["24h", L("24 Stunden", "24-hour")], ["12h", L("12 Stunden", "12-hour")]],
    newsTab: [["auto", L("Automatisch", "Automatic")], ...newsCategories], language: newsLanguages,
    answerLength: [["standard", "Standard"], ["short", L("Kurz", "Short")], ["detailed", L("Ausführlich", "Detailed")]],
    creditWarning: [["0", L("Aus", "Off")], ["5", L("5 Credits oder weniger", "5 credits or fewer")], ["10", L("10 Credits oder weniger", "10 credits or fewer")]],
    statisticMode: [["total", L("Gesamt", "Total")], ["per-game", L("Pro Spiel", "Per game")], ["per-90", L("Pro 90 Minuten", "Per 90 minutes")]],
    statisticPrecision: [["0", "0"], ["1", "1"], ["2", "2"]],
  };
  const settingDefaults = {
    start: "spiele", theme: "light", readingSize: "1", kickoffClock: "24h", newsTab: "auto", language: "de",
    answerLength: "standard", creditWarning: "0", images: true, hideRumors: false, autoX: false,
    compactMatches: false, hideScores: false, hideTeamLogos: false, hideLeagueFlags: false, reduceMotion: false,
    statisticMode: "total", statisticPrecision: "2",
  };
  const settingsKey = "goalavo-web-settings";
  const xHost = "https://platform.twitter.com";
  const postImages = new Map();
  const checkoutRequests = new Map();
  let confirmedPlan;
  const checkoutId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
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
    ["Argentina", "Copa Argentina"],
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
    "ball possession": ["Ballbesitz", "Possession"],
    expected_goals: ["Expected Goals", "Expected goals"],
    "total shots": ["Schüsse", "Shots"],
    "shots on goal": ["Aufs Tor", "On target"],
    "shots off goal": ["Daneben", "Off target"],
    "blocked shots": ["Geblockt", "Blocked"],
    "shots insidebox": ["Im Strafraum", "Inside the box"],
    "shots outsidebox": ["Außerhalb", "Outside the box"],
    "corner kicks": ["Ecken", "Corners"],
    offsides: ["Abseits", "Offsides"],
    fouls: ["Fouls", "Fouls"],
    "yellow cards": ["Gelbe Karten", "Yellow cards"],
    "red cards": ["Rote Karten", "Red cards"],
    "goalkeeper saves": ["Paraden", "Saves"],
    "total passes": ["Pässe", "Passes"],
    "passes accurate": ["Angekommen", "Accurate"],
    "passes %": ["Passquote", "Pass accuracy"],
  };
  function statLabel(name) {
    const pair = statNames[String(name || "").toLowerCase()];
    return pair ? pair[uiLang === "en" ? 1 : 0] : String(name || "").replaceAll("_", " ");
  }

  const initialSession = readSession();
  const settings = readSettings();
  const state = {
    tab: settings.start,
    date: new Date(),
    scope: "top",
    cache: new Map(),
    matches: [],
    open: new Set(),
    closed: new Set(),
    match: null,
    detail: null,
    standings: null,
    panel: "verlauf",
    news: [],
    newsCache: new Map(),
    newsCategory: "top",
    newsClub: "",
    clubNames: new Map(),
    article: null,
    chat: [],
    chatError: "",
    chatModel: "match",
    deepOffer: false,
    session: initialSession,
    overview: null,
    error: "",
    authMode: "login",
    onboarding: null,
    asking: false,
    accountRequest: null,
    favoriteRequest: null,
    lastList: "",
    favoriteLimit: 18,
    catalog: null,
  };

  function routePath(tab, fields = {}) {
    const query = new URLSearchParams(Object.entries(fields).filter(([, value]) => value != null && value !== ""));
    return "/" + tab + "/" + (query.size ? "?" + query : "");
  }
  function navigate(tab, fields, replace = false) {
    const path = routePath(tab, fields);
    if (location.pathname + location.search !== path) {
      history[replace ? "replaceState" : "pushState"](null, "", path);
    }
    return showRoute();
  }
  function dateFromKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return null;
    const [year, month, day] = key.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return dayKey(date) === key ? date : null;
  }
  function providerId(value) {
    return /^(?:(?:api-football|goalise|sportradar):)?([1-9]\d{0,14})$/.exec(value ?? "")?.[1];
  }
  function leagueId(value) {
    return /^api-football-league-[1-9]\d{0,14}$/.test(value ?? "") ? value : null;
  }
  function fixturePath(match, panel = "verlauf") {
    const kickoff = String(match.kickoff ?? "").slice(0, 10);
    return routePath("spiel", { id: match.id, datum: dateFromKey(kickoff) ? kickoff : dayKey(state.date), ansicht: panel === "verlauf" ? "" : panel });
  }

  function readSession() {
    try { return JSON.parse(localStorage.getItem("goalavo-session") || "null"); }
    catch { return null; }
  }
  function installId() {
    const key = "goalavo-install";
    let value = "";
    try { value = localStorage.getItem(key) || ""; } catch { value = ""; }
    if (!/^[A-Za-z0-9]{32}$/.test(value)) {
      value = (crypto.randomUUID?.() || `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}0000000000000000`).replace(/-/g, "").slice(0, 32);
      try { localStorage.setItem(key, value); } catch {}
    }
    return value;
  }
  function readSettings() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(settingsKey) || "null"); }
    catch { saved = null; }
    return Object.fromEntries(Object.entries(settingDefaults).map(([key, fallback]) => {
      const value = saved?.[key];
      const valid = settingChoices[key]?.some(([option]) => option === value) ?? (typeof value === "boolean");
      return [key, valid ? value : fallback];
    }));
  }
  function applyAppearance() {
    const root = document.documentElement;
    root.dataset.theme = currentSetting("theme");
    root.classList.toggle("reduce-motion", settings.reduceMotion);
    root.classList.toggle("compact-matches", settings.compactMatches);
    root.style.setProperty("--reading-size", settings.readingSize);
  }
  function currentSetting(key) {
    const profileKey = key === "language" ? "newsLanguage" : key;
    const accountValue = ["theme", "language"].includes(key) && state.session?.profile?.[profileKey];
    return settingChoices[key]?.some(([value]) => value === accountValue) ? accountValue : settings[key];
  }
  function newsLanguage() {
    return currentSetting("language");
  }
  function setSiteLanguage(next) {
    if (next !== "en" && next !== "de") return;
    if (next === uiLang && currentSetting("language") === next) return;
    try {
      localStorage.setItem("goalavo-ui", next);
      const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
      saved.language = next;
      localStorage.setItem(settingsKey, JSON.stringify(saved));
    } catch {}
    const auth = state.session?.token;
    if (!auth) {
      location.reload();
      return;
    }
    void call("/v1/account/news-language", { method: "PATCH", body: JSON.stringify({ newsLanguage: next }) }, auth)
      .catch(() => {})
      .finally(() => location.reload());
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
    if (uiLang === "en") return String(value).replaceAll("-", " ");
    return countryNames[value] || String(value).replaceAll("-", " ");
  }
  function leagueName(match) {
    return match.competitionInfo?.name || L("Weitere Spiele", "Other matches");
  }
  function leagueFlag(info) {
    const code = info?.countryCode;
    if (settings.hideLeagueFlags || !/^[a-z]{2}$/i.test(code || "")) return "";
    const flag = String.fromCodePoint(...[...code.toUpperCase()].map(letter => 127397 + letter.charCodeAt(0)));
    return `<span class="league-flag" aria-hidden="true">${flag}</span>`;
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
      throw new Error(L("Der Server ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.", "The server cannot be reached right now. Please try again in a moment."));
    }
    if (!response.ok) {
      let message = L("Diese Daten sind gerade nicht verfügbar.", "This data is not available right now.");
      try {
        const body = await response.json();
        const raw = Array.isArray(body.message) ? body.message.join(" ") : body.message;
        if (raw === "Invalid password.") message = L("Das Passwort braucht mindestens 12 Zeichen.", "The password needs at least 12 characters.");
        else if (raw === "Invalid display name.") message = L("Bitte einen Namen eintragen.", "Please enter a name.");
        else if (raw === "Confirm your email before using credits.") message = L("Bestätige zuerst deine E-Mail. Den Code findest du im Postfach.", "Confirm your email first. The code is in your inbox.");
        else if (raw === "Invalid verification code.") message = L("Der Code muss aus acht Ziffern bestehen.", "The code must be eight digits.");
        else if (raw === "Verification code is invalid, expired or used. Request a new code.") message = L("Der Code ist falsch, abgelaufen oder schon benutzt. Fordere einen neuen an.", "The code is wrong, expired or already used. Request a new one.");
        else if (raw === "Please wait before requesting another code.") message = L("Warte eine Minute, bevor du einen neuen Code anforderst.", "Wait a minute before requesting another code.");
        else if (raw === "Could not send verification email.") message = L("Die E-Mail konnte gerade nicht gesendet werden.", "The email could not be sent just now.");
        else if (raw === "This email provider is not allowed.") message = L("Diese E-Mail-Adresse können wir nicht annehmen.", "We cannot accept this email address.");
        else if (typeof raw === "string" && raw.length < 180 && !raw.includes("<")) message = raw;
      } catch { /* keep the fallback */ }
      if (response.status === 401) message = path.includes("/account/login") ? L("E-Mail oder Passwort ist falsch.", "The email or password is wrong.") : L("Bitte melde dich an.", "Please sign in.");
      if (response.status === 402) message = L("Deine Credits sind aufgebraucht.", "Your credits are used up.");
      throw new Error(message);
    }
    return response.json();
  }

  function saveSession(session) {
    state.session = session;
    confirmedPlan = session?.profile?.plan;
    state.overview = null;
    state.accountRequest = null;
    checkoutRequests.clear();
    if (session) localStorage.setItem("goalavo-session", JSON.stringify(session));
    else localStorage.removeItem("goalavo-session");
    applyAppearance();
    drawChrome();
    void renderSideAds();
  }
  function loadAccount() {
    const token = state.session?.token;
    if (!token) return Promise.resolve();
    if (state.accountRequest?.token === token) return state.accountRequest.promise;
    const pending = { token };
    state.accountRequest = pending;
    pending.promise = Promise.allSettled([
      call("/v1/account/profile", {}, token),
      call("/v1/account/overview", {}, token),
    ]).then(([profile, overview]) => {
      if (!current() || state.session?.token !== token || state.accountRequest !== pending) return;
      if (profile.status === "fulfilled" && profile.value?.id) {
        state.session.profile = profile.value;
        confirmedPlan = profile.value.plan;
        try { localStorage.setItem("goalavo-session", JSON.stringify(state.session)); } catch {}
      }
      if (overview.status === "fulfilled") state.overview = overview.value;
      applyAppearance();
      drawChrome();
      renderBoardAd();
      void renderSideAds();
    }).finally(() => {
      if (state.accountRequest === pending) state.accountRequest = null;
    });
    return pending.promise;
  }
  function favoriteTeams() {
    return [...new Set((state.session?.profile?.preferences?.favoriteClubs || []).map(providerId).filter(Boolean))];
  }
  function clubLink(id, name, className = "") {
    const valid = providerId(id);
    if (!valid) return esc(name);
    return `<a class="${className}" data-route href="${esc(routePath("verein", { id: "api-football:" + valid }))}">${esc(name)}</a>`;
  }
  function kickoff(match) {
    const time = new Date(match.kickoff);
    if (Number.isNaN(time.getTime())) return "";
    return time.toLocaleTimeString(uiLocale, { hour: "2-digit", minute: "2-digit", hour12: settings.kickoffClock === "12h" });
  }
  function statusLabel(match) {
    if (match.status === "HT") return uiLang === "en" ? "HT" : "HZ";
    if (liveStates.has(match.status)) return match.elapsed ? match.elapsed + "′" : "Live";
    if (match.status === "FT") return L("Ende", "FT");
    if (match.status === "AET") return L("n. V.", "AET");
    if (match.status === "PEN") return L("n. E.", "Pens");
    if (match.status === "PST") return L("verlegt", "postponed");
    if (match.status === "CANC" || match.status === "ABD" || match.status === "AWD") return L("abgesagt", "cancelled");
    if (match.status === "NS" || match.status === "TBD") return kickoff(match);
    return match.status || kickoff(match);
  }
  function applyShellLanguage() {
    const search = document.querySelector("#global-search input");
    if (search) {
      search.placeholder = L("Verein, Spieler oder Liga", "Club, player or league");
      search.setAttribute("aria-label", L("Verein, Spieler oder Liga suchen", "Search for a club, player or league"));
    }
    document.querySelector("#global-search button")?.setAttribute("aria-label", L("Suchen", "Search"));
    document.querySelector("#account")?.setAttribute("aria-label", L("Mein Profil", "My profile"));
    document.querySelector("#account")?.setAttribute("title", L("Mein Profil", "My profile"));
    document.querySelector("#settings")?.setAttribute("aria-label", L("Einstellungen", "Settings"));
    document.querySelector("#settings")?.setAttribute("title", L("Einstellungen", "Settings"));
    tabBar?.setAttribute("aria-label", L("Bereiche", "Sections"));
    document.querySelector(".ad-rail-left")?.setAttribute("aria-label", L("Werbeplatz links", "Advert on the left"));
    document.querySelector(".ad-rail-right")?.setAttribute("aria-label", L("Werbeplatz rechts", "Advert on the right"));
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", L("Spielstände, Tabellen und Nachrichten. Ohne Anmeldung.", "Scores, tables and news. No sign-in required."));
    const headerLanguage = document.querySelector("#header-language");
    const headerMenu = document.querySelector("#header-language-menu");
    if (headerLanguage && headerMenu) {
      const current = headerMenu.querySelector(`[data-ui-lang="${uiLang}"]`);
      const flag = headerLanguage.querySelector(".lang-flag");
      const source = current?.querySelector(".lang-flag");
      if (flag && source) flag.replaceWith(source.cloneNode(true));
      headerLanguage.querySelector(".lang-name").textContent = current?.querySelector(".lang-name")?.textContent || "English";
      headerLanguage.setAttribute("aria-label", L("Sprache", "Language"));
      headerMenu.querySelectorAll("[data-ui-lang]").forEach((option) => {
        option.setAttribute("aria-selected", option.getAttribute("data-ui-lang") === uiLang ? "true" : "false");
      });
    }
    const legal = uiLang === "en"
      ? [["/en/impressum/", "Legal notice"], ["/en/datenschutz/", "Privacy"], ["/en/agb/", "Terms"]]
      : [["/impressum/", "Impressum"], ["/datenschutz/", "Datenschutz"], ["/agb/", "AGB"]];
    const footer = document.querySelector("footer");
    const row = footer?.querySelector('[data-footer="legal"]');
    if (row) {
      const links = row.querySelectorAll("a");
      legal.forEach(([href, label], index) => {
        const link = links[index];
        if (!link) return;
        link.href = href;
        link.textContent = label;
      });
    }
  }
  function isAdmin() {
    const email = state.session?.profile?.email || "";
    return String(email).trim().toLowerCase() === ADMIN_EMAIL;
  }
  function drawChrome() {
    applyShellLanguage();
    const liveCount = state.tab === "live" ? state.matches.filter((match) => liveStates.has(match.status)).length : 0;
    const activeTab = state.tab === "spiel" ? "spiele" : state.tab;
    const markup = tabs.map(([id, label]) => {
      const extra = id === "live" && liveCount ? `<em>${liveCount}</em>` : "";
      return `<a href="${routePath(id)}" data-route ${activeTab === id ? 'aria-current="page"' : ""}>${label}${extra}</a>`;
    }).join("") + (isAdmin() ? `<a href="/admin/" data-route ${state.tab === "admin" ? 'aria-current="page"' : ""}>Admin</a>` : "");
    if (markup !== navigationMarkup) {
      tabBar.innerHTML = markup;
      navigationMarkup = markup;
    }
    const account = document.querySelector("#account");
    if (state.tab === "profil") account?.setAttribute("aria-current", "page");
    else account?.removeAttribute("aria-current");
    const settingsButton = document.querySelector("#settings");
    if (state.tab === "einstellungen") settingsButton?.setAttribute("aria-current", "page");
    else settingsButton?.removeAttribute("aria-current");
    const creditLink = document.querySelector("#credits");
    if (creditLink) {
      creditLink.hidden = !state.session;
      const count = state.overview?.credits?.remaining;
      creditLink.textContent = state.session && Number.isFinite(count) ? `${count.toLocaleString(uiLocale)} ${L("Credits", "credits")}` : "Credits";
      if (state.tab === "tarife") creditLink.setAttribute("aria-current", "page");
      else creditLink.removeAttribute("aria-current");
    }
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
    if (state.tab === "live") return state.matches.filter(match => liveStates.has(match.status));
    if (state.scope === "top") return state.matches.filter(match => isTop(match.competitionInfo));
    return state.matches;
  }
  function expanded(group) {
    if (state.tab === "live" || state.scope === "top") return !state.closed.has(group.key);
    return state.open.has(group.key);
  }
  function scoreCell(match, side) {
    const score = match.score?.[side];
    return score == null ? '<b class="dash">–</b>' : `<b>${esc(score)}</b>`;
  }
  function fixture(match, timeDetail = "", clubContext) {
    const live = liveStates.has(match.status);
    const status = statusLabel(match);
    const date = timeDetail === true ? new Date(match.kickoff) : null;
    const time = timeDetail === "kickoff" ? kickoff(match) : "";
    const detail = date && Number.isFinite(date.getTime()) ? date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) :
      time && time !== status ? time : "";
    const team = (name, logo) => `${settings.hideTeamLogos ? "" : crest(logo, name)}<span class="fixture-team">${esc(name)}</span>`;
    const home = team(match.home, match.homeLogo);
    const away = team(match.away, match.awayLogo);
    const clubLayout = clubContext !== undefined;
    const hasScore = match.score?.[0] != null || match.score?.[1] != null;
    return `<a class="fixture${clubLayout ? " club-fixture" : ""}" data-route href="${esc(fixturePath(match))}">
      <span class="fixture-time">${detail ? `<small>${esc(detail)}</small>` : ""}<span class="status ${live ? "live" : ""}">${live ? '<i class="live-dot"></i>' : ""}${esc(status)}</span></span>
      ${clubLayout ? `<span class="club-fixture-details">
        ${clubContext ? `<small class="club-fixture-context">${esc(clubContext)}</small>` : ""}
        <span class="club-fixture-pair">
          <span class="club-fixture-team">${home}</span>
          ${settings.hideScores ? "" : hasScore ?
            `<span class="club-fixture-score">${scoreCell(match, 0)}<span>:</span>${scoreCell(match, 1)}</span>` :
            '<span class="club-fixture-score is-pending" aria-hidden="true">–</span>'}
          <span class="club-fixture-team">${away}</span>
        </span>
      </span>` : `<span class="sides">
        <span class="side">${home}${settings.hideScores ? "" : scoreCell(match, 0)}</span>
        <span class="side">${away}${settings.hideScores ? "" : scoreCell(match, 1)}</span>
      </span>`}
    </a>`;
  }
  function adsAllowed() {
    return (!state.session?.token || confirmedPlan === "free") && !adsQuietRoute() && viewHasPublisherContent();
  }
  function adsQuietRoute() {
    return ["ai", "tarife", "profil", "einstellungen", "admin", "suche"].includes(state.tab);
  }
  function viewHasPublisherContent() {
    if (view.getAttribute("aria-busy") === "true") return false;
    if (state.tab === "news" && state.article) return String(state.article.body || "").trim().length >= 400;
    if (state.tab === "news") return state.news.length > 0 && Boolean(view.querySelector(".story"));
    if (state.tab === "spiele" || state.tab === "live" || state.tab === "home") return Boolean(view.querySelector(".fixture"));
    if (state.tab === "spiel") return Boolean(state.match && view.querySelector("h1"));
    if (state.tab === "tabelle") return Boolean(view.querySelector("table, .fixture"));
    if (state.tab === "verein" || state.tab === "spieler") {
      return Boolean(view.querySelector("h1")) && (view.innerText || "").replace(/\s+/g, " ").trim().length > 240;
    }
    return false;
  }
  function loadAdConfig() {
    if (!sideAdsRequest) {
      sideAdsRequest = fetch("/ads.json", { signal, cache: "no-cache" })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null);
    }
    return sideAdsRequest;
  }
  function adsenseClient(config) {
    const client = String(config?.adsense?.client || "").trim();
    return /^ca-pub-\d{10,20}$/.test(client) ? client : "";
  }
  function adsenseSlot(config, name) {
    const slot = String(config?.adsense?.slots?.[name] || "").trim();
    return /^\d{6,20}$/.test(slot) ? slot : "";
  }
  function loadAdsense(client) {
    if (document.querySelector("script[data-goalavo-adsense]")) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(client);
    script.crossOrigin = "anonymous";
    script.dataset.goalavoAdsense = client;
    document.head.appendChild(script);
  }
  function adsenseHtml(client, slot) {
    return `<div class="adsense-unit"><span class="board-ad-label">${L("Anzeige", "Ad")}</span>
      <ins class="adsbygoogle" style="display:block" data-ad-client="${esc(client)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
  }
  function pushAdsense(root) {
    for (const unit of root.querySelectorAll("ins.adsbygoogle:not([data-adsbygoogle-status])")) {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
      catch { /* A second push on the same unit is ignored. */ }
    }
  }
  function consentChoice() {
    try { return localStorage.getItem("goalavo-consent") || ""; } catch { return ""; }
  }
  function visitorCountry() {
    if (!countryRequest) {
      countryRequest = fetch("https://get.geojs.io/v1/ip/country", { signal, cache: "no-store" })
        .then((response) => response.ok ? response.text() : "")
        .then((code) => String(code || "").trim().toUpperCase())
        .then((code) => /^[A-Z]{2}$/.test(code) ? code : "")
        .catch(() => "");
    }
    return countryRequest;
  }
  function packageAd(config, placement) {
    const ad = config?.packages?.[placement];
    return ad && typeof ad === "object" ? ad : config?.[placement];
  }
  function bettingAd(config, placement, country) {
    const ad = config?.betting?.[country]?.[placement];
    if (!ad || typeof ad !== "object") return null;
    const url = typeof ad.url === "string" ? ad.url.trim() : "";
    return /^https:\/\//i.test(url) ? ad : null;
  }
  function sideAdHtml(ad) {
    if (typeof ad?.headline !== "string" || !ad.headline.trim() || typeof ad.url !== "string") return "";
    const url = ad.url.trim();
    const internal = /^\/(?!\/)[^\s\\]*$/.test(url);
    const target = internal ? url : httpsUrl(url)?.href;
    if (!target) return "";
    const image = typeof ad.image === "string" && /^\/ads\/[a-z\d_-]+\.(?:png|webp|jpe?g|avif)$/i.test(ad.image) ? ad.image : "";
    const copy = uiLang === "en" && ad.en && typeof ad.en === "object" ? { ...ad, ...ad.en } : ad;
    const label = internal ? L("Eigenwerbung", "House ad") : L("Werbung", "Ad");
    return `<div class="side-ad">
      <span class="board-ad-label">${label}</span>
      <a class="side-ad-card" ${internal ? "data-route" : 'rel="sponsored noopener noreferrer"'} href="${esc(target)}">
        ${image ? `<img class="side-ad-image" src="${esc(image)}" alt="" width="300" height="600" loading="lazy">` :
          internal ? '<img class="side-ad-logo" src="/favicon.svg" alt="" width="38" height="38">' : ""}
        <strong>${esc(String(copy.headline).trim().slice(0, 70))}</strong>
        ${typeof copy.description === "string" && copy.description.trim() ? `<p>${esc(copy.description.trim().slice(0, 140))}</p>` : ""}
        <span class="side-ad-action">${esc(typeof copy.action === "string" && copy.action.trim() ? copy.action.trim().slice(0, 26) : L("Ansehen", "View"))} <span aria-hidden="true">→</span></span>
      </a>
    </div>`;
  }
  function fillRail(slot, html) {
    const placement = slot.dataset.adRail;
    slot.hidden = !html;
    if (!html) {
      delete slot.dataset.adMarkup;
      slot.replaceChildren();
      return;
    }
    if (slot.dataset.adMarkup === html) return;
    slot.dataset.adMarkup = html;
    slot.innerHTML = html;
    if (html.includes("adsbygoogle")) pushAdsense(slot);
    else rememberAd(placement, "view");
  }
  async function renderSideAds() {
    if (!adRails.length) return;
    if (!consentAdsBound) {
      consentAdsBound = true;
      window.addEventListener("goalavo-consent", () => {
        for (const slot of adRails) delete slot.dataset.adMarkup;
        const article = document.querySelector("#article-ad");
        if (article) {
          article.hidden = true;
          article.replaceChildren();
        }
        void renderSideAds();
        if (state.tab === "news" && state.article) {
          const paragraphs = String(state.article.body || "").split(/\n{2,}|\n/).filter(Boolean);
          void placeArticleAd(paragraphs.join(" ").length);
        }
      });
    }
    if (!adsAllowed()) {
      for (const slot of adRails) fillRail(slot, "");
      return;
    }
    const [config, country] = await Promise.all([loadAdConfig(), visitorCountry()]);
    if (!current() || !adsAllowed()) {
      if (current()) for (const slot of adRails) fillRail(slot, "");
      return;
    }
    for (const slot of adRails) {
      const placement = slot.dataset.adRail;
      const other = placement === "left" ? "right" : "left";
      let html = "";
      if (!country) {
        html = sideAdHtml(packageAd(config, placement));
      } else if (country === "DE") {
        html = sideAdHtml(bettingAd(config, placement, "DE") || packageAd(config, placement));
      } else html = sideAdHtml(packageAd(config, placement));
      const below = sideAdHtml(packageAd(config, other));
      if (below && below !== html) html += below;
      fillRail(slot, html);
    }
  }
  async function renderBoardAd() {
    const slot = view.querySelector("#board-ad");
    if (!slot) return;
    slot.hidden = true;
    delete slot.dataset.adSlot;
    slot.replaceChildren();
  }
  function renderBoard() {
    const hostBoard = document.querySelector("#board");
    if (!hostBoard) return;
    const liveCount = document.querySelector("#live-count");
    if (liveCount) {
      const count = state.matches.filter((match) => liveStates.has(match.status)).length;
      const label = count === 1 ? L("1 Spiel läuft gerade.", "1 match is live.") : L(`${count} Spiele laufen gerade.`, `${count} matches are live.`);
      if (liveCount.textContent !== label) liveCount.textContent = label;
    }
    const groups = groupsOf(visibleMatches());
    hostBoard.innerHTML = groups.length ? groups.map((group) => {
      const open = expanded(group);
      return `<section class="league">
        <div class="league-controls">
        <button class="league-head" type="button" data-league="${esc(group.key)}" aria-expanded="${open}">
          ${crest(group.logo, group.name)}
          <span><strong>${esc(group.name)}</strong><small>${leagueFlag(group.info)}${esc(countryLabel(group.country))}</small></span>
          <span class="count">${group.games.length}</span>
          <span class="chev">${open ? "–" : "+"}</span>
        </button>
        ${leagueId(group.key) ? `<a class="league-table-link" data-route href="${esc(routePath("tabelle", { liga: group.key }))}">${group.info?.kind === "cup" ? L("Pokal", "Cup") : L("Tabelle", "Table")}</a>` : ""}
        </div>
        ${open ? group.games.map(match => fixture(match)).join("") : ""}
      </section>`;
    }).join("") : `<p class="empty">${state.tab === "live" ? L("Gerade läuft kein Spiel.", "No match is live.") : L("Für diesen Tag liegen keine Spiele vor.", "No matches on this day.")}</p>`;
  }
  function listShell() {
    const today = dayKey(new Date());
    const days = Array.from({ length: 7 }, (_, index) => shift(state.date, index - 3));
    const selected = dayKey(state.date);
    view.innerHTML = `
      ${state.error ? `<p class="banner" role="alert">${esc(state.error)} <button type="button" class="text" data-retry-matches>${L("Erneut laden", "Reload")}</button></p>` : ""}
      <div class="toolbar">
        ${state.tab === "spiele" ? `<div class="days">
          <button class="icon-button" type="button" data-shift="-1" aria-label="${L("Vorheriger Tag", "Previous day")}">‹</button>
          <div class="strip">${days.map((date) => {
            const key = dayKey(date);
            const weekday = key === today ? L("Heute", "Today") : date.toLocaleDateString(uiLocale, { weekday: "short" }).replace(".", "");
            return `<button type="button" data-day="${key}" ${key === selected ? 'aria-current="page"' : ""}><small>${esc(weekday)}</small><strong>${esc(date.toLocaleDateString(uiLocale, { day: "2-digit", month: "2-digit" }))}</strong></button>`;
          }).join("")}</div>
          <button class="icon-button" type="button" data-shift="1" aria-label="${L("Nächster Tag", "Next day")}">›</button>
        </div>
        <div class="scope">
          <button type="button" data-scope="top" ${state.scope === "top" ? 'aria-current="page"' : ""}>${L("Topspiele", "Top matches")}</button>
          <button type="button" data-scope="all" ${state.scope === "all" ? 'aria-current="page"' : ""}>${L("Alle Ligen", "All leagues")}</button>
        </div>` : '<p class="muted" id="live-count" role="status"></p>'}
      </div>
      <div id="board"></div>
      <aside class="board-ad" id="board-ad" hidden></aside>`;
    renderBoardAd();
    renderBoard();
    const strip = view.querySelector(".days .strip");
    const current = strip?.querySelector("[aria-current='page']");
    if (strip && current) requestAnimationFrame(() => {
      strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
    });
  }

  function matchesCached(tab, date) {
    const days = tab === "live" ? [shift(new Date(), -1), new Date()] : [date];
    return days.every((day) => state.cache.has(dayKey(day)));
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
    const games = await Promise.all(days.map(day => loadDay(day).catch(() => [])));
    return [...new Map(games.flat().map((match) => [match.id, match])).values()];
  }
  async function showMatches() {
    const revision = ++viewRevision;
    state.match = null;
    state.article = null;
    state.error = "";
    const warm = matchesCached(state.tab, state.date);
    if (!warm) view.setAttribute("aria-busy", "true");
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

  async function showHome() {
    const revision = ++viewRevision;
    view.setAttribute("aria-busy", "true");
    if (!state.session?.token) {
      view.innerHTML = `<section class="page-section"><h1>${L("Meine Mannschaften", "My teams")}</h1><p>${L("Melde dich an, um deine Mannschaften und ihre Spiele zu sehen.", "Sign in to see your teams and their matches.")}</p><a class="primary" data-route href="/profil/">${L("Anmelden", "Sign in")}</a></section>`;
      return;
    }
    await loadAccount();
    if (!activeView(revision)) return;
    const favorites = favoriteTeams();
    if (!favorites.length) {
      view.innerHTML = `<section class="page-section"><h1>${L("Meine Mannschaften", "My teams")}</h1><p>${L("Markiere über die Suche einen Verein als Favoriten.", "Mark a club as a favorite from search.")}</p><a class="primary" data-route href="/suche/">${L("Vereine suchen", "Search clubs")}</a></section>`;
      return;
    }
    const matchError = { message: "" };
    const games = await loadDay(new Date()).catch((error) => { matchError.message = error.message; return []; });
    if (!activeView(revision)) return;
    for (const match of games) {
      const home = providerId(match.homeId), away = providerId(match.awayId);
      if (home && match.home) state.clubNames.set(home, match.home);
      if (away && match.away) state.clubNames.set(away, match.away);
    }
    const clubs = favorites.slice(0, state.favoriteLimit);
    await Promise.allSettled(clubs.filter(id => !state.clubNames.has(id)).map(async id => {
      const { data } = await call("/v1/live/sportradar/profiles/club/" + id, {}, null);
      if (data?.name) state.clubNames.set(id, data.name);
    }));
    if (!activeView(revision)) return;
    const ids = new Set(favorites);
    const matches = games.filter(game => ids.has(providerId(game.homeId)) || ids.has(providerId(game.awayId)));
    state.matches = games;
    view.innerHTML = `<section class="page-section"><h1>${L("Meine Mannschaften", "My teams")}</h1>
      <div class="favorite-list">${clubs.map(id => clubLink(id, state.clubNames.get(id) || L("Verein", "Club") + " " + id, "favorite-link")).join("")}</div>
      ${clubs.length < favorites.length ? `<button class="text" type="button" data-more-favorites>${L("Weitere Mannschaften anzeigen", "Show more teams")}</button>` : ""}
      <h2>${L("Spiele heute", "Matches today")}</h2>
      ${matchError.message ? `<p class="banner" role="alert">${esc(matchError.message)}</p>` : matches.length ?
        `<div class="home-fixtures">${matches.sort((a, b) => String(a.kickoff).localeCompare(String(b.kickoff))).map(match => fixture(match)).join("")}</div>` :
        `<p>${L("Heute spielen deine gespeicherten Mannschaften nicht.", "None of your saved teams play today.")}</p>`}
    </section>`;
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
  const rankStyles = [
    [/conference league/i, "conference", "Conference League"],
    [/europa league.*(?:qualif|play.?off)/i, "qualify", "Europa-League-Qualifikation"],
    [/europa league/i, "europa", "Europa League"],
    [/champions league.*(?:qualif|play.?off)/i, "qualify", "Champions-League-Qualifikation"],
    [/champions league/i, "champions", "Champions League"],
    [/relegation.*play.?off|abstiegsrelegation/i, "playout", "Abstiegsrelegation"],
    [/relegation round|relegation group|abstiegsrunde|play.?out/i, "playout", "Abstiegsrunde"],
    [/relegation|abstieg/i, "relegation", "Abstieg"],
    [/promotion.*play.?off|aufstiegsrelegation/i, "qualify", "Aufstiegs-Playoffs"],
    [/promotion|aufstieg/i, "promotion", "Aufstieg"],
    [/championship round|championship group|meistergruppe|meisterrunde|championship play.?off/i, "promotion", "Meisterrunde"],
    [/knockout phase/i, "qualify", "K.-o.-Phase"],
  ];
  function rankMarker(row, rows, competition) {
    const description = String(row.description || "").trim();
    if (/^qualifying$/i.test(description)) {
      if (competition === "api-football-league-78" && row.rank === 6 && /europa league/i.test(rows.find(entry => entry.rank === 5)?.description || "")) {
        return ["conference", "Conference League"];
      }
      if (competition === "api-football-league-61" && row.rank === 4 && /champions league/i.test(rows.find(entry => entry.rank === 3)?.description || "")) {
        return ["qualify", "Champions-League-Qualifikation"];
      }
    }
    return rankStyles.find(([pattern]) => pattern.test(description))?.slice(1);
  }
  function zoneLabel(label) {
    if (uiLang !== "en" || !label) return label;
    const names = {
      "Europa-League-Qualifikation": "Europa League qualifying",
      "Champions-League-Qualifikation": "Champions League qualifying",
      "Abstiegsrelegation": "Relegation play-off",
      "Abstiegsrunde": "Relegation round",
      "Abstieg": "Relegation",
      "Aufstiegs-Playoffs": "Promotion play-offs",
      "Aufstieg": "Promotion",
      "Meisterrunde": "Championship round",
      "K.-o.-Phase": "Knockout stage",
    };
    return names[label] || label;
  }
  function tableHtml(groups, competition = state.match?.competition, clubId) {
    if (!groups.length) return `<p class="empty">${L("Für diese Auswahl ist keine Tabelle verfügbar.", "No table is available for this selection.")}</p>`;
    return groups.map((rows) => {
      const markers = rows.map(row => rankMarker(row, rows, competition));
      const legend = [...new Map(markers.filter(Boolean).map(([style, label]) => [label, style]))];
      return `
      <h2>${esc(rows[0]?.group || L("Tabelle", "Table"))}</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>#</th><th>${L("Verein", "Club")}</th><th>${L("Sp", "P")}</th><th class="hide-sm">${L("S", "W")}</th><th class="hide-sm">${L("U", "D")}</th><th class="hide-sm">${L("N", "L")}</th><th>${L("Diff", "GD")}</th><th>${L("Pkt", "Pts")}</th><th>${L("Form", "Form")}</th></tr></thead>
        <tbody>${rows.map((row, index) => {
          const marker = markers[index];
          return `<tr class="${(clubId && providerId(row.id) === clubId) || sameClub(row.name, state.match?.home) || sameClub(row.name, state.match?.away) ? "me" : ""}">
          <td class="table-rank" ${marker ? `title="${esc(zoneLabel(marker[1]))}" aria-label="${L("Platz", "Place")} ${esc(row.rank)}, ${esc(zoneLabel(marker[1]))}"` : ""}>
            <span class="rank-pill${marker ? " rank-" + marker[0] : ""}">${esc(row.rank)}</span></td>
          <td><span class="team-cell">${crest(row.logo, row.name)}${clubLink(row.id, row.name)}</span></td>
          <td>${esc(row.played ?? "–")}</td>
          <td class="hide-sm">${esc(row.wins ?? "–")}</td>
          <td class="hide-sm">${esc(row.draws ?? "–")}</td>
          <td class="hide-sm">${esc(row.losses ?? "–")}</td>
          <td>${esc(row.difference ?? "–")}</td>
          <td><strong>${esc(row.points ?? "–")}</strong></td>
          <td>${formHtml(row.form)}</td>
        </tr>`;
        }).join("")}</tbody>
      </table></div>
      ${legend.length ? `<ul class="table-legend" aria-label="${L("Platzierungen", "Places")}">${legend.map(([label, style]) => `<li><span class="rank-${style}" aria-hidden="true"></span>${esc(zoneLabel(label))}</li>`).join("")}</ul>` : ""}`;
    }).join("");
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
      const goalKind = /own/i.test(detail) ? "own" : /miss/i.test(detail) ? "miss" : /penalty/i.test(detail) ? "penalty" : "goal";
      const kind = { own: L("Eigentor", "Own goal"), miss: L("Verschossen", "Missed"), penalty: L("Elfmeter", "Penalty"), goal: L("Tor", "Goal") }[goalKind];
      return `<span class="badge goal">${esc(kind)}</span>${esc(player)}${other && goalKind === "goal" ? `<small>${L("Vorlage", "Assist")} ${esc(other)}</small>` : ""}`;
    }
    if (type === "card") {
      const red = /red/i.test(detail);
      return `<span class="badge ${red ? "red" : "yellow"}">${red ? L("Rot", "Red") : L("Gelb", "Yellow")}</span>${esc(player)}`;
    }
    if (type.includes("subst")) {
      return `<span class="badge sub">${L("Wechsel", "Sub")}</span>${esc(player)}${other ? `<small>${L("für", "for")} ${esc(other)}</small>` : ""}`;
    }
    if (type === "var") return `<span class="badge sub">VAR</span>${esc(detail || player)}`;
    return `${esc(detail || event.type || L("Ereignis", "Event"))}${player ? " · " + esc(player) : ""}`;
  }
  function sideOf(event, match) {
    const team = String(event.team || "").toLowerCase();
    if (!team) return "home";
    if (team === String(match.home).toLowerCase() || String(match.home).toLowerCase().includes(team)) return "home";
    if (team === String(match.away).toLowerCase() || String(match.away).toLowerCase().includes(team)) return "away";
    return "home";
  }
  function eventsHtml(events, match) {
    if (!events.length) return `<p class="empty">${L("Noch kein Spielverlauf.", "No events yet.")}</p>`;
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
    const hasFullGrid = ordered.length > 1 && [...rows.values()].flat().length === starters.length;
    const pitch = hasFullGrid ? `<div class="pitch">${ordered.map(row => `<div class="pitch-row">${rows.get(row).sort((a, b) => a.col - b.col).map(player => {
      const name = nameOf(player);
      return playerEntry(player, "pitch-player", `<span class="pitch-avatar">${crest(httpsUrl(player.photo)?.href, name)}
        ${player.number != null ? `<small>${esc(player.number)}</small>` : ""}</span>
        <span class="pitch-name">${esc(name)}${player.captain ? " (C)" : ""}</span>`);
    }).join("")}</div>`).join("")}</div>` : "";
    const list = (title, people) => people?.length ? `<div class="bench"><h3>${title}</h3>${people.map(player => playerEntry(player, "player",
      `${crest(httpsUrl(player.photo)?.href, player.name)}<span>${esc(player.number ?? "")} ${esc(nameOf(player))}${player.captain ? " (C)" : ""}</span>`)).join("")}</div>` : "";
    const coach = nameOf(team.coach);
    return `<div class="pitch-wrap"><h2>${esc(team.team)}${team.formation ? ` <small>${esc(team.formation)}</small>` : ""}</h2>
      ${coach ? `<div class="coach-card">${crest(httpsUrl(team.coachPhoto || team.coach?.photo)?.href, coach)}<span><small>${L("Trainer", "Coach")}</small><strong>${esc(coach)}</strong></span></div>` : ""}
      <div class="lineup-starters">${pitch || list(L("Startelf", "Starting XI"), starters) || `<p class="empty">${L("Keine Startelf verfügbar.", "No starting XI available.")}</p>`}</div>
      <div class="lineup-reserves">${list(L("Bank", "Bench"), team.substitutes)}</div></div>`;
  }
  function playerEntry(player, className, markup) {
    const id = providerId(player.id);
    if (!id) return `<span class="${className}">${markup}</span>`;
    return `<a class="${className}" data-route href="${esc(routePath("spieler", { id: "api-football:" + id }))}">${markup}</a>`;
  }
  function lineupsHtml(lineups) {
    if (!lineups.length) return `<p class="empty">${L("Keine Aufstellung.", "No lineup.")}</p>`;
    return `<div class="pitches">${lineups.map(pitchHtml).join("")}</div>`;
  }
  function statValue(metrics, name) {
    const found = metrics.find((metric) => String(metric.name || "").toLowerCase() === name);
    return found ? found.value : null;
  }
  function statsHtml(sides) {
    const left = sides[0]?.metrics || [];
    const right = sides[1]?.metrics || [];
    if (!left.length && !right.length) return `<p class="empty">${L("Keine Statistik.", "No statistics.")}</p>`;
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
      const label = statLabel(name);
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
  const absenceCache = new Map();
  const absenceReasons = new Map([
    ["ausfall", ""], ["out", ""], ["missing fixture", ""], ["unavailable", ""], ["unknown", ""], ["n/a", ""], ["-", ""], ["–", ""],
    ["injured", "Verletzung"], ["injury", "Verletzung"], ["knee injury", "Knieverletzung"], ["ankle injury", "Sprunggelenksverletzung"],
    ["muscle injury", "Muskelverletzung"], ["hamstring injury", "Verletzung am hinteren Oberschenkel"], ["illness", "Krankheit"],
    ["suspended", "Sperre"], ["suspension", "Sperre"], ["yellow card suspension", "Gelbsperre"], ["red card suspension", "Rotsperre"],
    ["personal reasons", "Persönliche Gründe"], ["international duty", "Nationalmannschaftseinsatz"],
  ]);
  function absencesHtml(entries, match) {
    const groups = new Map([
      [match.home, { logo: match.homeLogo, names: new Map() }],
      [match.away, { logo: match.awayLogo, names: new Map() }],
    ]);
    const statuses = {
      out: "Ausfall", "missing fixture": "Ausfall", injured: "Verletzt", injury: "Verletzt",
      doubtful: "Fraglich", questionable: "Fraglich", suspended: "Gesperrt", suspension: "Gesperrt",
    };
    for (const entry of entries) {
      const name = nameOf(entry?.player) || entry?.name;
      if (typeof name !== "string" || !name.trim()) continue;
      const teamId = providerId(entry.teamId);
      const team = teamId && teamId === providerId(match.homeId) ? match.home :
        teamId && teamId === providerId(match.awayId) ? match.away :
        [...groups.keys()].find(club => sameClub(club, entry.team)) || entry.team || L("Nicht zugeordnet", "Unassigned");
      if (!groups.has(team)) groups.set(team, { names: new Map() });
      const status = String(entry.status || entry.type || "").trim();
      const reason = String(entry.reason || "").trim();
      const knownStatus = statuses[status.toLowerCase()];
      const knownReason = statuses[reason.toLowerCase()];
      const label = (knownStatus !== "Ausfall" && knownStatus) || knownReason || knownStatus || status || "Gemeldet";
      const detail = (absenceReasons.get(reason.toLowerCase()) ?? reason) || absenceReasons.get(status.toLowerCase());
      const players = groups.get(team).names;
      if (!players.has(name) || detail) players.set(name, { label, detail });
    }
    const absenceEn = { Ausfall: "Out", Verletzt: "Injured", Fraglich: "Doubtful", Gesperrt: "Suspended", Gemeldet: "Reported",
      Verletzung: "Injury", Knieverletzung: "Knee injury", Sprunggelenksverletzung: "Ankle injury", Muskelverletzung: "Muscle injury",
      "Verletzung am hinteren Oberschenkel": "Hamstring injury", Krankheit: "Illness", Sperre: "Suspension", Gelbsperre: "Yellow-card ban",
      Rotsperre: "Red-card ban", "Persönliche Gründe": "Personal reasons", Nationalmannschaftseinsatz: "International duty" };
    const showAbsence = value => !value ? value : uiLang === "en" ? absenceEn[value] || value : value;
    if (![...groups.values()].some(group => group.names.size)) return `<p class="muted">${L("Der Anbieter hat für dieses Spiel keine Ausfälle gemeldet.", "The provider has not reported any absences for this match.")}</p>`;
    return `<div class="absence-teams">${[...groups].map(([team, { logo, names }]) => `<section class="absence-team">
      <h3>${crest(logo, team)}${esc(team)}</h3>
      ${names.size ? `<ul>${[...names].map(([name, { label, detail }]) => `<li>
        <span><strong>${esc(name)}</strong><small>${esc(showAbsence(detail) || L("Grund unbekannt", "Reason unknown"))}</small></span><span class="absence-status">${esc(showAbsence(label))}</span>
      </li>`).join("")}</ul>` : `<p class="muted">${L("Keine Meldungen für dieses Team.", "No reports for this team.")}</p>`}
    </section>`).join("")}</div>`;
  }
  async function fillAbsences(match) {
    const slot = view.querySelector("#absence-list");
    const id = providerId(match.id);
    if (!slot || !id) return;
    let request = absenceCache.get(id);
    if (!request || request.expires <= Date.now()) {
      request = { expires: Date.now() + 120_000, promise: call("/v1/live/matches/" + id + "/absences", {}, null) };
      absenceCache.set(id, request);
    }
    slot.innerHTML = `<p class="muted" role="status">${L("Ausfälle werden geladen …", "Loading absences …")}</p>`;
    try {
      const { data } = await request.promise;
      if (!Array.isArray(data)) throw new Error("Unbekanntes Datenformat.");
      if (current() && slot.isConnected) slot.innerHTML = absencesHtml(data, match);
    } catch {
      if (absenceCache.get(id) === request) absenceCache.delete(id);
      if (current() && slot.isConnected) slot.innerHTML = `<p class="banner" role="status">${L("Ausfälle konnten gerade nicht geladen werden.", "Absences could not be loaded.")} <button class="text" type="button" data-retry-absences>${L("Erneut laden", "Reload")}</button></p>`;
    }
  }
  function renderMatch() {
    const match = state.match;
    if (!match) return;
    const data = state.detail?.data || {};
    const live = liveStates.has(match.status);
    const lineup = state.panel === "aufstellung";
    let body = "";
    if (state.panel === "verlauf") body = eventsHtml(data.events || [], match);
    else if (lineup) body = lineupsHtml(data.lineups || []);
    else if (state.panel === "statistik") body = statsHtml(data.statistics || []);
    else body = tableHtml(standingGroups(state.standings?.data));
    const meta = [data.round || match.round, data.venue, data.referee, `${L("Spiel-ID", "Match ID")} ${numericId(match.id)}`].filter(Boolean).join(" · ");
    const competition = leagueId(match.competition);
    const back = state.lastList || routePath("spiele", { datum: String(match.kickoff ?? "").slice(0, 10) });
    view.innerHTML = `
      <a class="back" data-route href="${esc(back)}">${L("Zurück", "Back")}</a>
      <p class="muted">${competition ? `<a data-route href="${routePath("tabelle", { liga: competition })}">${esc(leagueName(match))}</a>` : esc(leagueName(match))}${match.competitionInfo?.country ? " · " + esc(countryLabel(match.competitionInfo.country)) : ""}</p>
      <section class="scoreboard">
        <div class="club">${crest(match.homeLogo, match.home)}${clubLink(match.homeId, match.home)}</div>
        <div class="result"><strong>${scoreLine(match)}</strong><small class="${live ? "status live" : ""}">${live ? '<i class="live-dot"></i>' : ""}${esc(statusLabel(match))}</small></div>
        <div class="club">${crest(match.awayLogo, match.away)}${clubLink(match.awayId, match.away)}</div>
      </section>
      ${meta ? `<p class="meta">${esc(meta)}</p>` : ""}
      <div class="panels">
        ${matchPanels.map(([id, label]) => `<a href="${esc(fixturePath(match, id))}" data-route data-panel="${id}" ${state.panel === id ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
      </div>
      <section class="sheet">${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}${body}</section>
      ${lineup ? `<section class="sheet match-absences" id="ausfaelle" aria-labelledby="absences-heading"><h2 id="absences-heading">${L("Gemeldete Ausfälle", "Reported absences")}</h2><div id="absence-list"></div></section>` : ""}`;
    if (lineup) void fillAbsences(match);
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
  async function openMatch(id, date, panel) {
    const revision = ++viewRevision;
    state.match = null;
    state.detail = null;
    state.standings = null;
    state.panel = matchPanels.some(([name]) => name === panel) ? panel : "verlauf";
    state.error = "";
    const back = state.lastList || routePath("spiele", { datum: date && dayKey(date) });
    view.setAttribute("aria-busy", "true");
    const requested = providerId(id);
    if (!requested) return showRouteMessage(L("Spiel", "Match"), L("Dieser Link enthält keine gültige Spiel-ID.", "This link has no valid match ID."));
    const selected = date || new Date();
    state.date = selected;
    const sameMatch = item => providerId(item.id) === requested;
    let match = state.matches.find(sameMatch);
    try {
      if (!match) match = (await loadDay(selected)).find(sameMatch);
      if (!match && activeView(revision)) {
        const nearby = await Promise.allSettled([loadDay(shift(selected, -1)), loadDay(shift(selected, 1))]);
        match = nearby.flatMap(result => result.status === "fulfilled" ? result.value : []).find(sameMatch);
      }
      if (!activeView(revision)) return;
      if (!match) return showRouteMessage(L("Spiel", "Match") + " " + requested, L("Das Spiel wurde für diesen Tag nicht gefunden.", "The match was not found for this day."), back);
      state.match = match;
      await loadMatch(match, revision);
    } catch (error) {
      if (activeView(revision)) showRouteMessage(L("Spiel", "Match") + " " + requested, error.message, back);
    }
  }

  function ago(iso) {
    const time = new Date(iso).getTime();
    if (!Number.isFinite(time)) return "";
    const minutes = Math.max(0, Math.round((Date.now() - time) / 60000));
    if (minutes < 60) return uiLang === "en" ? `${minutes} min ago` : `vor ${minutes} Min.`;
    const hours = Math.round(minutes / 60);
    if (hours < 36) return uiLang === "en" ? `${hours} h ago` : `vor ${hours} Std.`;
    const days = Math.round(hours / 24);
    return uiLang === "en" ? `${days} d ago` : `vor ${days} Tagen`;
  }
  function newsTag(article) {
    if (article.rumor) return L("Gerücht", "Rumor");
    return article.category === "transfer" ? "Transfer" : L("Fußball", "Football");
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
      const excerpt = String(article.body || "").replace(/\s+/g, " ");
      return `<article class="story">
        <button class="story-open" type="button" data-news="${index}">
          <span class="story-copy">
            <span class="kicker ${article.rumor ? "warn" : ""}">${newsTag(article)}</span>
            <strong>${esc(article.title)}</strong>
            ${excerpt ? `<span class="story-excerpt">${esc(excerpt)}</span>` : ""}
          </span>
          ${settings.images ? newsImage(articleImage(article, sources), "story-image") : ""}
        </button>
        <div class="story-source">
          ${source
            ? `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer"${source.id ? ` aria-label="${L("Originalpost von", "Original post by")} ${esc(source.label)} ${L("auf X öffnen", "on X")}"` : ""}>${source.id ? "X · " : ""}${esc(source.label)}</a>`
            : `<span>${esc(article.publisher || "Goalavo")}</span>`}
          ${time ? `<span>${esc(time)}</span>` : ""}
        </div>
      </article>`;
    }).join("");
    if (!feed && state.news.length && settings.hideRumors) message = L("In dieser Kategorie sind alle Meldungen als Gerücht markiert.", "Every story in this category is marked as a rumor.");
    view.innerHTML = `<section class="news-page" aria-labelledby="news-title">
      <header class="news-header">
        <h1 id="news-title">News</h1>
        <div class="news-categories" role="group" aria-label="News-Kategorien">
          ${newsCategories.map(([id, label]) => `<button type="button" data-news-category="${id}" aria-pressed="${state.newsCategory === id}">${label}</button>`).join("")}
        </div>
      </header>
      ${showClubSelect ? `<label class="news-club">${L("Verein", "Club")}
        <select id="news-club-select">${clubs.map((id) => `<option value="${id}" ${id === state.newsClub ? "selected" : ""}>${esc(state.clubNames.get(id) || L("Verein", "Club") + " " + id)}</option>`).join("")}</select>
      </label>` : ""}
      ${state.error ? `<p class="banner" role="alert">${esc(state.error)} <button type="button" class="text" data-retry-news>${L("Erneut laden", "Reload")}</button></p>` : ""}
      ${message || loading ? `<div class="news-message" role="status"><p>${esc(message || L("Nachrichten werden geladen.", "Loading news."))}</p>
        ${!state.session?.token && ["personal", "club"].includes(state.newsCategory) && !loading ? `<button class="primary" type="button" id="to-account">${L("Anmelden", "Sign in")}</button>` : ""}
      </div>` : ""}
      ${feed ? `<div class="feed">${feed}</div>` : ""}
    </section>`;
    if (focus) view.querySelector(`[data-news-category="${focus}"]`)?.focus();
    else if (activeElement?.id === "news-club-select") view.querySelector("#news-club-select")?.focus();
    void insertNewsAd();
  }
  async function insertNewsAd() {
    return;
  }
  async function placeArticleAd(length) {
    const slot = view.querySelector("#article-ad");
    const audience = (!state.session?.token || confirmedPlan === "free") && !adsQuietRoute();
    if (!slot || !audience || state.tab !== "news" || !state.article || length < 800) return;
    const [config, country] = await Promise.all([loadAdConfig(), visitorCountry()]);
    if (!current() || !slot.isConnected || state.tab !== "news" || !state.article) return;
    if (!country || country === "DE" || consentChoice() !== "all") {
      slot.hidden = true;
      slot.replaceChildren();
      return;
    }
    const client = adsenseClient(config);
    const slotId = client && (adsenseSlot(config, "article") || adsenseSlot(config, "feed"));
    if (!slotId) {
      slot.hidden = true;
      slot.replaceChildren();
      return;
    }
    loadAdsense(client);
    slot.hidden = false;
    slot.innerHTML = adsenseHtml(client, slotId);
    rememberAd("feed", "view");
    pushAdsense(slot);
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
      if (!state.session?.token) return renderNews({ message: L("Melde dich für Nachrichten zu deinen Favoriten an.", "Sign in for news about your favorites.") });
      if (!preferences?.favoriteClubs?.length && !preferences?.favorites?.length) {
        return renderNews({ message: L("Markiere Vereine oder Ligen als Favoriten.", "Mark clubs or leagues as favorites.") });
      }
    }
    if (category === "club" && !clubs.length) return renderNews({ message: state.session?.token ?
      L("Markiere einen Verein als Favoriten.", "Mark a club as a favorite.") : L("Melde dich für Nachrichten zu deinen Lieblingsvereinen an.", "Sign in for news about your favorite clubs.") });
    const club = clubs.includes(state.newsClub) ? state.newsClub : clubs[0];
    if (club) state.newsClub = club;
    const query = new URLSearchParams({ language: newsLanguage() });
    if (club) query.set("team", club);
    if (category === "transfers") query.set("category", "transfer");
    const cacheKey = query.toString();
    const cached = state.newsCache.get(cacheKey);
    const emptyNews = {
      personal: L("Zu deinen Favoriten gibt es gerade keine Nachrichten.", "There is no news for your favorites right now."),
      club: L("Zu diesem Verein gibt es gerade keine Nachrichten.", "There is no news for this club right now."),
      transfers: L("Es gibt gerade keine Transfermeldungen.", "There are no transfer stories right now."),
      top: L("Es gibt gerade keine Nachrichten.", "There is no news right now."),
    }[category];
    if (cached) {
      state.news = cached;
      renderNews({ clubs, message: cached.length ? "" : emptyNews });
    } else view.setAttribute("aria-busy", "true");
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
    const loadNews = async () => {
      try {
        const { data } = await call("/v1/news?" + query, {}, category === "personal" ? state.session.token : null);
        if (!activeView(revision)) return;
        state.news = Array.isArray(data) ? data : [];
        state.newsCache.set(cacheKey, state.news);
        const same = cached && cached.length === state.news.length && cached.every((item, index) => item.id === state.news[index]?.id);
        if (same) return;
        renderNews({ clubs, message: state.news.length ? "" : emptyNews });
      } catch (error) {
        if (!activeView(revision) || cached) return;
        state.error = error.message;
        renderNews({ clubs });
      }
    };
    if (cached) {
      void loadNews();
      return;
    }
    await loadNews();
  }
  function sourceCards(sources) {
    if (!sources.length) return "";
    return `<section class="article-sources" aria-labelledby="sources-title">
      <h2 id="sources-title">${sources.some(source => source.id) ? L("Quellen auf X", "Sources on X") : L("Quellen", "Sources")}</h2>
      ${sources.map((source, index) => `<div class="source-card">
        <div class="source-header">
          <div class="source-label">${source.id ? '<span aria-hidden="true" class="source-mark">X</span>' : ""}
            <strong>${esc(source.label)}</strong>
          </div>
          <a class="source-link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${source.id ? L("Originalpost öffnen", "Open original post") : L("Originalquelle öffnen", "Open original source")}</a>
        </div>
        ${source.id ? `<button class="text x-preview-action" type="button" data-x-preview="${source.id}" aria-controls="x-preview-${index}" aria-expanded="false">${L("X-Beitrag laden", "Load X post")}</button>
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
    button.textContent = open ? L("X-Beitrag laden", "Load X post") : L("X-Beitrag schließen", "Close X post");
    container.hidden = open;
    if (open) {
      container.replaceChildren();
      return;
    }
    const frame = document.createElement("iframe");
    frame.title = L("Originalbeitrag auf X", "Original post on X");
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    frame.src = xHost + "/embed/Tweet.html?" + new URLSearchParams({ id, lang: uiLang, dnt: "true", theme: "light", hideThread: "true" });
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
      <button class="back" type="button" id="news-back">${L("Zurück zu News", "Back to news")}</button>
      <article class="article news-article">
        <header>
          <span class="kicker ${article.rumor ? "warn" : ""}">${newsTag(article)}</span>
          <h1>${esc(article.title)}</h1>
          <p class="muted">${[article.publisher || "Goalavo", ago(article.publishedAt)].filter(Boolean).map(esc).join(" · ")}</p>
        </header>
        <div id="article-photo">${image ? articlePhoto(image, article.imageCredit) : ""}</div>
        <div class="article-body">${paragraphs.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}</div>
        <div id="article-ad" hidden></div>
        ${sourceCards(sources)}
      </article>
    </div>`;
    if (settings.autoX) view.querySelectorAll("[data-x-preview]").forEach(loadXPreview);
    void placeArticleAd(paragraphs.join(" ").length);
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
      ${credit ? `<figcaption>${L("Bild", "Image")}: ${esc(credit)}</figcaption>` : ""}</figure>`;
  }

  function renderChat() {
    const signedIn = Boolean(state.session);
    const remaining = state.overview?.credits?.remaining;
    const warn = Number(settings.creditWarning) > 0 && Number.isFinite(remaining) && remaining <= Number(settings.creditWarning);
    const suggestions = uiLang === "en"
      ? [["Table", "Who is top of the Bundesliga?"], ["Live matches", "What is the score in the live matches?"], ["News", "What is the latest report?"]]
      : [["Tabelle", "Wer führt die Bundesliga an?"], ["Live-Spiele", "Wie steht es in den Live-Spielen?"], ["News", "Was ist die letzte Meldung?"]];
    const paid = state.session?.profile?.plan === "pro" || state.session?.profile?.plan === "elite" || state.session?.profile?.webSearch === true;
    const disabled = state.asking ? "disabled" : "";
    view.innerHTML = `<section class="chat-page" aria-labelledby="chat-title">
      <header class="chat-header">
        <img src="/favicon.svg" alt="" width="56" height="56">
        <div><h1 id="chat-title">Goalavo AI</h1><p>${L("Frag nach Spielen, Spielern und Vereinen.", "Ask about matches, players and clubs.")}</p></div>
      </header>
      <div class="chat-layout">
        <div class="chat-main">
          <div class="thread" id="chat-thread" role="log" aria-label="${L("Gespräch", "Conversation")}">
            ${state.chat.length ? state.chat.map((message) => {
              const isUser = message.role === "user";
              return `<div class="bubble ${isUser ? "user" : ""}">
                <span class="speaker">${isUser ? L("Du", "You") : "Goalavo AI"}</span><p>${esc(message.content)}</p>
              </div>`;
            }).join("") : `<div class="chat-empty"><h2>${L("Was möchtest du wissen?", "What do you want to know?")}</h2>
              <p>${signedIn ? L("Schreib eine Frage oder wähle einen Vorschlag.", "Type a question or pick a suggestion.") : L("Melde dich an, um eine Frage zu stellen.", "Sign in to ask a question.")}</p></div>`}
            ${state.asking ? `<p class="chat-pending" role="status">${L("Goalavo AI sucht nach einer Antwort …", "Goalavo AI is looking for an answer …")}</p>` : ""}
          </div>
          <div class="chat-input">
            ${state.deepOffer ? `<div class="plan-card deep-offer"><h2>${L("Jetzt auf Pro upgraden", "Upgrade to Pro")}</h2><p>${L("Deep holt dir die Antwort. Das gibt es in Pro und Elite.", "Deep finds the answer. It is included in Pro and Elite.")}</p><a class="primary" data-route href="/tarife/">${L("Jetzt auf Pro upgraden", "Upgrade to Pro")}</a></div>` : ""}
            ${state.chatError ? `<p class="banner" role="alert">${esc(state.chatError)}</p>` : ""}
            ${signedIn ? `<form class="composer" id="ask">
              <div class="ai-modes" role="group" aria-label="${L("Assistent", "Assistant")}">
                <button type="button" data-model="match" aria-pressed="${state.chatModel !== "deep"}">Match</button>
                <button type="button" data-model="deep" aria-pressed="${state.chatModel === "deep"}">Deep</button>
              </div>
              <label for="chat-question">${L("Deine Frage", "Your question")}</label>
              <div class="composer-row">
                <textarea id="chat-question" name="question" rows="2" placeholder="${L("Frag Goalavo AI …", "Ask Goalavo AI …")}" required ${disabled}></textarea>
                <button class="primary" type="submit" ${disabled}>${state.asking ? L("Sucht …", "Searching …") : L("Fragen", "Ask")}</button>
              </div>
            </form>` : `<button class="primary" type="button" id="to-account">${L("Anmelden und fragen", "Sign in and ask")}</button>`}
          </div>
        </div>
        <aside class="chat-side" aria-label="${L("Fragen und Credit-Kosten", "Questions and credit cost")}">
          ${signedIn ? `<h2>${L("Fragevorschläge", "Suggestions")}</h2><div class="suggestions">
            ${suggestions.map(([label, question]) => `<button type="button" data-suggest="${esc(question)}" ${disabled}><strong>${label}</strong><span>${esc(question)}</span></button>`).join("")}
          </div>` : ""}
          <div class="chat-costs"><h2>${L("Credit-Kosten", "Credit cost")}</h2>
            ${warn ? `<p class="banner">${L("Noch", "Only")} ${remaining} ${L("Credits.", "credits left.")} <a data-route href="/tarife/">${L("Credits nachkaufen", "Buy credits")}</a></p>` : ""}<dl>
            <div><dt>${L("Spieldaten", "Match data")}</dt><dd>1 Credit</dd></div>
            <div><dt>Deep Search</dt><dd>${L("in Pro und Elite", "in Pro and Elite")}</dd></div>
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

  function showRouteMessage(title, message, back = routePath("spiele")) {
    view.innerHTML = `<section class="page-section"><a class="back" data-route href="${esc(back)}">${L("Zurück", "Back")}</a>
      <h1>${esc(title)}</h1><p role="status">${esc(message)}</p></section>`;
  }

  function competitionCatalog() {
    if (!state.catalog) {
      state.catalog = call("/v1/live/competitions/catalog?catalog=with-cups", {}, null)
        .then(({ data }) => Array.isArray(data) ? data.filter(entry => leagueId(entry.id)) : [])
        .catch(error => { state.catalog = null; throw error; });
    }
    return state.catalog;
  }
  async function competitionStandings(id, year) {
    const { data } = await call(`/v1/live/competitions/${id}/statistics?season=${year}&metric=standings`, {}, null);
    return standingGroups(data);
  }
  const competitionMatchCache = new Map();
  function competitionMatches(id, year) {
    const key = id + ":" + year;
    const cached = competitionMatchCache.get(key);
    if (cached?.expires > Date.now()) return cached.promise;
    const request = { expires: Date.now() + 60_000 };
    request.promise = call(`/v1/live/competitions/${id}/matches?season=${year}`, {}, null)
      .then(({ data }) => Array.isArray(data) ? data.filter(match => providerId(match.id) && dateFromKey(match.kickoff?.slice(0, 10))) : [])
      .catch(error => {
        if (competitionMatchCache.get(key) === request) competitionMatchCache.delete(key);
        throw error;
      });
    competitionMatchCache.set(key, request);
    return request.promise;
  }
  const finishedMatches = new Set(["FT", "AET", "PEN", "AWD", "WO"]);

  function clubGamesHtml(schedules) {
    const matchesById = new Map();
    for (const { competition, matches } of schedules) {
      for (const match of matches) matchesById.set(match.id, { competition, match });
    }
    const matches = [...matchesById.values()];
    if (!matches.length) return `<p class="empty">${L("Für diese Saison sind keine Spiele verfügbar.", "No matches are available for this season.")}</p>`;
    const completed = matches.filter(({ match }) => finishedMatches.has(match.status))
      .sort((a, b) => Date.parse(b.match.kickoff) - Date.parse(a.match.kickoff));
    const next = matches.filter(({ match }) => !finishedMatches.has(match.status))
      .sort((a, b) => Date.parse(a.match.kickoff) - Date.parse(b.match.kickoff));
    return `<div class="season-schedule">${[[L("Anstehende Spiele", "Upcoming matches"), next], [L("Ergebnisse", "Results"), completed]].map(([label, games]) =>
      games.length ? `<section class="sheet matchday-games club-schedule-list"><h2>${label}</h2>${games.map(({ competition, match }) => {
        const round = String(match.round || "").trim() ? phrase(scheduleRound(match, competition.id, new Date(match.kickoff)).title) : "";
        const name = competition.name || leagueName(match);
        const context = schedules.length > 1 || !round ? [name, round].filter(Boolean).join(" · ") : round;
        return fixture(match, true, context);
      }).join("")}</section>` : "").join("")}</div>`;
  }

  const knockoutRounds = [
    [/\b(?:round of 128|64th finals?)\b/i, "Runde der letzten 128"],
    [/\b(?:round of 64|32nd finals?)\b/i, "Runde der letzten 64"],
    [/\b(?:round of 32|16th finals?|sixteenth.finals?)\b/i, "Sechzehntelfinale"],
    [/\b(?:round of 16|8th finals?|eighth.finals?|achtelfinale|octavos|oitavas)\b/i, "Achtelfinale"],
    [/\b(?:quarter[ -]?finals?|viertelfinale|cuartos|quartas)\b/i, "Viertelfinale"],
    [/\b(?:semi[ -]?finals?|semifinais|halbfinale)\b/i, "Halbfinale"],
    [/\b(?:third[ -]place|3rd[ -]place|spiel um platz 3)\b/i, "Spiel um Platz 3"],
    [/(?:^|\s[-–]\s)(?:finals?|finale)(?:$|\s[-–]\s)/i, "Finale"],
  ];
  const dfbPokal = "api-football-league-81";
  const dfbRoundAliases = new Map([["1st round", "Runde der letzten 64"], ["2nd round", "Sechzehntelfinale"]]);
  const dfbRoundLabels = new Map([["Runde der letzten 64", "1. Runde"], ["Sechzehntelfinale", "2. Runde"]]);
  const bracketOrder = new Map(knockoutRounds.map(([, label]) => label)
    .filter(label => label !== "Spiel um Platz 3").map((label, index) => [label, index]));
  const playoffPhaseNames = new Map([
    ["apertura", "Apertura"], ["clausura", "Clausura"],
    ["championship round", "Meisterrunde"], ["championship group", "Meisterrunde"],
    ["relegation round", "Abstiegsrunde"], ["relegation group", "Abstiegsrunde"],
    ["promotion round", "Aufstiegsrunde"], ["promotion play-offs", "Aufstiegsplayoffs"],
    ["conference league group", "Conference-League-Runde"], ["conference league play-offs", "Conference-League-Playoffs"],
  ]);
  const playoffGroup = /\b(?:play[ -]?offs?|play[ -]?outs?|knock[ -]?outs?|relegation|promotion|championship (?:round|group|stage|series)|title group|(?:europa|conference) league group|abstiegsrunde|aufstiegsrunde|meisterrunde|liguilla|torneo reducido|barrages?|[cq]uadrangulares?)\b/i;
  const leaguePhaseNames = new Map([
    ["regular season", "Spielplan"], ["season", "Spielplan"],
    ["league stage", "Ligaphase"], ["league phase", "Ligaphase"],
    ["group stage", "Gruppenphase"], ["group phase", "Gruppenphase"],
    ["1st phase", "1. Phase"], ["2nd phase", "2. Phase"],
  ]);
  const shortMatchDate = new Intl.DateTimeFormat(uiLocale, { day: "2-digit", month: "2-digit" });
  const longMatchDate = new Intl.DateTimeFormat(uiLocale, { weekday: "long", day: "numeric", month: "long" });
  function phrase(value) {
    if (uiLang !== "en" || value == null || value === "") return value;
    const text = String(value);
    const exact = {
      "Runde der letzten 128": "Round of 128",
      "Runde der letzten 64": "Round of 64",
      "Sechzehntelfinale": "Round of 32",
      "Achtelfinale": "Round of 16",
      "Viertelfinale": "Quarter-final",
      "Halbfinale": "Semi-final",
      "Spiel um Platz 3": "Third-place match",
      "Finale": "Final",
      "1. Runde": "1st round",
      "2. Runde": "2nd round",
      "Meisterrunde": "Championship round",
      "Abstiegsrunde": "Relegation round",
      "Aufstiegsrunde": "Promotion round",
      "Aufstiegsplayoffs": "Promotion play-offs",
      "Conference-League-Runde": "Conference League round",
      "Conference-League-Playoffs": "Conference League play-offs",
      "Spielplan": "Fixtures",
      "Ligaphase": "League phase",
      "Gruppenphase": "Group stage",
      "1. Phase": "1st phase",
      "2. Phase": "2nd phase",
      "K.-o.-Phase": "Knockout stage",
      "Qualifikation": "Qualifying",
    };
    if (exact[text]) return exact[text];
    return text
      .replaceAll(" · K.-o.-Phase", " · Knockout stage")
      .replace(/(\d+)\. Spieltag/g, "Matchday $1")
      .replace(/\bSpieltag (\d+)/g, "Matchday $1")
      .replace(/(\d+)\. Qualifikationsrunde/g, "Qualifying round $1")
      .replace(" (Wiederholung)", " (replay)");
  }

  function knockoutRound(source, competition) {
    return (competition === dfbPokal && dfbRoundAliases.get(source.toLowerCase())) ||
      knockoutRounds.find(([pattern]) => pattern.test(source))?.[1];
  }

  function schedulePhase(source, competition) {
    const key = source.toLowerCase();
    if (competition === "api-football-league-128") {
      if (key === "1st phase") return "Apertura";
      if (key === "2nd phase") return "Clausura";
    }
    if (/^group [a-z0-9]+$/i.test(source)) return "Gruppenphase";
    return leaguePhaseNames.get(key) || playoffPhaseNames.get(key) || source || "Spielplan";
  }

  function scheduleRound(match, competition, date, playoffPhase) {
    const source = String(match.round || "").trim();
    const knockout = knockoutRound(source, competition);
    if (knockout) {
      const prefix = source.split(/\s+[-–]\s+/);
      const stage = playoffPhase || (prefix.length > 1 ? schedulePhase(prefix[0], competition) : "");
      const phase = stage ? stage + " · K.-o.-Phase" : "K.-o.-Phase";
      return { phase, key: knockout.toLowerCase(), title: (competition === dfbPokal && dfbRoundLabels.get(knockout)) || knockout };
    }
    const qualifier = /^(\d+)(?:st|nd|rd|th) qualifying round( replays)?$/i.exec(source);
    if (qualifier) {
      return { phase: "Qualifikation", key: source.toLowerCase(), title: `${qualifier[1]}. Qualifikationsrunde${qualifier[2] ? " (Wiederholung)" : ""}` };
    }
    if (/qualif|preliminary|vorrunde/i.test(source)) {
      return { phase: "Qualifikation", key: source.toLowerCase(), title: source };
    }
    const numbered = /^(.*?)\s*[-–—]\s*(\d+)$/.exec(source) ||
      /^(regular season|season|league stage|league phase|group stage|matchday|spieltag|week|jornada)\s+(\d+)$/i.exec(source);
    const bareDay = /^\d+$/.test(source);
    if (numbered || bareDay) {
      const prefix = numbered?.[1].trim() || "";
      const number = Number(numbered?.[2] || source);
      const phase = /^(matchday|spieltag|week|jornada)$/i.test(prefix) ? "Spielplan" : schedulePhase(prefix, competition);
      return { phase, key: String(number), title: `${number}. Spieltag`, number };
    }
    if (source) {
      const phase = playoffGroup.test(source) ? "Playoffs" : "Spielplan";
      return { phase, key: source.toLowerCase(), title: source };
    }
    return { phase: "Spielplan", key: dayKey(date), title: longMatchDate.format(date), chip: shortMatchDate.format(date) };
  }

  function competitionSchedule(matches, competition, playoffs) {
    const phases = new Map();
    const playoffPhases = new Map(playoffs.flatMap(([phase, rounds]) =>
      [...rounds.values()].flatMap(games => games.map(match => [match.id, phase]))));
    const now = Date.now();
    for (const match of [...matches].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))) {
      const date = new Date(match.kickoff);
      if (!Number.isFinite(date.getTime())) continue;
      const { phase, key, title, number, chip } = scheduleRound(match, competition, date, playoffPhases.get(match.id));
      const phaseKey = phase.toLowerCase();
      if (!phases.has(phaseKey)) phases.set(phaseKey, { key: phaseKey, title: phase, rounds: new Map() });
      const section = phases.get(phaseKey);
      if (!section.rounds.has(key)) section.rounds.set(key, { key, title, number, chip, days: new Map(), proximity: Infinity });
      const round = section.rounds.get(key);
      const day = dayKey(date);
      if (!round.days.has(day)) round.days.set(day, []);
      round.days.get(day).push(match);
      const distance = liveStates.has(match.status) ? -1 : Math.abs(date.getTime() - now);
      round.proximity = Math.min(round.proximity, distance);
    }
    return [...phases.values()].map(phase => {
      const rounds = [...phase.rounds.values()];
      if (rounds.every(round => round.number != null)) rounds.sort((a, b) => a.number - b.number);
      const current = rounds.reduce((nearest, round) => round.proximity < nearest.proximity ? round : nearest);
      return { ...phase, rounds, current };
    });
  }

  let scheduleView;
  function renderMatchdaySchedule({ slot, tab, base, phases }, phaseKey, roundKey) {
    const fallback = phases.reduce((nearest, phase) => !nearest || phase.current.proximity < nearest.current.proximity ? phase : nearest, null);
    const phase = phases.find(item => item.key === phaseKey) || fallback;
    const rounds = phase?.rounds || [];
    const round = rounds.find(item => item.key === roundKey) || phase?.current;
    const path = item => routePath(tab, { ...base, phase: phases.length > 1 ? phase.key : "", runde: item?.key });
    const destination = path(round);
    if (location.pathname + location.search !== destination) history.replaceState(null, "", destination);
    if (!round) {
      slot.innerHTML = `<p class="empty">${L("Für diese Saison sind keine Spiele verfügbar.", "No matches are available for this season.")}</p>`;
      return;
    }
    const focus = slot.contains(document.activeElement) ? document.activeElement.id || "round" : "";
    const index = rounds.indexOf(round);
    const step = (other, label, arrow) => other ?
      `<a class="matchday-step" data-route href="${esc(path(other))}" aria-label="${label}">${arrow}</a>` :
      `<button class="matchday-step" type="button" aria-label="${label}" disabled>${arrow}</button>`;
    slot.innerHTML = `${phases.length > 1 ? `<label class="matchday-phase">${L("Phase", "Stage")}
      <select id="schedule-phase">
        ${phases.map(item => `<option value="${esc(item.key)}" ${item === phase ? "selected" : ""}>${esc(phrase(item.title))}</option>`).join("")}
      </select></label>` : ""}
      ${rounds.length > 1 ? `<div class="matchday-picker" role="navigation" aria-label="${L("Spieltage und Runden", "Matchdays and rounds")}">
        ${step(rounds[index - 1], L("Vorherige Runde", "Previous round"), "‹")}
        <div class="matchday-strip">${rounds.map(item => `<a data-route href="${esc(path(item))}" aria-label="${esc(phrase(item.title))}"
          ${item === round ? 'aria-current="page"' : ""}>${esc(item.number ?? item.chip ?? phrase(item.title))}</a>`).join("")}</div>
        ${step(rounds[index + 1], L("Nächste Runde", "Next round"), "›")}
      </div>` : ""}
      <section class="sheet matchday-games" aria-labelledby="selected-matchday">
        <h2 id="selected-matchday" tabindex="-1">${esc(phrase(round.title))}</h2>
        ${[...round.days].map(([day, games]) => `<section class="matchday-date">
          ${round.key === day ? "" : `<h3><time datetime="${day}">${esc(longMatchDate.format(dateFromKey(day)))}</time></h3>`}
          ${games.map(match => fixture(match, "kickoff", tab === "verein" ? "" : undefined)).join("")}
        </section>`).join("")}
      </section>`;
    const strip = slot.querySelector(".matchday-strip");
    const chip = strip?.querySelector('[aria-current="page"]');
    if (chip) strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
    if (focus === "schedule-phase") slot.querySelector("#schedule-phase")?.focus({ preventScroll: true });
    else if (focus) (chip || slot.querySelector("#selected-matchday"))?.focus({ preventScroll: true });
  }

  function playoffRounds(matches, competition) {
    const phases = new Map();
    const seenPhases = new Set();
    let currentPhase;
    for (const match of [...matches].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))) {
      const source = String(match.round || "").trim();
      const parts = source.split(/\s+[-–]\s+/);
      const prefix = parts.length > 1 ? parts[0] : "";
      const key = prefix.toLowerCase();
      const explicitPhase = playoffPhaseNames.get(key) || (competition === "api-football-league-128" &&
        ({ "1st phase": "Apertura", "2nd phase": "Clausura" })[key]);
      if (explicitPhase && !seenPhases.has(explicitPhase)) {
        seenPhases.add(explicitPhase);
        currentPhase = explicitPhase;
      }
      const knockout = knockoutRound(source, competition);
      if (!knockout && !playoffGroup.test(source)) continue;
      const phase = explicitPhase || (prefix && playoffGroup.test(prefix) ? prefix : "") ||
        (competition === "api-football-league-128" ? currentPhase : "") || "";
      const last = parts.at(-1);
      const round = knockout || (parts.length > 1 && /^\d+$/.test(last) ? "Spieltag " + last : source);
      if (!phases.has(phase)) phases.set(phase, new Map());
      const rounds = phases.get(phase);
      if (!rounds.has(round)) rounds.set(round, []);
      rounds.get(round).push(match);
    }
    return [...phases].reverse();
  }

  function bracketPairings(games) {
    const pairings = new Map();
    for (const match of games) {
      const teams = [providerId(match.homeId), providerId(match.awayId)].filter(Boolean);
      const key = teams.length === 2 ? teams.sort().join(":") : match.id;
      if (!pairings.has(key)) pairings.set(key, { teams, games: [], previous: [] });
      pairings.get(key).games.push(match);
    }
    return [...pairings.values()];
  }

  function tournamentBracket(rounds, competition) {
    if (!rounds.length) return "";
    const gameHeight = 68;
    const gap = 14;
    const columns = [...rounds].sort(([a], [b]) => bracketOrder.get(a) - bracketOrder.get(b))
      .map(([label, games]) => ({ label, pairings: bracketPairings(games) }));
    for (const [index, column] of columns.entries()) {
      const next = columns[index + 1];
      for (const pairing of column.pairings) {
        pairing.height = pairing.games.length * gameHeight + 2;
        if (!next || bracketOrder.get(next.label) !== bracketOrder.get(column.label) + 1) continue;
        const candidates = next.pairings.filter(target => pairing.teams.some(team => target.teams.includes(team)));
        if (candidates.length === 1) {
          pairing.next = candidates[0];
          pairing.next.previous.push(pairing);
        }
      }
    }
    function measure(pairing) {
      pairing.previousHeight = pairing.previous.reduce((height, source, index) =>
        height + measure(source) + (index ? gap : 0), 0);
      pairing.branchHeight = Math.max(pairing.height, pairing.previousHeight);
      return pairing.branchHeight;
    }
    function place(pairing, top) {
      pairing.center = top + pairing.branchHeight / 2;
      let offset = top + (pairing.branchHeight - pairing.previousHeight) / 2;
      for (const source of pairing.previous) {
        place(source, offset);
        offset += source.branchHeight + gap;
      }
    }
    let height = 0;
    for (const column of [...columns].reverse()) {
      for (const pairing of column.pairings.filter(item => !item.next)) {
        measure(pairing);
        place(pairing, height);
        height += pairing.branchHeight + gap;
      }
    }
    height -= gap;
    return `<div class="bracket-scroll" role="region" aria-label="Turnierbaum" tabindex="0">
      <div class="bracket-grid" style="--round-count:${columns.length};--bracket-height:${height}px;--bracket-game-height:${gameHeight}px">
        ${columns.map(({ label, pairings }) => `<section class="bracket-round">
          <h3>${esc((competition === dfbPokal && dfbRoundLabels.get(label)) || label)}</h3>
          <div class="bracket-round-matches">
            ${[...pairings].sort((a, b) => a.center - b.center).map(pairing => {
              const next = pairing.next;
              const line = next ? `<span aria-hidden="true" class="bracket-line${next.center < pairing.center ? " goes-up" : ""}"
                style="--line-top:${Math.min(pairing.center, next.center)}px;--line-height:${Math.abs(pairing.center - next.center)}px"></span>` : "";
              return `${line}<div class="bracket-pairing" style="--pairing-top:${pairing.center - pairing.height / 2}px">
                ${pairing.games.map(match => fixture(match, true)).join("")}</div>`;
            }).join("")}
          </div>
        </section>`).join("")}
      </div>
    </div>`;
  }

  function playoffHtml(phases, competition, cup) {
    if (!phases.length) return `<p class="empty">${L("Für diese Saison sind keine K.-o.-Spiele verfügbar.", "No knockout matches are available for this season.")}</p>`;
    return phases.map(([phase, rounds]) => {
      const stages = [...rounds];
      const bracket = stages.filter(([label]) => bracketOrder.has(label));
      const groupGames = stages.filter(([label]) => !bracketOrder.has(label));
      return `<section class="playoff-phase">${phase || !cup ? `<h2>${esc(phrase(phase || "Playoffs"))}</h2>` : ""}
        ${tournamentBracket(bracket, competition)}
        ${groupGames.length ? `<div class="season-schedule">${groupGames.map(([label, games]) => `<section class="sheet season-fixtures">
          <h3>${esc(phrase(label))}</h3>${games.map(match => fixture(match, true)).join("")}</section>`).join("")}</div>` : ""}
      </section>`;
    }).join("");
  }

  async function showLeague(value, selected, requestedPanel, phaseKey, roundKey) {
    const revision = ++viewRevision;
    const id = leagueId(value);
    if (!id) return showRouteMessage(L("Tabelle", "Table"), L("Wähle über die Suche eine Liga aus.", "Choose a league from search."), routePath("suche"));
    if (requestedPanel === "spiele" && scheduleView?.tab === "tabelle" && scheduleView.slot.isConnected &&
        scheduleView.base.liga === id && String(scheduleView.base.saison) === selected) {
      return renderMatchdaySchedule(scheduleView, phaseKey, roundKey);
    }
    view.innerHTML = `<section class="page-section"><h1>${L("Tabelle", "Table")}</h1><p role="status">${L("Die Tabelle wird geladen.", "The table is loading.")}</p></section>`;
    try {
      const [{ data }, catalog] = await Promise.all([
        call("/v1/live/competitions/" + id + "/seasons", {}, null),
        competitionCatalog().catch(() => []),
      ]);
      if (!activeView(revision)) return;
      const seasons = (Array.isArray(data) ? data : []).filter(entry => Number.isInteger(entry.year));
      const season = seasons.find(entry => String(entry.year) === selected) || seasons.find(entry => entry.current) || seasons[0];
      if (!season) return showRouteMessage(L("Tabelle", "Table"), L("Für diesen Wettbewerb sind keine Saisons verfügbar.", "No seasons are available for this competition."), routePath("suche"));
      const entry = catalog.find(competition => competition.id === id);
      const matchesRequest = competitionMatches(id, season.year).then(matches => ({ matches }), error => ({ error }));
      const groups = requestedPanel === "spiele" || requestedPanel === "playoffs" || entry?.kind === "cup"
        ? [] : await competitionStandings(id, season.year);
      if (!activeView(revision)) return;
      const { matches = [], error } = groups.length ? {} : await matchesRequest;
      if (!activeView(revision)) return;
      if (error) throw error;
      const playoffs = playoffRounds(matches, id);
      const cup = entry?.kind === "cup" || matches[0]?.competitionInfo?.kind === "cup";
      const hasGroupStage = matches.some(match => /\b(?:group stage|league (?:stage|phase)|group [a-z0-9]+|gruppenphase)\b/i.test(match.round || ""));
      const cupBracket = cup && !hasGroupStage && playoffs.some(([, rounds]) => [...rounds.keys()].some(round => bracketOrder.has(round)));
      const panel = requestedPanel === "playoffs" || (!requestedPanel && cupBracket) ? "playoffs" : groups.length ? "tabelle" : "spiele";
      const panelLink = (panelId, label) => `<a data-route href="${routePath("tabelle", { liga: id, saison: season.year, ansicht: panelId === "tabelle" ? "" : panelId })}"
        ${panel === panelId ? 'aria-current="page"' : ""}>${label}</a>`;
      const path = routePath("tabelle", { liga: id, saison: season.year, ansicht: panel === "tabelle" ? "" : panel });
      if (panel !== "spiele" && location.pathname + location.search !== path) history.replaceState(null, "", path);
      const bracketLabel = cup ? L("Turnierbaum", "Bracket") : "Playoffs";
      const title = entry?.name || matches[0]?.competitionInfo?.name || groups[0]?.[0]?.group || L("Wettbewerb", "Competition");
      view.innerHTML = `<section class="page-section league-page${panel === "playoffs" ? " playoff-page" : ""}"><header class="entity-header">
        ${entry?.image ? crest(httpsUrl(entry.image)?.href, title) : ""}
        <div><h1>${esc(title)}</h1><p class="muted">${entry?.country ? esc(countryLabel(entry.country)) + " · " : ""}${L("Wettbewerbs-ID", "Competition ID")} ${esc(id.split("-").pop())}</p></div>
        <label>${L("Saison", "Season")} <select id="table-season" data-competition="${id}" data-view="${panel}">
          ${seasons.map(entry => `<option value="${entry.year}" ${entry.year === season.year ? "selected" : ""}>${entry.year}</option>`).join("")}
        </select></label>
      </header>
      ${!cup || playoffs.length || panel === "playoffs" ? `<div class="panels competition-panels" role="navigation" aria-label="${L("Wettbewerbsansichten", "Competition views")}">
        ${!cup ? panelLink("tabelle", L("Tabelle", "Table")) : ""}${panelLink("spiele", L("Spiele", "Matches"))}
        ${playoffs.length || panel === "playoffs" ? panelLink("playoffs", bracketLabel) : ""}</div>` : ""}
      ${panel === "tabelle" ? `<div class="sheet">${tableHtml(groups, id)}</div>` : panel === "playoffs" ? playoffHtml(playoffs, id, cup) : '<div id="competition-matchdays"></div>'}</section>`;
      if (panel === "spiele") {
        scheduleView = {
          slot: view.querySelector("#competition-matchdays"), tab: "tabelle",
          base: { liga: id, saison: season.year, ansicht: "spiele" },
          phases: competitionSchedule(matches, id, playoffs),
        };
        renderMatchdaySchedule(scheduleView, phaseKey, roundKey);
      }
      if (panel === "tabelle") void matchesRequest.then(({ matches }) => {
        if (activeView(revision) && matches && playoffRounds(matches, id).length) {
          view.querySelector(".competition-panels")?.insertAdjacentHTML("beforeend", panelLink("playoffs", "Playoffs"));
        }
      });
    } catch (error) {
      if (activeView(revision)) showRouteMessage(L("Tabelle", "Table"), error.message, routePath("suche"));
    }
  }

  async function showSearch(value) {
    const revision = ++viewRevision;
    const query = value.trim().slice(0, 80);
    if (query.length < 2) {
      view.innerHTML = `<section class="page-section"><h1>${L("Fußballsuche", "Football search")}</h1><p>${L("Gib oben mindestens zwei Zeichen für einen Verein, einen Spieler oder eine Liga ein.", "Type at least two characters above for a club, a player or a league.")}</p></section>`;
      document.querySelector("#global-search input")?.focus({ preventScroll: true });
      return;
    }
    const title = `<h1>${L("Fußballsuche", "Football search")}</h1><p class="muted">${L("Ergebnisse für", "Results for")} „${esc(query)}“</p>`;
    view.innerHTML = `<section class="page-section">${title}<p role="status">${L("Suche läuft.", "Searching.")}</p></section>`;
    try {
      const { data } = await call("/v1/live/search?type=all&query=" + encodeURIComponent(query), {}, null);
      if (!activeView(revision)) return;
      const results = Array.isArray(data) ? data : [];
      const groups = [["team", L("Vereine und Nationalteams", "Clubs and national teams"), "verein"], ["player", L("Spieler", "Players"), "spieler"], ["league", L("Wettbewerbe", "Competitions"), "tabelle"]];
      const content = groups.map(([kind, label, tab]) => {
        const rows = results.filter(entry => entry.kind === kind).flatMap(entry => {
          const id = kind === "league" ? leagueId(entry.competition) : providerId(entry.id);
          if (!id || !entry.name) return [];
          const fields = kind === "league" ? { liga: id } : { id: (entry.provider || "api-football") + ":" + id };
          return `<a class="result-row" data-route href="${esc(routePath(tab, fields))}">
            ${crest(httpsUrl(entry.image)?.href, entry.name)}<span><strong>${esc(entry.name)}</strong>${entry.country ? `<small>${esc(countryLabel(entry.country))}</small>` : ""}</span>
          </a>`;
        });
        return rows.length ? `<section class="result-group"><h2>${label}</h2>${rows.join("")}</section>` : "";
      }).join("");
      view.innerHTML = `<section class="page-section">${title}${content || `<p>${L("Keine Vereine, Spieler oder Wettbewerbe gefunden.", "No clubs, players or competitions found.")}</p>`}</section>`;
    } catch (error) {
      if (activeView(revision)) view.innerHTML = `<section class="page-section">${title}<p role="alert" class="banner">${esc(error.message)}</p></section>`;
    }
  }

  const clubPanels = [["uebersicht", L("Übersicht", "Overview")], ["spiele", L("Spiele", "Matches")], ["kader", L("Kader", "Squad")], ["tabelle", L("Tabelle", "Table")]];
  const clubPositions = [["goalkeeper", L("Tor", "Goalkeeper")], ["defender", L("Abwehr", "Defence")], ["midfielder", L("Mittelfeld", "Midfield")], ["attacker", L("Angriff", "Attack")]];

  async function clubCompetitions(club, id) {
    const previousId = leagueId(club.currentSeason?.competition);
    const year = Number(club.currentSeason?.year) || new Date().getFullYear();
    const catalog = await competitionCatalog();
    const recent = catalog.find(entry => entry.id === previousId);
    const candidates = catalog.filter(entry => entry.country === club.country && (entry.tier === 1 || entry.tier === 2));
    const checked = new Set();
    async function lookup(entries) {
      const unique = entries.filter(entry => !checked.has(entry.id) && entry.kind !== "cup");
      for (const entry of unique) checked.add(entry.id);
      const results = await Promise.allSettled(unique.map(async entry => {
        const groups = await competitionStandings(entry.id, year);
        return { ...entry, year, groups };
      }));
      return results.flatMap(result => result.status === "fulfilled" && result.value.groups.some(rows =>
        rows.some(row => providerId(row.id) === id)) ? [result.value] : []);
    }
    const direct = recent ? await lookup([recent]) : [];
    const domestic = direct.some(entry => entry.country === club.country && entry.tier) ? [] :
      await lookup(candidates.sort((a, b) => a.tier - b.tier).slice(0, 6));
    const tables = [...domestic, ...direct];
    const competitions = [...tables];
    if (previousId && !competitions.some(entry => entry.id === previousId)) {
      competitions.push({ id: previousId, name: recent?.name, kind: recent?.kind, image: recent?.image, country: recent?.country, year, groups: [] });
    }
    const nationalCups = catalog.filter(entry => entry.kind === "cup" && entry.country === club.country &&
      featured.some(([country, name]) => country === entry.country && name === entry.name) &&
      !competitions.some(known => known.id === entry.id));
    const cupSchedules = await Promise.allSettled(nationalCups.map(async entry => {
      const matches = (await competitionMatches(entry.id, year)).filter(match => [match.homeId, match.awayId].some(key => providerId(key) === id));
      return { ...entry, matches, year, groups: [] };
    }));
    competitions.push(...cupSchedules.flatMap(result => result.status === "fulfilled" && result.value.matches.length ? [result.value] : []));
    return { competitions, tables };
  }
  const clubCompetitionCache = new Map();
  function loadClubCompetitions(club, id) {
    if (!clubCompetitionCache.has(id)) clubCompetitionCache.set(id, clubCompetitions(club, id).catch(error => {
      clubCompetitionCache.delete(id);
      throw error;
    }));
    return clubCompetitionCache.get(id);
  }
  function clubRoster(players) {
    const groups = new Map(clubPositions.map(([, label]) => [label, []]));
    groups.set(L("Weitere Spieler", "Other players"), []);
    for (const player of players) {
      const position = String(player.position || "").toLowerCase();
      const label = clubPositions.find(([key]) => key === position)?.[1] || (position === "forward" ? L("Angriff", "Attack") : L("Weitere Spieler", "Other players"));
      groups.get(label).push(player);
    }
    return `<div class="club-roster">${[...groups].filter(([, team]) => team.length).map(([label, team]) =>
      `<section class="result-group"><h2>${label}</h2>${team.map(player => playerEntry(player, "result-row", `
        ${crest(httpsUrl(player.image)?.href, player.name)}<span><strong>${esc(player.name)}</strong></span>
        ${player.number != null ? `<small class="squad-number">${esc(player.number)}</small>` : ""}`)).join("")}</section>`).join("")}</div>`;
  }
  function clubKey(name) {
    return String(name || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/^(?:as|ac|fc|cf|sc|ssc|afc|rc|rcd|cd|ud|ss|ca|se)\s+/, "")
      .replace(/[^a-z0-9]+/g, "");
  }
  function tidyCareer(history) {
    const rows = (Array.isArray(history) ? history : []).filter(team => team?.name);
    const logos = new Map();
    for (const team of rows) {
      if (!httpsUrl(team.image)?.href) continue;
      if (team.id) logos.set("id:" + team.id, team.image);
      const key = clubKey(team.name);
      if (key && !logos.has(key)) logos.set(key, team.image);
    }
    const kept = rows.filter(team => {
      if (team.start || team.id) return true;
      const end = String(team.end || "").slice(0, 10);
      return !end || !rows.some(other => other !== team && other.start && clubKey(other.name) === clubKey(team.name) && String(other.end || "").slice(0, 10) === end);
    });
    const time = value => Date.parse(value) || 0;
    const sorted = kept.map(team => ({
      ...team,
      image: httpsUrl(team.image)?.href ? team.image : logos.get("id:" + team.id) || logos.get(clubKey(team.name)) || "",
    })).sort((a, b) => time(a.start) - time(b.start) || time(a.end) - time(b.end));
    const merged = [];
    for (const team of sorted) {
      const previous = merged.at(-1);
      const sameClub = previous && previous.id && previous.id === team.id;
      if (sameClub && (!previous.end || !team.start || time(previous.end) >= time(team.start) - 172800000)) {
        if (!previous.start || (team.start && time(team.start) < time(previous.start))) previous.start = team.start;
        if (team.end && (!previous.end || time(team.end) > time(previous.end))) previous.end = team.end;
        if (!httpsUrl(previous.image)?.href && httpsUrl(team.image)?.href) previous.image = team.image;
        if (String(team.name).length > String(previous.name).length) previous.name = team.name;
        continue;
      }
      if (previous && previous.start && !previous.end && team.start && time(team.start) > time(previous.start)) previous.end = team.start;
      merged.push({ ...team });
    }
    return merged.reverse();
  }
  function playerProfile(player) {
    const position = clubPositions.find(([key]) => key === String(player.position).toLowerCase())?.[1] || player.position;
    const teams = Array.isArray(player.clubs) ? player.clubs : [];
    const nationalTeams = Array.isArray(player.nationalTeams) ? player.nationalTeams : [];
    const career = tidyCareer(player.history);
    const stats = player.statistics || {};
    const totals = [["matches_played", L("Spiele", "Matches")], ["goals_scored", L("Tore", "Goals")], ["assists", L("Vorlagen", "Assists")],
      ["shots_total", L("Schüsse", "Shots")], ["shots_on_target", L("Schüsse aufs Tor", "Shots on target")], ["yellow_cards", L("Gelbe Karten", "Yellow cards")], ["red_cards", L("Rote Karten", "Red cards")]];
    const seasonValues = totals.filter(([key]) => Number.isFinite(stats[key]));
    const divisor = settings.statisticMode === "per-90" ? stats.minutes_played / 90 :
      settings.statisticMode === "per-game" ? stats.matches_played : 1;
    const showRates = Number.isFinite(divisor) && divisor > 0;
    const mode = settingChoices.statisticMode.find(([key]) => key === settings.statisticMode)?.[1];
    const statsRow = seasonValues.filter(([key]) => key !== "matches_played" || settings.statisticMode === "total")
      .map(([key, name]) => `<div><dt>${name}</dt><dd>${(stats[key] / divisor).toLocaleString(uiLocale, { maximumFractionDigits: Number(settings.statisticPrecision) })}</dd></div>`).join("");
    const clubList = (label, clubs) => clubs.length ? `<section class="result-group"><h2>${label}</h2>${clubs.map(club => {
      const start = club.start?.slice(0, 4) || "";
      const end = club.end?.slice(0, 4) || "";
      const period = start && end && start !== end ? `${start} – ${end}` : start && !club.end ? `${start} –` : !start && end ? `– ${end}` : start || end;
      return `<div class="result-row">${crest(httpsUrl(club.image)?.href, club.name)}<span>${clubLink(club.id, club.name)}${period ? `<small>${esc(period)}</small>` : ""}</span></div>`;
    }).join("")}</section>` : "";
    return `${position ? `<p>${esc(position)}</p>` : ""}
      ${clubList(L("Aktueller Verein", "Current club"), teams)}${clubList(L("Nationalmannschaft", "National team"), nationalTeams)}${clubList(L("Karriere", "Career"), career)}
      ${seasonValues.length ? `<section class="sheet"><h2>${L("Saisonwerte", "Season figures")} · ${mode}</h2>
        ${showRates ? `<dl class="season-stats">${statsRow}</dl>` : `<p class="muted">${L("Für diese Berechnung fehlen Einsatzdaten.", "Appearance data is missing for this calculation.")}</p>`}
      </section>` : ""}`;
  }
  let clubScheduleView;
  function renderClubSchedule({ slot, id, schedules }, competition, phaseKey, roundKey) {
    const selected = schedules.find(entry => entry.competition.id === competition);
    if (selected && scheduleView?.tab === "verein" && scheduleView.slot.isConnected && scheduleView.base.liga === competition) {
      return renderMatchdaySchedule(scheduleView, phaseKey, roundKey);
    }
    const focusFilter = slot.querySelector(".club-schedule-tabs")?.contains(document.activeElement);
    const base = { id: "api-football:" + id, ansicht: "spiele" };
    const single = schedules.length === 1 ? schedules[0] : null;
    const roundView = single?.competition.kind === "cup" ? L("Nach Runde", "By round") : L("Nach Spieltag", "By matchday");
    const filterLink = (entry, label) => `<a data-route href="${esc(routePath("verein", { ...base, liga: entry?.competition.id }))}"
      ${entry === selected ? 'aria-current="page"' : ""}>${esc(label)}</a>`;
    slot.innerHTML = schedules.length ? `<div class="club-schedule-toolbar">
      <nav class="club-schedule-tabs" aria-label="${L("Spielplan filtern", "Filter the schedule")}">
        ${filterLink(undefined, L("Alle Spiele", "All matches"))}
        ${schedules.map(entry => filterLink(entry, single ? roundView : entry.competition.name || leagueName(entry.matches[0]))).join("")}
      </nav>
      ${single ? `<span class="club-schedule-league">${esc(single.competition.name || leagueName(single.matches[0]))}</span>` : ""}
    </div><div id="club-matchdays"></div>` : "";
    if (focusFilter) slot.querySelector('.club-schedule-tabs [aria-current="page"]')?.focus({ preventScroll: true });
    if (!selected) {
      const path = routePath("verein", base);
      if (location.pathname + location.search !== path) history.replaceState(null, "", path);
      (slot.querySelector("#club-matchdays") || slot).innerHTML = clubGamesHtml(schedules);
      return;
    }
    scheduleView = {
      slot: slot.querySelector("#club-matchdays"), tab: "verein", base: { ...base, liga: selected.competition.id },
      phases: competitionSchedule(selected.matches, competition, selected.playoffs),
    };
    renderMatchdaySchedule(scheduleView, phaseKey, roundKey);
  }
  async function fillClubPanel(club, id, panel, selected, revision, phaseKey, roundKey) {
    const slot = view.querySelector("#club-panel");
    try {
      const { competitions, tables } = await loadClubCompetitions(club, id);
      if (!activeView(revision)) return;
      if (panel === "tabelle") {
        const league = tables.find(entry => entry.id === selected) || tables[0];
        slot.innerHTML = league ? `
          ${tables.length > 1 ? `<div class="panels">${tables.map(entry => `<a data-route href="${routePath("verein", { id: "api-football:" + id, ansicht: panel, liga: entry.id })}" ${entry === league ? 'aria-current="page"' : ""}>${esc(entry.name)}</a>`).join("")}</div>` : ""}
          <section class="sheet"><h2>${esc(league.name)} · ${league.year}</h2>${tableHtml(league.groups, league.id, id)}</section>`
          : `<p class="empty">${L("Keine Tabelle für diesen Verein verfügbar.", "No table is available for this club.")}</p>`;
        return;
      }
      const clubSchedules = async () => {
        const lists = await Promise.allSettled(competitions.map(async competition => {
          const season = competition.matches || await competitionMatches(competition.id, competition.year);
          const matches = season.filter(match => [match.homeId, match.awayId].some(key => providerId(key) === id));
          return { competition, matches, playoffs: playoffRounds(season, competition.id) };
        }));
        const available = lists.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
        if (!available.length && lists.length) {
          throw new Error(L("Die Spiele konnten gerade nicht geladen werden.", "The matches could not be loaded."));
        }
        return available.filter(entry => entry.matches.length);
      };
      if (panel === "spiele") {
        const schedules = await clubSchedules();
        if (activeView(revision)) {
          clubScheduleView = { slot, id, schedules };
          renderClubSchedule(clubScheduleView, selected, phaseKey, roundKey);
        }
        return;
      }
      if (!competitions.length) { slot.innerHTML = ""; return; }
      slot.innerHTML = `<section class="result-group"><h2>${L("Wettbewerbe", "Competitions")}</h2>${competitions.map(entry => `
        <a class="result-row" data-route href="${routePath("tabelle", { liga: entry.id, saison: entry.year, ansicht: entry.groups.length ? "" : "spiele" })}">
          ${entry.image ? crest(httpsUrl(entry.image)?.href, entry.name) : ""}
          <span><strong>${esc(entry.name || L("Wettbewerb", "Competition") + " " + entry.id.split("-").pop())}</strong><small>${entry.groups.length ? L("Tabelle", "Table") : L("Spiele", "Matches")} · ${entry.year}</small></span>
        </a>`).join("")}</section><div id="club-coach"></div><div id="club-form"></div>`;
      const lastGames = (await clubSchedules()).flatMap(({ matches }) => matches).filter(match => finishedMatches.has(match.status))
        .sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff)).slice(0, 5);
      if (!activeView(revision) || !lastGames.length) return;
      slot.querySelector("#club-form").innerHTML = `<section class="sheet season-fixtures">
        <h2>${L("Letzte Spiele", "Recent matches")}</h2>${lastGames.map(match => fixture(match, true)).join("")}
        <p><a class="source-link" data-route href="${routePath("verein", { id: "api-football:" + id, ansicht: "spiele" })}">${L("Alle Spiele", "All matches")}</a></p>
      </section>`;
      const recent = lastGames[0];
      const { data } = await call("/v1/live/matches/" + providerId(recent.id) + "/details", {}, null);
      if (!activeView(revision)) return;
      const lineup = data?.lineups?.find(team => providerId(team.teamId) === id);
      const coach = nameOf(lineup?.coach);
      if (coach) slot.querySelector("#club-coach").innerHTML = `<div class="coach-card">${crest(httpsUrl(lineup.coachPhoto)?.href, coach)}
        <span><small>${L("Trainer", "Coach")}</small><strong>${esc(coach)}</strong></span></div>`;
    } catch (error) {
      if (activeView(revision) && !slot.querySelector(".result-group")) slot.innerHTML = `<p class="banner" role="alert">${esc(error.message)}</p>`;
    }
  }

  async function showEntity(tab, value, requestedPanel, selectedLeague, phaseKey, roundKey) {
    const revision = ++viewRevision;
    const id = providerId(value);
    const isClub = tab === "verein";
    const label = isClub ? L("Verein", "Club") : L("Spieler", "Player");
    if (!id) return showRouteMessage(label, L("Dieser Link enthält keine gültige ID.", "This link has no valid ID."), routePath("suche"));
    if (isClub && requestedPanel === "spiele" && clubScheduleView?.id === id && clubScheduleView.slot.isConnected) {
      return renderClubSchedule(clubScheduleView, selectedLeague, phaseKey, roundKey);
    }
    view.innerHTML = `<section class="page-section"><h1>${label}</h1><p role="status">${L("Profil wird geladen.", "Loading profile.")}</p></section>`;
    try {
      const { data } = await call("/v1/live/sportradar/profiles/" + (isClub ? "club/" : "player/") + id, {}, null);
      if (!activeView(revision)) return;
      if (!data?.name) return showRouteMessage(label + " " + id, L("Dieses Profil ist gerade nicht verfügbar.", "This profile is not available right now."), routePath("suche"));
      const panel = clubPanels.some(([key]) => key === requestedPanel) ? requestedPanel : "uebersicht";
      let content = "";
      if (isClub) {
        state.clubNames.set(id, data.name);
        const players = Array.isArray(data.players) ? data.players : [];
        content = `<div class="panels" aria-label="Vereinsprofil">${clubPanels.map(([key, title]) =>
          `<a data-route href="${routePath("verein", { id: "api-football:" + id, ansicht: key === "uebersicht" ? "" : key })}" ${panel === key ? 'aria-current="page"' : ""}>${title}</a>`).join("")}</div>
          ${panel === "uebersicht" && data.stadium ? `<section class="sheet club-stadium"><h2>${L("Stadion", "Stadium")}</h2><strong>${esc(data.stadium)}</strong>
            ${data.capacity ? `<p class="muted">${esc(Number(data.capacity).toLocaleString(uiLocale))} ${L("Plätze", "seats")}</p>` : ""}</section>` : ""}
          ${panel === "kader" ? players.length ? clubRoster(players) : `<p class="empty">${L("Für diesen Verein ist kein Kader verfügbar.", "No squad is available for this club.")}</p>` :
            `<div id="club-panel"><p class="empty" role="status">${L("Vereinsdaten werden geladen.", "Loading club data.")}</p></div>`}`;
      } else {
        content = playerProfile(data);
      }
      const favorited = favoriteTeams().includes(id);
      const meta = [data.country && countryLabel(data.country), isClub ? "" : label + " ID " + id].filter(Boolean);
      view.innerHTML = `<section class="page-section">
        <header class="entity-header">${crest(httpsUrl(data.image)?.href, data.name)}
          <div><h1>${esc(data.name)}</h1>${meta.length ? `<p class="muted">${meta.map(esc).join(" · ")}</p>` : ""}</div>
          ${isClub && state.session?.token ? `<button class="favorite-button" type="button" data-favorite-team="${id}" aria-pressed="${favorited}">${favorited ? L("★ Favorit entfernen", "★ Remove favorite") : L("☆ Als Favorit speichern", "☆ Save as favorite")}</button>` : ""}
        </header>
        <p id="favorite-status" role="status"></p>${content}
      </section>`;
      if (isClub && panel !== "kader") void fillClubPanel(data, id, panel, selectedLeague, revision, phaseKey, roundKey);
    } catch (error) {
      if (activeView(revision)) showRouteMessage(label + " " + id, error.message, routePath("suche"));
    }
  }

  async function switchFavorite(button) {
    const session = state.session;
    const id = providerId(button.dataset.favoriteTeam);
    if (!session?.token || !id || state.favoriteRequest) return;
    const revision = viewRevision;
    const saved = (session.profile?.preferences?.favoriteClubs || []).find(key => providerId(key) === id);
    const selected = !saved;
    const request = {};
    state.favoriteRequest = request;
    button.disabled = true;
    try {
      const profile = await call("/v1/account/preferences", {
        method: "PATCH",
        body: JSON.stringify({ field: "favoriteClubs", id: saved || "api-football:" + id, selected }),
      }, session.token);
      if (!current() || state.session !== session) return;
      if (profile?.id) {
        session.profile = profile;
        state.accountRequest = null;
        try { localStorage.setItem("goalavo-session", JSON.stringify(session)); } catch {}
      }
      if (activeView(revision)) {
        button.setAttribute("aria-pressed", String(selected));
        button.textContent = selected ? L("★ Favorit entfernen", "★ Remove favorite") : L("☆ Als Favorit speichern", "☆ Save as favorite");
        const status = document.querySelector("#favorite-status");
        if (status) status.textContent = selected ? L("Die Mannschaft erscheint jetzt unter Home.", "The team now appears on Home.") : L("Die Mannschaft wurde aus Home entfernt.", "The team was removed from Home.");
      } else if (state.tab === "home") void showHome();
    } catch (error) {
      const status = activeView(revision) && document.querySelector("#favorite-status");
      if (status) status.textContent = error.message;
    } finally {
      if (state.favoriteRequest === request) state.favoriteRequest = null;
      if (activeView(revision)) button.disabled = false;
    }
  }

  async function showPlans() {
    const revision = ++viewRevision;
    view.innerHTML = '<section class="page-section"><h1>' + L("Tarife und Credits", "Plans and credits") + '</h1><p role="status">' + L("Tarife werden geladen.", "Loading plans.") + '</p></section>';
    if (state.session) await loadAccount();
    if (!activeView(revision)) return;
    const query = new URLSearchParams(location.search);
    const purchase = query.get("kauf");
    const canceled = query.get("vorgang");
    renderPlans(purchase === "abgebrochen" ? L("Der Kauf wurde abgebrochen.", "The purchase was cancelled.") : "");
    if (state.session && checkoutId.test(purchase || "")) {
      void confirmCheckout(purchase, revision);
    } else if (state.session && purchase === "abgebrochen" && checkoutId.test(canceled || "")) {
      void cancelCheckout(canceled, revision);
    }
  }
  function renderPlans(notice = "") {
    const remaining = state.overview?.credits?.remaining;
    const web = state.overview?.billing?.web;
    const products = new Map(web?.available && Array.isArray(web.products) ? web.products.map(product => [product.id, product.cents]) : []);
    const canSubscribe = state.session?.profile?.plan === "free";
    const buyButton = (id, cents, label, style = "primary", allowed = true) => {
      const enabled = allowed && products.get(id) === cents;
      return `<button class="${style}" type="button" ${enabled ? `data-web-purchase="${id}"` : 'disabled aria-describedby="shop-availability"'}>${label}</button>`;
    };
    const plans = [
      ["Free", 0, 0, 12, L("Mit Werbung", "With ads")],
      ["Pro", 699, 6999, 75, L("Werbefrei · Deep Search", "Ad-free · Deep Search")],
      ["Elite", 1199, 11999, 150, L("Werbefrei · Deep Search", "Ad-free · Deep Search")],
    ];
    const packs = [[15, 249], [40, 499], [100, 1099]];
    const price = cents => (cents / 100).toLocaleString(uiLang === "en" ? "en-GB" : "de-DE", {
      style: "currency", currency: "EUR", minimumFractionDigits: cents ? 2 : 0,
    });
    const moneyLocale = uiLang === "en" ? "en-GB" : "de-DE";
    view.innerHTML = `<section class="page-section"><h1>${L("Tarife und Credits", "Plans and credits")}</h1>
      ${Number.isFinite(remaining) ? `<p class="balance"><strong>${remaining.toLocaleString(moneyLocale)} ${L("Credits verfügbar", "credits available")}</strong></p>` : ""}
      ${!state.session ? `<p id="shop-availability" class="shop-availability"><a data-route href="/profil/?weiter=tarife">${L("Anmelden", "Sign in")}</a>, ${L("um die Kaufoptionen für dein Konto zu sehen.", "to see the purchase options for your account.")}</p>` :
        !products.size ? `<p id="shop-availability" class="shop-availability">${L("Webkäufe sind noch nicht freigeschaltet. Die Kaufbuttons werden mit der Freigabe des Stripe-Checkouts aktiv.", "Web purchases are not switched on yet. The buy buttons turn on when Stripe checkout is approved.")}</p>` :
        !canSubscribe ? `<p id="shop-availability" class="shop-availability">${L("Du hast bereits ein Abo. Änderungen nimmst du beim jeweiligen Anbieter vor.", "You already have a subscription. Change it with the provider.")}</p>` :
        `<p id="shop-availability" class="shop-availability">${L("Käufe werden deinem Goalavo-Konto gutgeschrieben und sind auch in der App verfügbar.", "Purchases are added to your Goalavo account and are also available in the app.")}</p>`}
      ${web?.mode === "test" ? `<p class="banner">${L("Stripe-Testmodus. Verwende eine Testkarte.", "Stripe test mode. Use a test card.")}</p>` : ""}
      <p class="payment-status" id="payment-status" role="status">${esc(notice)}</p>
      <div class="plans-grid">${plans.map(([name, monthly, yearly, credits, ads]) => {
        const active = name.toLowerCase() === state.session?.profile?.plan;
        const key = name.toLowerCase();
        return `<article class="plan-card${active ? " active-plan" : ""}"><h2>${name}</h2>
          ${active ? `<p class="plan-current">${L("Dein Tarif", "Your plan")}</p>` : ""}
          <p class="plan-price">${price(monthly)} <small>${L("pro Monat", "per month")}</small></p>${yearly ? `<p>${price(yearly)} ${L("im Jahr", "per year")}</p>` : ""}
          <p>${credits} ${L("Credits im Monat", "credits a month")} · ${ads}</p>
          ${monthly ? `<div class="plan-actions">${buyButton(key + "-monthly", monthly, L("Monatsabo wählen", "Choose monthly"), "primary", canSubscribe)}
            ${buyButton(key + "-annual", yearly, L("Jahresabo wählen", "Choose yearly"), "favorite-button", canSubscribe)}</div>` : ""}</article>`;
      }).join("")}</div>
      <h2>${L("Credits nachkaufen", "Buy credits")}</h2>
      <div class="plans-grid">${packs.map(([credits, cents]) => `<article class="plan-card credit-pack"><h3>${credits} Credits</h3>
        <p class="plan-price">${price(cents)}</p>${buyButton("credits_" + credits, cents, L(credits + " Credits kaufen", "Buy " + credits + " credits"))}</article>`).join("")}</div>
      ${web?.canManage ? `<p><button class="favorite-button" type="button" data-web-portal>${L("Web-Abo und Rechnungen verwalten", "Manage web subscription and invoices")}</button></p>` : ""}
    </section>`;
  }
  async function beginCheckout(button) {
    const revision = viewRevision;
    const productId = button.dataset.webPurchase;
    const controls = [...view.querySelectorAll("[data-web-purchase], [data-web-portal]")];
    if (!state.session?.token || button.disabled) return;
    const status = view.querySelector("#payment-status");
    for (const control of controls) control.disabled = true;
    status.textContent = L("Stripe wird geöffnet.", "Opening Stripe.");
    try {
      if (productId && !checkoutRequests.has(productId)) checkoutRequests.set(productId, crypto.randomUUID());
      const { url } = await call(productId ? "/v1/account/web-checkout" : "/v1/account/web-billing-portal", {
        method: "POST",
        body: JSON.stringify(productId ? { productId, requestId: checkoutRequests.get(productId) } : {}),
      });
      if (!activeView(revision)) return;
      const target = httpsUrl(url);
      if (target?.host !== (productId ? "checkout.stripe.com" : "billing.stripe.com")) {
        throw new Error(L("Stripe ist gerade nicht verfügbar.", "Stripe is not available right now."));
      }
      location.assign(target.href);
    } catch (error) {
      if (!activeView(revision)) return;
      if (productId && /abgeschlossen oder abgelaufen/.test(error.message)) checkoutRequests.delete(productId);
      status.textContent = error.message;
      for (const control of controls) control.disabled = false;
    }
  }
  async function confirmCheckout(id, revision, attempts = 0) {
    if (!activeView(revision)) return;
    const status = view.querySelector("#payment-status");
    if (!status) return;
    status.textContent = L("Zahlungsbestätigung wird geprüft.", "Checking the payment.");
    try {
      const purchase = await call("/v1/account/web-checkout/" + id);
      if (!activeView(revision)) return;
      if (purchase.status === "confirmed") {
        await loadAccount();
        if (activeView(revision)) renderPlans(L("Zahlung bestätigt. Dein Goalavo-Konto wurde aktualisiert.", "Payment confirmed. Your Goalavo account was updated."));
      } else if (purchase.status === "expired") {
        status.textContent = L("Der Checkout ist abgelaufen.", "The checkout has expired.");
      } else if (attempts < 5) {
        setTimeout(() => void confirmCheckout(id, revision, attempts + 1), 2000);
      } else {
        status.textContent = L("Die Bestätigung steht noch aus. Lade diese Seite später erneut.", "Confirmation is still pending. Reload this page later.");
      }
    } catch (error) {
      if (activeView(revision)) status.textContent = error.message;
    }
  }
  async function cancelCheckout(id, revision) {
    try {
      const { status } = await call("/v1/account/web-checkout/" + id + "/cancel", { method: "POST" });
      if (!activeView(revision)) return;
      if (status === "pending" || status === "confirmed") void confirmCheckout(id, revision);
    } catch (error) {
      if (activeView(revision)) {
        const status = view.querySelector("#payment-status");
        if (status) status.textContent = error.message;
      }
    }
  }

  function visitSource() {
    const ref = document.referrer;
    if (!ref) return "direct";
    try {
      const host = new URL(ref).hostname;
      if (/(^|\.)google\./.test(host)) return "google";
      if (host === "play.google.com") return "play";
      if (host === "goalavo.com" || host === "www.goalavo.com") return "direct";
      return "other";
    } catch { return "direct"; }
  }
  function rememberView(tab) {
    const pages = new Set(["home", "spiele", "live", "news", "ai", "tarife", "profil", "suche", "spiel", "tabelle", "verein", "spieler", "admin", "einstellungen"]);
    if (!pages.has(tab)) return;
    const url = (API || "https://goalavo-api.onrender.com") + "/v1/account/site-view";
    const send = (country) => fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: tab, country, source: visitSource() }),
      keepalive: true,
    }).catch(() => {});
    Promise.race([
      visitorCountry(),
      new Promise((resolve) => setTimeout(() => resolve(""), 800)),
    ]).then((country) => send(typeof country === "string" ? country : ""));
  }
  const countedAds = new Set();
  function rememberAd(placement, kind) {
    if (!["left", "right", "board", "feed"].includes(placement) || !["view", "click"].includes(kind)) return;
    const key = kind + ":" + placement + ":" + location.pathname;
    if (kind === "view" && countedAds.has(key)) return;
    if (kind === "view") countedAds.add(key);
    const url = (API || "https://goalavo-api.onrender.com") + "/v1/account/site-view";
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ad: placement, kind }),
      keepalive: true,
    }).catch(() => {});
  }
  function adminMoney(cents) {
    const amount = Number(cents);
    if (!Number.isFinite(amount)) return "–";
    return (amount / 100).toLocaleString(uiLang === "en" ? "en-GB" : "de-DE", { style: "currency", currency: "EUR" });
  }
  function adminCards(items) {
    return `<div class="admin-grid">${items.map(([label, value]) => `<div><small>${label}</small><strong>${esc(value)}</strong></div>`).join("")}</div>`;
  }
  function adminTable(headers, rows, empty) {
    if (!rows.length) return `<p class="muted">${empty}</p>`;
    return `<div class="admin-scroll"><table class="admin-table"><thead><tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function adminWhen(value) {
    if (!value) return "–";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "–";
    return date.toLocaleString(uiLang === "en" ? "en-GB" : "de-DE", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function adminPeople(people) {
    if (!people.length) return `<p class="muted">${L("Keine Konten.", "No accounts.")}</p>`;
    const headers = [L("Name", "Name"), L("E-Mail", "Email"), L("Tarif", "Plan"), L("Credits dazu", "Add credits"), L("Zuletzt", "Last seen"), ""];
    return `<div class="admin-scroll"><table class="admin-table"><thead><tr><th><input type="checkbox" id="admin-pick-all" aria-label="${L("Alle markieren", "Select all")}"></th>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${people.map((person) => {
      const own = person.email === ADMIN_EMAIL || !person.id;
      const search = `${person.displayName || ""} ${person.email}`.toLowerCase();
      const plan = own
        ? esc(person.plan || "free")
        : `<select class="admin-select" data-admin-plan data-id="${esc(person.id)}" data-current="${esc(person.plan || "free")}">${["free", "pro", "elite"].map((name) => `<option value="${name}"${name === (person.plan || "free") ? " selected" : ""}>${name}</option>`).join("")}</select>`;
      const grant = own
        ? esc(person.bonusCredits || 0)
        : `<span class="admin-mini"><b>${esc(person.bonusCredits || 0)}</b><input type="number" min="1" max="500" value="10" data-admin-amount="${esc(person.id)}" aria-label="Credits"><button type="button" data-admin-grant="${esc(person.id)}">${L("Geben", "Add")}</button></span>`;
      const block = own ? "" : `<button type="button" data-admin-block="${esc(person.id)}" data-blocked="${person.blocked ? "1" : "0"}">${person.blocked ? L("Freigeben", "Unblock") : L("Sperren", "Block")}</button>`;
      return `<tr data-admin-row data-search="${esc(search)}"><td>${own ? "" : `<input type="checkbox" data-account-pick="${esc(person.id)}" aria-label="${esc(person.email)}">`}</td><td>${esc(person.displayName || "–")}${person.blocked ? ` <span class="admin-flag">${L("gesperrt", "blocked")}</span>` : ""}</td><td>${esc(person.email)}</td><td>${plan}</td><td>${grant}</td><td>${esc(adminWhen(person.lastSeen))}</td><td class="admin-actions">${block}</td></tr>`;
    }).join("")}</tbody></table></div>`;
  }
  async function showAdmin() {
    const revision = ++viewRevision;
    state.match = null;
    state.article = null;
    drawChrome();
    void renderSideAds();
    view.innerHTML = `<article class="article"><h1>Admin</h1><p class="muted">${L("Daten werden geladen.", "Loading.")}</p></article>`;
    const deskResult = await call("/v1/account/admin", {}, state.session?.token)
      .then((result) => ({ ok: true, result }))
      .catch((error) => ({ ok: false, error }));
    if (!activeView(revision) || !isAdmin()) return;
    const profile = state.session?.profile || {};
    const desk = deskResult.ok ? deskResult.result : null;
    const accounts = desk?.accounts || {};
    const people = (Array.isArray(desk?.people) ? desk.people : []).slice().sort((a, b) => Number(Boolean(b.blocked)) - Number(Boolean(a.blocked)));
    const purchases = Array.isArray(desk?.purchases?.recent) ? desk.purchases.recent : [];
    const products = Array.isArray(desk?.purchases?.products) ? desk.purchases.products : [];
    const ads = Array.isArray(desk?.ads) ? desk.ads : [];
    const adName = { left: L("Links", "Left"), right: L("Rechts", "Right"), board: L("Oben", "Top"), feed: L("In den News", "Inside news") };
    const pulse = desk?.pulse || {};
    const ai = desk?.ai || {};
    const libraryToday = ai.libraryToday ?? pulse.aiLibrary;
    const webToday = ai.webToday ?? pulse.aiWeb;
    const payout = desk?.purchases?.payoutCents;
    const listed = desk?.purchases?.listedCents ?? 0;
    const moneyOut = Number.isFinite(Number(payout)) ? Number(payout) : Math.round(Number(listed) * 0.85);
    const newsAt = pulse.newsAt || pulse.newsFileAt;
    const newsState = pulse.newsError ? L("Fehler", "Error") : newsAt ? L("gelaufen", "ran") : L("seit dem Start nicht", "not since this start");
    view.innerHTML = `<section class="admin-desk">
      <header class="admin-head">
        <div>
          <h1>Admin</h1>
          <p class="muted">${esc(profile.email || ADMIN_EMAIL)}${desk?.generatedAt ? " · " + esc(adminWhen(desk.generatedAt)) : ""}</p>
        </div>
        <button class="primary" type="button" id="admin-refresh">${L("Aktualisieren", "Refresh")}</button>
      </header>
      ${deskResult.ok ? "" : `<p class="banner">${esc(deskResult.error?.message || L("Die Übersicht ist nicht erreichbar.", "The overview is unavailable."))}</p>`}
      <section class="admin-section">
        <h2>${L("Läuft es?", "Is it running?")}</h2>
        ${desk ? adminCards([
          ["API", L("erreichbar", "up")],
          ["Play", pulse.playConnected ? L("verbunden", "connected") : pulse.playConnected == null ? "–" : L("nicht verbunden", "not connected")],
          ["News", newsState],
          ["API-Football", pulse.apiFootballRequests == null ? "–" : String(pulse.apiFootballRequests)],
          [L("Besucher heute", "Visitors today"), String(desk.traffic?.today ?? 0)],
          [L("Besucher, 7 Tage", "Visitors, 7 days"), String(desk.traffic?.week ?? 0)],
        ]) + `<p class="admin-note">${esc(pulse.newsError || (newsAt ? adminWhen(newsAt) + (pulse.newsStatus ? " · " + pulse.newsStatus : "") : L("News und API-Football zählen seit dem letzten Serverstart.", "News and API-Football count since the last server start.")))}</p>` : ""}
      </section>
      <section class="admin-section">
        <h2>${L("Geld", "Money")}</h2>
        <p class="admin-note">${L("Listenpreis ist der Preis in der App. Nach Google sind etwa 85 Prozent. Die genaue Auszahlung steht in der Play Console. Website-Käufe sind hier noch nicht angebunden.", "The list price is the price in the app. After Google, about 85 percent remains. The exact payout is in the Play Console. Website purchases are not connected here yet.")}</p>
        ${desk ? adminCards([
          [L("Aktive Käufe", "Active purchases"), String(desk.purchases?.active ?? 0)],
          [L("Widerrufen", "Revoked"), String(desk.purchases?.revoked ?? 0)],
          [L("Listenpreis", "List price"), adminMoney(listed)],
          [L("Nach Google, etwa", "After Google, about"), adminMoney(moneyOut)],
        ]) + adminTable(
          [L("Produkt", "Product"), L("Stück", "Count"), L("Listenpreis", "List price")],
          products.map((item) => [esc(item.name || item.productId), esc(item.active), item.cents == null ? "–" : esc(adminMoney(item.cents * item.active))]),
          L("Noch kein Kauf.", "No purchase yet."),
        ) + adminTable(
          [L("Wann", "When"), L("Konto", "Account"), L("Gekauft", "Bought"), L("Preis", "Price"), L("Stand", "Status")],
          purchases.map((item) => [
            esc(adminWhen(item.createdAt)),
            esc(item.email),
            esc(item.name || item.productId),
            item.cents == null ? "–" : esc(adminMoney(item.cents)),
            item.revokedAt ? L("widerrufen", "revoked") : L("aktiv", "active"),
          ]),
          L("Noch kein einzelner Kauf.", "No single purchase yet."),
        ) : ""}
      </section>
      <section class="admin-section">
        <h2>${L("KI", "AI")}</h2>
        <p class="admin-note">${L("Spieldaten kosten einen Credit. Netz und X kosten drei. Der Euro-Betrag bei xAI steht im xAI-Konto.", "Match data costs one credit. Web and X cost three. The euro amount at xAI is in the xAI account.")}</p>
        ${desk ? adminCards([
          [L("Spieldaten heute", "Match data today"), `${libraryToday ?? "–"} · ${ai.libraryCreditsToday ?? "–"} Cr`],
          [L("Netz und X heute", "Web and X today"), `${webToday ?? "–"} · ${ai.webCreditsToday ?? "–"} Cr`],
          [L("Spieldaten, 30 Tage", "Match data, 30 days"), `${ai.libraryMonth ?? "–"} · ${ai.libraryCreditsMonth ?? "–"} Cr`],
          [L("Netz und X, 30 Tage", "Web and X, 30 days"), `${ai.webMonth ?? "–"} · ${ai.webCreditsMonth ?? "–"} Cr`],
        ]) : ""}
      </section>
      <section class="admin-section">
        <h2>${L("Werbung", "Ads")}</h2>
        <p class="admin-note">${L("Anzeigen und Klicks der letzten 30 Tage. Klicks zählen bei der Eigenwerbung. AdSense-Geld steht bei Google.", "Views and clicks for the last 30 days. Clicks count on house ads. AdSense money stays at Google.")}</p>
        ${adminTable(
          [L("Platz", "Placement"), L("Anzeigen", "Views"), L("Klicks", "Clicks")],
          ads.map((item) => [adName[item.placement] || esc(item.placement), esc(item.views), esc(item.clicks)]),
          L("Noch keine gezählte Anzeige.", "No counted ad yet."),
        )}
      </section>
      <section class="admin-section">
        <h2>${L("Konten", "Accounts")}</h2>
        <p class="admin-note">${L("Suchen, Tarif für 30 Tage setzen, Credits geben, sperren oder löschen. Gesperrt heißt: keine Anmeldung mehr. Dein Konto bleibt ausgenommen.", "Search, set a plan for 30 days, add credits, block or delete. Blocked means they cannot sign in. Your account is left out.")}</p>
        ${desk ? adminCards([
          [L("Gesamt", "Total"), String(accounts.total ?? people.length)],
          ["Free", String(accounts.free ?? 0)],
          ["Pro", String(accounts.pro ?? 0)],
          ["Elite", String(accounts.elite ?? 0)],
          [L("Gesperrt", "Blocked"), String(accounts.accountBlocked ?? people.filter((person) => person.blocked).length)],
        ]) : ""}
        <label class="admin-search">${L("Suchen", "Search")}<input id="admin-search" type="search" placeholder="${L("Name oder E-Mail", "Name or email")}"></label>
        <button class="admin-delete" type="button" id="admin-delete-selected" hidden>${L("Markierte löschen", "Delete selected")}</button>
        ${adminPeople(people)}
      </section>
    </section>`;
  }

  function setOnboarding(value) {
    state.onboarding = value;
    try {
      if (value) sessionStorage.setItem("goalavo-onboarding", JSON.stringify(value));
      else sessionStorage.removeItem("goalavo-onboarding");
    } catch { /* The steps still run in this page view. */ }
  }
  try {
    if (initialSession) state.onboarding = JSON.parse(sessionStorage.getItem("goalavo-onboarding") || "null");
  } catch { state.onboarding = null; }
  const countryIso = {
    albania: "AL", algeria: "DZ", andorra: "AD", angola: "AO", antiguaandbarbuda: "AG", argentina: "AR",
    armenia: "AM", aruba: "AW", australia: "AU", austria: "AT", azerbaijan: "AZ", azerbaijian: "AZ",
    bahrain: "BH", bangladesh: "BD", barbados: "BB", belarus: "BY", belgium: "BE", belize: "BZ",
    benin: "BJ", bermuda: "BM", bhutan: "BT", bolivia: "BO", bosnia: "BA", bosniaandherzegovina: "BA",
    botswana: "BW", brazil: "BR", bulgaria: "BG", burkinafaso: "BF", burundi: "BI", cambodia: "KH",
    cameroon: "CM", canada: "CA", chile: "CL", china: "CN", chinesetaipei: "TW", colombia: "CO",
    congo: "CG", congodr: "CD", costarica: "CR", croatia: "HR", cuba: "CU", curacao: "CW", cyprus: "CY",
    czechrepublic: "CZ", czechia: "CZ", denmark: "DK", dominicanrepublic: "DO", ecuador: "EC", egypt: "EG",
    elsalvador: "SV", estonia: "EE", eswatini: "SZ", ethiopia: "ET", faroeislands: "FO", fiji: "FJ",
    finland: "FI", france: "FR", gabon: "GA", gambia: "GM", georgia: "GE", germany: "DE", ghana: "GH",
    gibraltar: "GI", greece: "GR", grenada: "GD", guatemala: "GT", guinea: "GN", guineabissau: "GW",
    guyana: "GY", haiti: "HT", honduras: "HN", hongkong: "HK", hungary: "HU", iceland: "IS", india: "IN",
    indonesia: "ID", iran: "IR", iraq: "IQ", ireland: "IE", israel: "IL", italy: "IT", ivorycoast: "CI",
    jamaica: "JM", japan: "JP", jordan: "JO", kazakhstan: "KZ", kenya: "KE", kuwait: "KW", kyrgyzstan: "KG",
    laos: "LA", latvia: "LV", lebanon: "LB", lesotho: "LS", liberia: "LR", libya: "LY", liechtenstein: "LI",
    lithuania: "LT", luxembourg: "LU", macao: "MO", macedonia: "MK", northmacedonia: "MK", madagascar: "MG",
    malawi: "MW", malaysia: "MY", maldives: "MV", mali: "ML", malta: "MT", mauritania: "MR", mauritius: "MU",
    mexico: "MX", moldova: "MD", mongolia: "MN", montenegro: "ME", morocco: "MA", mozambique: "MZ",
    myanmar: "MM", namibia: "NA", nepal: "NP", netherlands: "NL", newzealand: "NZ", nicaragua: "NI",
    nigeria: "NG", norway: "NO", oman: "OM", pakistan: "PK", palestine: "PS", panama: "PA", paraguay: "PY",
    peru: "PE", philippines: "PH", poland: "PL", portugal: "PT", qatar: "QA", romania: "RO", russia: "RU",
    rwanda: "RW", saudiarabia: "SA", senegal: "SN", serbia: "RS", singapore: "SG", slovakia: "SK",
    slovenia: "SI", somalia: "SO", southafrica: "ZA", southkorea: "KR", spain: "ES", sudan: "SD",
    suriname: "SR", sweden: "SE", switzerland: "CH", syria: "SY", tajikistan: "TJ", tanzania: "TZ",
    thailand: "TH", togo: "TG", trinidadandtobago: "TT", tunisia: "TN", turkey: "TR", turkmenistan: "TM",
    uganda: "UG", ukraine: "UA", unitedarabemirates: "AE", uruguay: "UY", usa: "US", unitedstates: "US",
    uzbekistan: "UZ", venezuela: "VE", vietnam: "VN", yemen: "YE", zambia: "ZM", zimbabwe: "ZW",
    kosovo: "XK",
  };
  function isoFromCountry(country, code) {
    const raw = String(code || "").toUpperCase();
    if (/^[A-Z]{2}$/.test(raw)) return raw;
    const key = String(country || "").toLowerCase().replace(/[^a-z]/g, "");
    return countryIso[key] || "";
  }
  function countryFlag(code, country) {
    if (country === "England") return "🏴󠁧󠁢󠁥󠁮󠁧󠁿";
    if (country === "Scotland") return "🏴󠁧󠁢󠁳󠁣󠁴󠁿";
    if (country === "Wales") return "🏴󠁧󠁢󠁷󠁬󠁳󠁿";
    if (country === "Northern-Ireland" || country === "Northern Ireland") return "🇬🇧";
    if (country === "International" || country === "World" || country === "Europe") return "🌍";
    const iso = isoFromCountry(country, code);
    if (iso === "XK") return "🇽🇰";
    if (!/^[A-Z]{2}$/.test(iso)) return "🏳️";
    return String.fromCodePoint(...[...iso].map((letter) => 127397 + letter.charCodeAt(0)));
  }
  function countryTitle(country, code) {
    const home = { England: "England", Scotland: "Schottland", Wales: "Wales", "Northern-Ireland": "Nordirland", "Northern Ireland": "Nordirland" };
    if (uiLang === "de" && home[country]) return home[country];
    const iso = isoFromCountry(country, code);
    if (/^[A-Z]{2}$/.test(iso)) {
      try { return new Intl.DisplayNames([uiLang === "en" ? "en" : "de"], { type: "region" }).of(iso) || countryLabel(country); }
      catch { /* The stored country name is still readable. */ }
    }
    return countryLabel(country);
  }
  function rememberProfile(profile) {
    if (!profile?.id || !state.session) return;
    state.session.profile = profile;
    state.accountRequest = null;
    try { localStorage.setItem("goalavo-session", JSON.stringify(state.session)); } catch { /* The next request loads it again. */ }
  }
  async function saveFavoriteId(id) {
    const key = providerId(id);
    if (!key || !state.session?.token) return;
    const profile = await call("/v1/account/preferences", {
      method: "PATCH",
      body: JSON.stringify({ field: "favoriteClubs", id: "api-football:" + key, selected: true }),
    }, state.session.token);
    rememberProfile(profile);
  }
  function onboardRows(rows) {
    return `<div class="onboard-list">${rows.join("")}</div>`;
  }
  function authProviders(emailStep) {
    return `<div class="auth-providers">
      <button type="button" data-auth-google aria-label="${L("Mit Google fortfahren", "Continue with Google")}"><svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.3 35.3 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.7-6.6 7.1l6.3 5.3C37.4 38.4 44 33 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg></button>
      <button type="button" data-auth-go="${emailStep}" aria-label="${L("Mit E-Mail fortfahren", "Continue with email")}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></button>
    </div>`;
  }
  function accountGate() {
    const register = state.authMode === "register" || state.authMode === "email-register";
    const email = state.authMode === "email-login" || state.authMode === "email-register";
    const back = register ? "register" : "login";
    if (!email) {
      return `<article class="article account-gate">
        <h1>${register ? L("Ich bin neu hier", "I'm new here") : L("Willkommen zurück", "Welcome back")}</h1>
        <p>${register
          ? L("Mit Google oder E-Mail ein Konto erstellen.", "Create an account with Google or email.")
          : L("Mit Google oder E-Mail anmelden.", "Sign in with Google or email.")}</p>
        ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
        ${authProviders(register ? "email-register" : "email-login")}
        <p>${register
          ? L("Schon ein Konto?", "Already have an account?") + ` <button type="button" class="text" data-auth-go="login">${L("Anmelden", "Sign in")}</button>`
          : L("Neu hier?", "New here?") + ` <button type="button" class="text" data-auth-go="register">${L("Konto erstellen", "Create an account")}</button>`}</p>
      </article>`;
    }
    return `<article class="article account-gate">
      <button type="button" class="text" data-auth-go="${back}">${L("Zurück", "Back")}</button>
      <h1>${register ? L("Konto erstellen", "Create account") : L("Anmelden", "Sign in")}</h1>
      <p class="muted">${L("Ein Konto gilt in der App und hier. Das Passwort hat mindestens 12 Zeichen.", "One account works in the app and here. The password needs at least 12 characters.")}</p>
      ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
      ${register ? `<form class="auth" id="auth-register">
          <input name="displayName" placeholder="${L("Name", "Name")}" autocomplete="nickname" maxlength="60" required>
          <input name="email" type="email" placeholder="${L("E-Mail", "Email")}" autocomplete="username" required>
          <input name="password" type="password" placeholder="${L("Passwort, mindestens 12 Zeichen", "Password, at least 12 characters")}" autocomplete="new-password" required minlength="12">
          <button class="primary" type="submit">${L("Registrieren", "Create account")}</button>
        </form>` : `<form class="auth" id="auth-login">
          <input name="email" type="email" placeholder="${L("E-Mail", "Email")}" autocomplete="username" required>
          <input name="password" type="password" placeholder="${L("Passwort", "Password")}" autocomplete="current-password" required minlength="12">
          <button class="primary" type="submit">${L("Anmelden", "Sign in")}</button>
        </form>`}
    </article>`;
  }
  async function teamResults(query) {
    const { data } = await call("/v1/live/search?type=team&query=" + encodeURIComponent(query), {}, null);
    const rows = Array.isArray(data) ? data : [];
    const seen = new Set();
    return rows.flatMap((entry) => {
      const id = providerId(entry.id);
      if (!id || !entry.name || seen.has(id)) return [];
      seen.add(id);
      return [{ id, name: entry.name, image: httpsUrl(entry.image)?.href || "", country: entry.country || "" }];
    });
  }
  async function renderOnboarding(revision) {
    const step = state.onboarding?.step || "country";
    const back = step === "competition" ? "country"
      : step === "team" ? "competition"
      : step === "consent" ? "national"
      : step === "national" ? (state.onboarding.country ? "national" : "country")
      : "";
    const clubs = state.onboarding.clubs || [];
    const next = step === "national" ? "consent" : clubs.length && step !== "consent" ? "national" : "";
    const title = step === "national" ? L("Wähle deine Nationalmannschaft", "Choose your national team")
      : step === "competition" ? esc(state.onboarding.countryLabel || state.onboarding.country)
      : step === "team" ? esc(state.onboarding.leagueName || L("Wähle dein Team", "Choose your team"))
      : step === "consent" ? L("Eine letzte Sache", "One last thing")
      : L("Füge dein Lieblingsteam hinzu", "Add your favorite team");
    const hint = step === "consent" ? L("Bitte prüfe die Einwilligungen.", "Please check the consent.")
      : step === "team" ? L("Wähle ein oder mehrere Teams. Oben rechts geht es weiter.", "Choose one or more teams. Continue is at the top right.")
      : step === "competition" ? L("Wähle den Wettbewerb.", "Choose the competition.")
      : step === "national" ? L("Optional. Du hast schon ein Lieblingsteam.", "Optional. You already have a favorite team.")
      : L("Suche nach dem Namen oder wähle ein Land.", "Search by name or choose a country.");
    view.innerHTML = `<article class="article account-gate">
      <div class="onboard-bar">
        ${back ? `<button type="button" class="text" data-onboard-step="${back}">${L("Zurück", "Back")}</button>` : "<span></span>"}
        ${next ? `<button type="button" class="onboard-next" data-onboard-step="${next}">${L("Weiter", "Continue")}</button>` : "<span></span>"}
      </div>
      <h1>${title}</h1>
      <p class="muted">${hint}</p>
      ${state.error ? `<p class="banner">${esc(state.error)}</p>` : ""}
      <div id="onboard-body"><p role="status">${L("Wird geladen.", "Loading.")}</p></div>
    </article>`;
    const body = view.querySelector("#onboard-body");
    try {
      if (step === "country" || step === "national") {
        const search = `<form class="auth" id="onboard-search"><input name="q" type="search" minlength="2" placeholder="${L("Suche nach Teams", "Search for teams")}" autocomplete="off"></form><div id="onboard-results"></div>`;
        if (step === "national" && state.onboarding.country) {
          const found = await teamResults(state.onboarding.country);
          if (!activeView(revision)) return;
          const label = countryLabel(state.onboarding.country).toLowerCase();
          const teams = found.filter((team) => {
            const name = team.name.toLowerCase();
            return name === label || name.startsWith(label + " ") || name.startsWith(state.onboarding.country.toLowerCase());
          });
          const list = (teams.length ? teams : found).slice(0, 40);
          const picked = new Set(state.onboarding.nations || []);
          body.innerHTML = search + onboardRows(list.map((team) =>
            `<button type="button" data-onboard-save="national" data-team="${esc(team.id)}" aria-pressed="${picked.has(team.id)}">${crest(team.image, team.name)}<span>${esc(team.name)}</span></button>`));
          return;
        }
        const catalog = await competitionCatalog();
        if (!activeView(revision)) return;
        const codes = new Map();
        for (const entry of catalog) {
          if (!entry.country || codes.has(entry.country)) continue;
          codes.set(entry.country, entry.countryCode || "");
        }
        const countries = [...codes.keys()].filter((name) => !["World", "Europe", "International", "Unbekannt"].includes(name));
        countries.sort((a, b) => countryTitle(a, codes.get(a)).localeCompare(countryTitle(b, codes.get(b)), uiLang === "en" ? "en" : "de"));
        body.innerHTML = search + `<h2>${L("Länder", "Countries")}</h2>` + onboardRows(countries.map((name) =>
          `<button type="button" data-onboard-${step === "national" ? "nation" : "country"}="${esc(name)}"><span class="flag-emoji" aria-hidden="true">${countryFlag(codes.get(name), name)}</span><span>${esc(countryTitle(name, codes.get(name)))}</span></button>`));
      } else if (step === "competition") {
        const catalog = await competitionCatalog();
        if (!activeView(revision)) return;
        const leagues = catalog.filter((entry) => entry.country === state.onboarding.country && entry.name);
        body.innerHTML = `<h2>${L("Wettbewerbe", "Competitions")}</h2>` + onboardRows(leagues.map((entry) =>
          `<button type="button" data-onboard-league="${esc(leagueId(entry.id))}" data-league-name="${esc(entry.name)}">${crest(httpsUrl(entry.image)?.href, entry.name)}<span>${esc(entry.name)}</span></button>`));
      } else if (step === "team") {
        const year = new Date().getMonth() < 6 ? new Date().getFullYear() - 1 : new Date().getFullYear();
        let groups = await competitionStandings(state.onboarding.league, year).catch(() => []);
        if (!groups.length) groups = await competitionStandings(state.onboarding.league, year - 1).catch(() => []);
        if (!activeView(revision)) return;
        const teams = [];
        const seen = new Set();
        for (const group of groups) for (const row of group) {
          const id = providerId(row.id);
          if (!id || seen.has(id)) continue;
          seen.add(id);
          teams.push(row);
        }
        const picked = new Set(state.onboarding.clubs || []);
        body.innerHTML = teams.length ? `<h2>${L("Teams", "Teams")}</h2>` + onboardRows(teams.map((row) =>
          `<button type="button" data-onboard-save="club" data-team="${esc(providerId(row.id))}" aria-pressed="${picked.has(providerId(row.id))}">${crest(row.logo, row.name)}<span>${esc(row.name)}</span></button>`))
          : `<p>${L("Für diesen Wettbewerb liegt keine Teamliste vor.", "No team list is available for this competition.")}</p><button type="button" class="text" data-onboard-step="competition">${L("Anderen Wettbewerb wählen", "Choose another competition")}</button>`;
      } else {
        const terms = uiLang === "en" ? "/en/agb/" : "/agb/";
        const privacy = uiLang === "en" ? "/en/datenschutz/" : "/datenschutz/";
        body.innerHTML = `<label class="consent-row"><input type="checkbox" id="consent-terms"> <span>${L("Ich akzeptiere die", "I accept the")} <a href="${terms}">${L("AGB", "terms")}</a> ${L("und habe die", "and I have read the")} <a href="${privacy}">${L("Datenschutzerklärung", "privacy notice")}</a> ${L("gelesen.", ".")}</span></label>
          <label class="consent-row"><input type="checkbox" id="consent-marketing"> <span>${L("Ich stimme zu, dass meine E-Mail-Adresse für Hinweise zu Goalavo genutzt werden darf.", "I agree that my email address may be used for news about Goalavo.")}</span></label>
          <button class="primary" type="button" id="consent-confirm" disabled>${L("Bestätigen", "Confirm")}</button>`;
      }
    } catch (error) {
      if (activeView(revision) && body) body.innerHTML = `<p class="banner" role="alert">${esc(error.message)}</p>`;
    }
  }
  let verifyNote = "";
  let verifyFailed = false;
  async function showAccount() {
    const revision = ++viewRevision;
    state.match = null;
    state.article = null;
    drawChrome();
    if (state.session) {
      view.innerHTML = `<p class="empty" role="status">${L("Konto wird geladen.", "Loading account.")}</p>`;
      await loadAccount();
      if (!activeView(revision)) return;
    }
    if (state.session && state.onboarding) return renderOnboarding(revision);
    const profile = state.session?.profile;
    const credits = state.overview?.credits;
    const needsEmail = profile?.emailVerificationAvailable && !profile?.emailVerified;
    view.innerHTML = profile ? `<article class="article">
        <h1>${L("Mein Profil", "My profile")}</h1>
        <p><strong>${esc(profile.displayName || L("Konto", "Account"))}</strong></p>
        <p>${esc(profile.email || "")}</p>
        ${needsEmail ? `<section class="verify-box">
          <h2>${L("E-Mail bestätigen", "Confirm email")}</h2>
          <p>${L("Acht Ziffern aus der Mail an", "Eight digits from the email to")} ${esc(profile.email || "")}. ${L("Der Code gilt 15 Minuten.", "The code is valid for 15 minutes.")}</p>
          <form id="email-verify" class="verify-form">
            ${verifyNote ? `<p class="${verifyFailed ? "banner" : ""}" role="${verifyFailed ? "alert" : "status"}">${esc(verifyNote)}</p>` : ""}
            <input class="verify-code" name="code" inputmode="numeric" autocomplete="one-time-code" minlength="8" maxlength="8" pattern="[0-9]{8}" placeholder="········" aria-label="${L("Bestätigungscode", "Confirmation code")}" required>
            <button class="primary" type="submit">${L("E-Mail bestätigen", "Confirm email")}</button>
          </form>
        </section>
        <p class="verify-again"><button type="button" class="verify-resend" id="email-verify-send">${L("Code erneut senden", "Send the code again")}</button></p>` : ""}
        <p>${L("Tarif", "Plan")} ${esc(profile.plan || "free")}${credits ? ` · ${esc(credits.remaining)} ${L("von", "of")} ${esc(credits.monthly)} ${L("Credits übrig", "credits left")}` : ""}</p>
        <p><a class="source-link" data-route href="/tarife/">${L("Tarife und Credits", "Plans and credits")}</a></p>
        ${isAdmin() ? `<p><a class="primary" data-route href="/admin/">Admin</a></p>` : ""}
        <button class="primary" type="button" id="logout">${L("Abmelden", "Sign out")}</button>
      </article>` : accountGate();
  }

  function settingSelect(key, label) {
    const selected = currentSetting(key);
    return `<label class="setting-row">${label}<select data-setting="${key}">
      ${settingChoices[key].map(([value, name]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${name}</option>`).join("")}</select></label>`;
  }
  function settingToggle(key, label) {
    return `<label class="setting-row">${label}<input type="checkbox" data-setting="${key}" ${settings[key] ? "checked" : ""}></label>`;
  }
  function showSettings() {
    viewRevision++;
    state.article = null;
    view.innerHTML = `<section class="settings-page" aria-labelledby="settings-title">
      <h1 id="settings-title">${L("Einstellungen", "Settings")}</h1>
      <div class="settings-grid">
        <section>
          <h2>${L("Sprache", "Language")}</h2>
          <label class="setting-row">${L("Sprache der Seite", "Site language")}<select id="ui-language">
            <option value="en" ${uiLang === "en" ? "selected" : ""}>English</option>
            <option value="de" ${uiLang === "de" ? "selected" : ""}>Deutsch</option>
          </select></label>
        </section>
        <section>
          <h2>${L("Erscheinungsbild", "Appearance")}</h2>
          ${settingSelect("theme", L("Farbschema", "Theme"))}
          ${settingSelect("readingSize", L("Schriftgröße für Artikel und KI-Chat", "Text size for articles and AI chat"))}
          ${settingToggle("reduceMotion", L("Weniger Bewegung", "Reduce motion"))}
        </section>
        <section>
          <h2>${L("Spiele & Wettbewerbe", "Matches and competitions")}</h2>
          ${settingSelect("start", L("Startbereich", "Start screen"))}
          ${settingSelect("kickoffClock", L("Zeitformat", "Time format"))}
          ${settingToggle("compactMatches", L("Kompaktansicht", "Compact view"))}
          ${settingToggle("hideScores", L("Spielstände in der Übersicht ausblenden", "Hide scores in the list"))}
          ${settingToggle("hideTeamLogos", L("Vereinslogos in Spiellisten ausblenden", "Hide club logos in match lists"))}
          ${settingToggle("hideLeagueFlags", L("Länderflaggen ausblenden", "Hide country flags"))}
        </section>
        <section>
          <h2>${L("Home & Favoriten", "Home and favorites")}</h2>
          <a class="source-link" data-route href="/home/">${L("Meine Mannschaften", "My teams")}</a>
          <a class="source-link" data-route href="/suche/">${L("Vereine und Wettbewerbe suchen", "Search clubs and competitions")}</a>
        </section>
        <section>
          <h2>${L("Spielerstatistik", "Player statistics")}</h2>
          ${settingSelect("statisticMode", L("Saisonwerte im Spielerprofil", "Season figures on the player profile"))}
          ${settingSelect("statisticPrecision", L("Maximale Nachkommastellen", "Decimal places"))}
        </section>
        <section>
          <h2>News</h2>
          ${settingSelect("newsTab", L("News-Ansicht beim Öffnen", "News view on open"))}
          ${settingSelect("language", L("Artikelsprache", "Article language"))}
          ${settingToggle("images", L("Artikelbilder anzeigen", "Show article images"))}
          ${settingToggle("hideRumors", L("Gekennzeichnete Gerüchte ausblenden", "Hide marked rumors"))}
          ${settingToggle("autoX", L("X-Vorschauen automatisch laden", "Load X previews automatically"))}
          <p>${L("Zum Laden der Vorschau verbindet sich dein Browser mit X.", "Loading a preview connects your browser to X.")}</p>
        </section>
        <section>
          <h2>Goalavo AI</h2>
          ${settingSelect("answerLength", L("Antwortlänge", "Answer length"))}
          ${settingSelect("creditWarning", L("Warnung bei niedrigem Credit-Guthaben", "Warn when credits are low"))}
          <a class="source-link" data-route href="/tarife/">${L("Tarif und Credits", "Plan and credits")}</a>
        </section>
        <section>
          <h2>${L("Konto & Datenschutz", "Account and privacy")}</h2>
          <a class="source-link" data-route href="/profil/">${L("Mein Profil", "My profile")}</a>
          <a class="source-link" href="${uiLang === "en" ? "/en/konto-loeschen/" : "/konto-loeschen/"}">${L("Konto löschen", "Delete account")}</a>
        </section>
      </div>
      <p class="settings-status" id="settings-status" role="status">${state.session ? L("Farbschema und Artikelsprache werden mit deinem Konto synchronisiert. Die übrigen Einstellungen gelten für diesen Browser.", "Theme and article language sync with your account. The other settings stay in this browser.") : L("Die Einstellungen gelten für diesen Browser.", "These settings stay in this browser.")}</p>
    </section>`;
    view.querySelector("#settings-title")?.setAttribute("tabindex", "-1");
    view.querySelector("#settings-title")?.focus({ preventScroll: true });
  }
  async function saveSetting(control) {
    const key = control.dataset.setting;
    const choice = settingChoices[key];
    const value = choice ? control.value : control.checked;
    if (!Object.hasOwn(settingDefaults, key) || (choice && !choice.some(([option]) => option === value))) return;
    const status = document.querySelector("#settings-status");
    const session = state.session;
    const accountField = key === "language" ? ["news-language", "newsLanguage"] : key === "theme" ? ["appearance", "theme"] : null;
    if (accountField && session?.token) {
      control.disabled = true;
      try {
        const [endpoint, field] = accountField;
        const profile = await call("/v1/account/" + endpoint, { method: "PATCH", body: JSON.stringify({ [field]: value }) }, session.token);
        if (!current() || state.session !== session) return;
        if (!profile?.id) throw new Error(L("Die Kontoeinstellung konnte nicht gespeichert werden.", "The account setting could not be saved."));
        session.profile = { ...session.profile, [field]: profile[field] };
        state.accountRequest = null;
        try { localStorage.setItem("goalavo-session", JSON.stringify(session)); } catch {}
        applyAppearance();
        if (status) status.textContent = L("Kontoeinstellung gespeichert.", "Account setting saved.");
        return;
      } catch (error) {
        control.value = currentSetting(key);
        if (status) status.textContent = error.message;
        return;
      } finally {
        control.disabled = false;
      }
    }
    settings[key] = value;
    applyAppearance();
    try {
      localStorage.setItem(settingsKey, JSON.stringify(settings));
      if (status) status.textContent = L("Einstellungen gespeichert.", "Settings saved.");
    } catch {
      if (status) status.textContent = accountField && session?.token ? L("Kontoeinstellung gespeichert.", "Account setting saved.") : L("Die Änderung gilt bis zum Neuladen.", "The change lasts until you reload.");
    }
  }

  async function openArticle(id) {
    const existing = state.news.find(article => article.id === id);
    if (existing) {
      state.article = existing;
      return renderArticle();
    }
    const revision = ++viewRevision;
    view.innerHTML = `<section class="page-section"><h1>News</h1><p role="status">${L("Artikel wird geladen.", "The article is loading.")}</p></section>`;
    try {
      const { data } = await call("/v1/news?language=" + newsLanguage(), {}, null);
      if (!activeView(revision)) return;
      state.article = (Array.isArray(data) ? data : []).find(article => article.id === id);
      if (state.article) return renderArticle();
      showRouteMessage("News", L("Diese Meldung ist im aktuellen Feed nicht verfügbar.", "This story is not in the current feed."), routePath("news"));
    } catch (error) {
      if (activeView(revision)) showRouteMessage("News", error.message, routePath("news"));
    }
  }

  async function showRoute() {
    const requested = location.pathname.split("/").filter(Boolean)[0];
    if (!requested) return navigate(settings.start, {}, true);
    const tab = routes.has(requested) ? requested : "spiele";
    const query = new URLSearchParams(location.search);
    const searchForm = document.querySelector("#global-search input");
    if (searchForm && tab === "suche") searchForm.value = query.get("q") || "";
    state.tab = tab;
    view.dataset.route = tab;
    document.title = {
      home: L("Meine Mannschaften", "My teams"),
      spiele: L("Fußball heute", "Football today"),
      live: L("Live-Spiele", "Live matches"),
      news: L("Fußball-News", "Football news"),
      ai: "Goalavo AI",
      suche: L("Suche", "Search"),
      tarife: L("Tarife", "Plans"),
      profil: L("Profil", "Profile"),
      admin: "Admin",
      einstellungen: L("Einstellungen", "Settings"),
      spiel: L("Spiel", "Match"),
      tabelle: L("Tabelle", "Table"),
      verein: L("Verein", "Club"),
      spieler: L("Spieler", "Player"),
    }[tab] + " · Goalavo";
    state.error = "";
    state.match = null;
    state.article = null;
    drawChrome();
    for (const slot of adRails) fillRail(slot, "");
    rememberView(tab);
    const wait = tab !== "ai" && tab !== "einstellungen" && !((tab === "spiele" || tab === "live") && matchesCached(tab, dateFromKey(query.get("datum")) || new Date()));
    if (wait) view.setAttribute("aria-busy", "true");
    try {
    if (tab === "home") return await showHome();
    if (tab === "spiele" || tab === "live") {
      state.date = dateFromKey(query.get("datum")) || new Date();
      return await showMatches();
    }
    if (tab === "spiel") return await openMatch(query.get("id"), dateFromKey(query.get("datum")), query.get("ansicht"));
    if (tab === "tabelle") return await showLeague(query.get("liga"), query.get("saison"), query.get("ansicht"), query.get("phase"), query.get("runde"));
    if (tab === "verein" || tab === "spieler") return await showEntity(tab, query.get("id"), query.get("ansicht"), query.get("liga"), query.get("phase"), query.get("runde"));
    if (tab === "suche") return await showSearch(query.get("q") || "");
    if (tab === "news") {
      const category = query.get("kategorie");
      state.newsCategory = newsCategories.some(([id]) => id === category) ? category :
        settings.newsTab !== "auto" ? settings.newsTab : state.session ? "personal" : "top";
      if (query.get("verein")) state.newsClub = query.get("verein");
      const article = query.get("artikel");
      return await (article ? openArticle(article) : showNews());
    }
    if (tab === "admin") {
      if (state.session) await loadAccount();
      if (!isAdmin()) return navigate("spiele", {}, true);
      return await showAdmin();
    }
    if (tab === "einstellungen") return showSettings();
    if (tab === "tarife") return await showPlans();
    if (tab === "ai") {
      const revision = ++viewRevision;
      renderChat();
      if (state.session && !state.overview) {
        await loadAccount();
        if (activeView(revision) && !document.querySelector("#chat-question")?.value) renderChat();
      }
      return;
    }
    return await showAccount();
    } finally {
      view.removeAttribute("aria-busy");
      void renderSideAds();
    }
  }

  window.addEventListener("popstate", showRoute, { signal });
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
      notice.textContent = L("Die Vorschau ist nicht verfügbar. Du kannst den Originalpost über den Link öffnen.", "The preview is not available. You can open the original post from the link.");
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
    span.setAttribute("aria-hidden", "true");
    span.textContent = img.dataset.letter;
    img.replaceWith(span);
  }, { capture: true, signal });
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest(".goalavo")) return;
    const adLink = target.closest(".side-ad a, #board-ad a, .feed-ad a");
    if (adLink) {
      const rail = adLink.closest("[data-ad-rail]");
      rememberAd(rail?.dataset.adRail || (adLink.closest("#board-ad") ? "board" : "feed"), "click");
    }
    if (target.closest("#header-language")) {
      const menu = document.querySelector("#header-language-menu");
      const open = menu?.hasAttribute("hidden");
      menu?.toggleAttribute("hidden", !open);
      target.closest("#header-language").setAttribute("aria-expanded", open ? "true" : "false");
      return;
    }
    if (!target.closest("#header-language-menu")) {
      document.querySelector("#header-language-menu")?.setAttribute("hidden", "");
      document.querySelector("#header-language")?.setAttribute("aria-expanded", "false");
    }
    const langButton = target.closest("[data-ui-lang]");
    if (langButton) {
      setSiteLanguage(langButton.getAttribute("data-ui-lang") === "de" ? "de" : "en");
      return;
    }
    const authGo = target.closest("[data-auth-go]");
    if (authGo && view.contains(authGo)) {
      state.authMode = authGo.getAttribute("data-auth-go") || "login";
      state.error = "";
      return showAccount();
    }
    if (target.closest("[data-auth-google]")) {
      state.error = L("Mit Google geht die Anmeldung bisher nur in der Android-App. Auf der Website fehlt der Google-Schlüssel. Bitte E-Mail nutzen.", "Google sign-in works in the Android app so far. The website does not have the Google key yet. Use email.");
      return showAccount();
    }
    const onboardStep = target.closest("[data-onboard-step]");
    if (onboardStep && state.onboarding) {
      const next = onboardStep.getAttribute("data-onboard-step");
      const patch = { ...state.onboarding, step: next };
      if (next === "national") patch.country = "";
      setOnboarding(patch);
      state.error = "";
      return showAccount();
    }
    const onboardCountry = target.closest("[data-onboard-country]");
    if (onboardCountry && state.onboarding) {
      const country = onboardCountry.getAttribute("data-onboard-country");
      setOnboarding({ ...state.onboarding, step: "competition", country, countryLabel: countryLabel(country) });
      return showAccount();
    }
    const onboardNation = target.closest("[data-onboard-nation]");
    if (onboardNation && state.onboarding) {
      const country = onboardNation.getAttribute("data-onboard-nation");
      setOnboarding({ ...state.onboarding, step: "national", country, countryLabel: countryLabel(country) });
      return showAccount();
    }
    const onboardLeague = target.closest("[data-onboard-league]");
    if (onboardLeague && state.onboarding) {
      setOnboarding({
        ...state.onboarding,
        step: "team",
        league: onboardLeague.getAttribute("data-onboard-league"),
        leagueName: onboardLeague.getAttribute("data-league-name") || "",
      });
      return showAccount();
    }
    const onboardSave = target.closest("[data-onboard-save]");
    if (onboardSave && state.onboarding && !state.favoriteRequest) {
      const id = onboardSave.getAttribute("data-team");
      const kind = onboardSave.getAttribute("data-onboard-save");
      state.favoriteRequest = true;
      onboardSave.disabled = true;
      saveFavoriteId(id).then(() => {
        state.favoriteRequest = null;
        if (kind === "club") {
          const clubs = [...new Set([...(state.onboarding.clubs || []), id])];
          setOnboarding({ ...state.onboarding, clubs });
        } else {
          const nations = [...new Set([...(state.onboarding.nations || []), id])];
          setOnboarding({ ...state.onboarding, nations });
        }
        return showAccount();
      }).catch((error) => {
        state.favoriteRequest = null;
        state.error = error.message;
        return showAccount();
      });
      return;
    }
    if (target.id === "consent-confirm" && state.onboarding) {
      const marketing = Boolean(view.querySelector("#consent-marketing")?.checked);
      const token = state.session?.token;
      const done = () => { setOnboarding(null); state.error = ""; return showAccount(); };
      if (!marketing || !token) return done();
      return call("/v1/account/consents", { method: "PATCH", body: JSON.stringify({ field: "marketing", enabled: true }) }, token)
        .then((profile) => { rememberProfile(profile); return done(); })
        .catch((error) => { state.error = error.message; return showAccount(); });
    }
    if (target.closest("[data-retry-absences]") && state.match) return fillAbsences(state.match);
    const link = target.closest("a[data-route]");
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      event.preventDefault();
      const next = url.pathname + url.search;
      if (link.dataset.panel && state.match) {
        history.pushState(null, "", next);
        state.panel = link.dataset.panel;
        return renderMatch();
      }
      if (url.pathname === "/spiel/" && ["home", "spiele", "live", "verein", "tabelle"].includes(state.tab)) {
        state.lastList = location.pathname + location.search;
      }
      if (next !== location.pathname + location.search) history.pushState(null, "", next);
      return showRoute();
    }
    const favorite = target.closest("[data-favorite-team]");
    if (favorite) return switchFavorite(favorite);
    const checkout = target.closest("[data-web-purchase], [data-web-portal]");
    if (checkout) return beginCheckout(checkout);
    if (target.closest("[data-more-favorites]")) {
      state.favoriteLimit += 18;
      return showHome();
    }
    const preview = target.closest("[data-x-preview]");
    if (preview) return loadXPreview(preview);
    if (target.closest("[data-retry-matches]")) return showMatches();
    const category = target.closest("[data-news-category]");
    if (category) {
      return navigate("news", { kategorie: category.dataset.newsCategory });
    }
    if (target.closest("[data-retry-news]")) return showNews();
    const shiftBy = target.closest("[data-shift]");
    if (shiftBy) {
      state.date = shift(state.date, Number(shiftBy.dataset.shift));
      return navigate("spiele", { datum: dayKey(state.date) });
    }
    const day = target.closest("[data-day]");
    if (day) {
      const [year, month, date] = day.dataset.day.split("-").map(Number);
      state.date = new Date(year, month - 1, date);
      return navigate("spiele", { datum: dayKey(state.date) });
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
      const bag = state.tab === "live" || state.scope === "top" ? state.closed : state.open;
      if (bag.has(key)) bag.delete(key);
      else bag.add(key);
      return renderBoard();
    }
    const story = target.closest("[data-news]");
    if (story) {
      const article = state.news[Number(story.dataset.news)];
      if (article?.id) return navigate("news", { kategorie: state.newsCategory, artikel: article.id });
      state.article = article;
      return renderArticle();
    }
    const suggest = target.closest("[data-suggest]");
    const model = target.closest("[data-model]");
    if (model && document.querySelector("#ask")) {
      const paid = state.session?.profile?.plan === "pro" || state.session?.profile?.plan === "elite" || state.session?.profile?.webSearch === true;
      const draft = document.querySelector("#chat-question")?.value || "";
      if (model.dataset.model === "deep" && !paid) {
        state.chatModel = "match";
        state.deepOffer = true;
      } else {
        state.chatModel = model.dataset.model === "deep" ? "deep" : "match";
        state.deepOffer = false;
      }
      renderChat();
      const input = document.querySelector("#chat-question");
      if (input) input.value = draft;
      return;
    }
    if (suggest) {
      const input = document.querySelector("#chat-question");
      if (input) input.value = suggest.dataset.suggest;
      document.querySelector("#ask")?.requestSubmit();
      document.querySelector("#chat-thread")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (target.id === "news-back") return navigate("news", { kategorie: state.newsCategory, verein: state.newsClub });
    if (target.id === "to-account") return navigate("profil");
    if (target.id === "admin-refresh") return showAdmin();
    const grant = target.closest("[data-admin-grant]");
    if (grant) return adminChange({ id: grant.dataset.adminGrant, credits: adminAmount(grant.dataset.adminGrant) });
    const block = target.closest("[data-admin-block]");
    if (block) {
      const blocking = block.dataset.blocked !== "1";
      const sure = window.confirm(blocking
        ? L("Dieses Konto wird gesperrt und abgemeldet.", "This account will be blocked and signed out.")
        : L("Dieses Konto darf sich wieder anmelden.", "This account can sign in again."));
      if (!sure) return;
      return adminChange({ id: block.dataset.adminBlock, blocked: blocking });
    }
    if (target.id === "admin-pick-all" || target.matches?.("[data-account-pick]")) {
      if (target.id === "admin-pick-all") {
        view.querySelectorAll("[data-account-pick]").forEach((box) => { box.checked = target.checked; });
      }
      syncAdminDelete();
      return;
    }
    if (target.id === "admin-delete-selected") {
      const ids = [...view.querySelectorAll("[data-account-pick]:checked")]
        .map((box) => box.getAttribute("data-account-pick") || "")
        .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
      if (!ids.length) return;
      const sure = window.confirm(L(
        ids.length === 1 ? "Das markierte Konto wird gelöscht." : `${ids.length} markierte Konten werden gelöscht.`,
        ids.length === 1 ? "The selected account will be deleted." : `${ids.length} selected accounts will be deleted.`,
      ));
      if (!sure) return;
      target.disabled = true;
      call("/v1/account/admin/remove", { method: "POST", body: JSON.stringify({ ids }) }, state.session?.token)
        .then(() => showAdmin())
        .catch((error) => {
          target.disabled = false;
          window.alert(error.message);
        });
      return;
    }
    if (target.id === "email-verify-send") {
      const token = state.session?.token;
      if (!token) return;
      target.disabled = true;
      call("/v1/account/email-verification/send", { method: "POST" }, token).then(() => {
        verifyFailed = false;
        verifyNote = L("Ein neuer Code ist unterwegs.", "A new code is on the way.");
        return showAccount();
      }).catch((error) => {
        verifyFailed = true;
        verifyNote = error.message;
        return showAccount();
      });
      return;
    }
    if (target.id === "logout") {
      saveSession(null);
      state.overview = null;
      state.error = "";
      state.chat = [];
      state.chatError = "";
      setOnboarding(null);
      state.authMode = "login";
      return showAccount();
    }
  }, { signal });
  function adminAmount(id) {
    const field = view.querySelector(`[data-admin-amount="${id}"]`);
    const credits = Number(field?.value);
    if (!Number.isInteger(credits) || credits < 1 || credits > 500) {
      window.alert(L("Credits müssen zwischen 1 und 500 liegen.", "Credits must be between 1 and 500."));
      return null;
    }
    return credits;
  }
  function adminChange(body) {
    if (!body?.id || body.credits === null) return;
    call("/v1/account/admin/update", { method: "POST", body: JSON.stringify(body) }, state.session?.token)
      .then(() => showAdmin())
      .catch((error) => window.alert(error.message));
  }
  function syncAdminDelete() {
    const boxes = [...view.querySelectorAll("[data-account-pick]")];
    const count = boxes.filter((box) => box.checked).length;
    const button = document.querySelector("#admin-delete-selected");
    if (button) {
      button.hidden = count === 0;
      button.textContent = count ? L(`${count} löschen`, `Delete ${count}`) : L("Markierte löschen", "Delete selected");
    }
    const all = document.querySelector("#admin-pick-all");
    if (all) all.checked = boxes.length > 0 && count === boxes.length;
  }
  document.addEventListener("change", (event) => {
    const plan = event.target.matches?.("[data-admin-plan]") ? event.target : null;
    if (plan) {
      const next = plan.value;
      const previous = plan.dataset.current;
      if (next === previous) return;
      const sure = window.confirm(L(
        `Tarif wird für 30 Tage auf ${next} gesetzt.`,
        `The plan will be set to ${next} for 30 days.`,
      ));
      if (!sure) {
        plan.value = previous;
        return;
      }
      return adminChange({ id: plan.dataset.id, plan: next });
    }
    if (event.target.matches?.("[data-account-pick], #admin-pick-all")) {
      if (event.target.id === "admin-pick-all") {
        view.querySelectorAll("[data-account-pick]").forEach((box) => { box.checked = event.target.checked; });
      }
      syncAdminDelete();
      return;
    }
    if (event.target.id === "schedule-phase" && scheduleView?.slot.contains(event.target)) {
      return navigate(scheduleView.tab, { ...scheduleView.base, phase: event.target.value });
    }
    if (event.target.id === "table-season") {
      const panel = event.target.dataset.view;
      return navigate("tabelle", { liga: event.target.dataset.competition, saison: event.target.value, ansicht: panel === "tabelle" ? "" : panel });
    }
    const setting = event.target.dataset?.setting;
    if (event.target.id === "consent-terms") {
      const button = view.querySelector("#consent-confirm");
      if (button) button.disabled = !event.target.checked;
      return;
    }
    if (event.target.id === "ui-language") {
      setSiteLanguage(event.target.value === "de" ? "de" : "en");
      return;
    }
    if (setting === "language" && (event.target.value === "en" || event.target.value === "de")) {
      setSiteLanguage(event.target.value);
      return;
    }
    if (setting) return saveSetting(event.target);
    if (event.target.id !== "news-club-select") return;
    state.newsClub = event.target.value;
    return navigate("news", { kategorie: "club", verein: state.newsClub });
  }, { signal });
  document.addEventListener("input", (event) => {
    if (event.target.id !== "admin-search") return;
    const needle = event.target.value.trim().toLowerCase();
    view.querySelectorAll("[data-admin-row]").forEach((row) => {
      row.hidden = Boolean(needle) && !row.dataset.search.includes(needle);
    });
  }, { signal });
  document.addEventListener("keydown", (event) => {
    if (event.target.id !== "chat-question" || event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    event.target.form?.requestSubmit();
  }, { signal });
  document.addEventListener("submit", async (event) => {
    if (event.target.id === "onboard-search") {
      event.preventDefault();
      const query = String(new FormData(event.target).get("q") || "").trim();
      const slot = view.querySelector("#onboard-results");
      if (!slot || query.length < 2 || !state.onboarding) return;
      slot.innerHTML = `<p role="status">${L("Suche läuft.", "Searching.")}</p>`;
      const kind = state.onboarding.step === "national" ? "national" : "club";
      const picked = new Set(kind === "national" ? state.onboarding.nations || [] : state.onboarding.clubs || []);
      teamResults(query).then((teams) => {
        if (!slot.isConnected) return;
        slot.innerHTML = teams.length ? onboardRows(teams.slice(0, 30).map((team) =>
          `<button type="button" data-onboard-save="${kind}" data-team="${esc(team.id)}" aria-pressed="${picked.has(team.id)}">${crest(team.image, team.name)}<span>${esc(team.name)}</span></button>`))
          : `<p>${L("Keine Mannschaft gefunden.", "No team found.")}</p>`;
      }).catch((error) => { if (slot.isConnected) slot.innerHTML = `<p class="banner" role="alert">${esc(error.message)}</p>`; });
      return;
    }
    if (event.target.id === "global-search") {
      event.preventDefault();
      const query = String(new FormData(event.target).get("q") || "").trim();
      return navigate("suche", { q: query });
    }
    if (event.target.id === "ask") {
      event.preventDefault();
      const question = new FormData(event.target).get("question").toString().trim();
      if (!question || state.asking) return;
      const paid = state.session?.profile?.plan === "pro" || state.session?.profile?.plan === "elite" || state.session?.profile?.webSearch === true;
      if (state.chatModel === "deep" && !paid) {
        state.deepOffer = true;
        renderChat();
        const input = document.querySelector("#chat-question");
        if (input) input.value = question;
        return;
      }
      const session = state.session;
      state.chat.push({ role: "user", content: question });
      state.chatError = "";
      state.asking = true;
      renderChat();
      try {
        const result = await call("/v1/ai/chat", {
          method: "POST",
          body: JSON.stringify({ messages: chatPayload(), answerLength: settings.answerLength, mode: state.chatModel === "deep" ? "deep" : "match", language: uiLang }),
        });
        if (state.session === session) state.chat.push({ role: "assistant", content: result.text || result.answer || L("Keine Antwort.", "No answer.") });
      } catch (error) {
        if (state.session === session) state.chatError = error.message;
      } finally {
        state.asking = false;
        if (state.session === session) void loadAccount();
        if (current() && state.tab === "ai") {
          renderChat();
          document.querySelector("#chat-question")?.focus({ preventScroll: true });
        }
      }
    }
    if (event.target.id === "email-verify") {
      event.preventDefault();
      const code = String(new FormData(event.target).get("code") || "").trim();
      const token = state.session?.token;
      if (!token || !/^\d{8}$/.test(code)) {
        verifyFailed = true;
        verifyNote = L("Der Code hat acht Ziffern.", "The code has eight digits.");
        return showAccount();
      }
      call("/v1/account/email-verification/confirm", { method: "POST", body: JSON.stringify({ code }) }, token).then((updated) => {
        rememberProfile(updated);
        verifyFailed = false;
        verifyNote = "";
        return showAccount();
      }).catch((error) => {
        verifyFailed = true;
        verifyNote = error.message;
        return showAccount();
      });
      return;
    }
    if (event.target.id === "auth-login" || event.target.id === "auth-register") {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.target));
      const mode = event.target.id === "auth-register" ? "register" : "login";
      state.authMode = mode === "register" ? "email-register" : "email-login";
      if (mode === "register" && !String(data.displayName || "").trim()) {
        state.error = L("Zum Registrieren fehlt noch der Name.", "A name is still missing to register.");
        return showAccount();
      }
      const payload = mode === "login"
        ? { email: data.email, password: data.password }
        : { email: data.email, password: data.password, displayName: String(data.displayName).trim(), device: installId() };
      const revision = viewRevision;
      try {
        const result = await call("/v1/account/" + mode, { method: "POST", body: JSON.stringify(payload) });
        if (!current()) return;
        saveSession({ token: result.token, profile: result.profile });
        if (activeView(revision)) {
          state.error = "";
          if (mode === "register") setOnboarding({ step: "country" });
          else setOnboarding(null);
          if (new URLSearchParams(location.search).get("weiter") === "tarife") return navigate("tarife");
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
    if (!["live", "spiele", "spiel"].includes(state.tab)) return;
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
  }, 30000);

  applyAppearance();
  void showRoute();
  if (state.session) void loadAccount();
})();
