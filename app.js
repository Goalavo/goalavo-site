const API = 'https://goalavo-api.onrender.com';
const tabs = [
  ['spiele', 'Spiele'],
  ['live', 'Live'],
  ['news', 'News'],
  ['ai', 'Goalavo AI'],
  ['konto', 'Konto'],
];
const liveStates = new Set(['1H', '2H', 'HT', 'ET', 'BT', 'P', 'LIVE', 'INT']);
const state = {
  tab: 'spiele',
  date: new Date(),
  matches: [],
  filter: '',
  match: null,
  detail: null,
  news: [],
  article: null,
  chat: [],
  session: JSON.parse(localStorage.getItem('goalavo-session') || 'null'),
  overview: null,
  error: '',
  busy: false,
};

const view = document.querySelector('#view');
const tabBar = document.querySelector('#tabs');

function dayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shift(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function numericId(id) {
  return String(id).split(':').pop();
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&', '<': '<', '>': '>', '"': '"', "'": '&#39;' }[char]));
}

async function call(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(state.session ? { Authorization: 'Bearer ' + state.session.token } : {}) };
  let response;
  try {
    response = await fetch(API + path, { ...options, headers });
  } catch {
    throw new Error('Die Website erreicht den Server nicht. Wenn das neu ist, muss der Server einmal neu starten.');
  }
  if (response.status === 401) throw new Error('Bitte melde dich an.');
  if (response.status === 402) throw new Error('Deine Credits sind aufgebraucht.');
  if (!response.ok) throw new Error('Das ist gerade nicht verfügbar.');
  return response.json();
}

function saveSession(session) {
  state.session = session;
  if (session) localStorage.setItem('goalavo-session', JSON.stringify(session));
  else localStorage.removeItem('goalavo-session');
}

function scoreText(match) {
  if (!match.score) return '–';
  return match.score[0] + ' : ' + match.score[1];
}

function scoreHtml(match) {
  if (!match.score) return '–';
  const [home, away] = match.score;
  const done = match.status === 'FT' || match.status === 'AET' || match.status === 'PEN';
  const homeClass = done && home < away ? 'loss' : '';
  const awayClass = done && away < home ? 'loss' : '';
  return `<span class="${homeClass}">${home}</span> : <span class="${awayClass}">${away}</span>`;
}

function when(match) {
  if (liveStates.has(match.status)) return match.elapsed ? match.elapsed + "'" : 'Live';
  if (match.status === 'HT') return 'HZ';
  if (match.status === 'FT') return 'Ende';
  return new Date(match.kickoff).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

function drawTabs() {
  tabBar.innerHTML = tabs.map(([id, label]) =>
    `<button type="button" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${label}</button>`).join('');
}

function shell(html) {
  drawTabs();
  view.innerHTML = (state.error ? `<p class="warn">${esc(state.error)}</p>` : '') + html;
}

async function showMatches() {
  state.busy = true;
  state.error = '';
  shell('<p>Spiele werden geladen.</p>');
  try {
    const result = await call('/v1/live/matches?date=' + dayKey(state.date) + '&catalog=with-cups');
    state.matches = result.data || [];
  } catch (error) {
    state.error = error.message;
    state.matches = [];
  }
  state.busy = false;
  renderMatches();
}

function renderMatches() {
  const query = state.filter.trim().toLowerCase();
  const rows = state.matches.filter(match => {
    if (state.tab === 'live' && !liveStates.has(match.status)) return false;
    if (!query) return true;
    return (match.home + ' ' + match.away + ' ' + (match.competitionInfo?.name || '')).toLowerCase().includes(query);
  });
  const groups = new Map();
  for (const match of rows) {
    const name = match.competitionInfo?.name || match.competition;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(match);
  }
  const label = state.date.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const list = [...groups].map(([name, matches]) => `
    <section class="group">
      <h2>${esc(name)}</h2>
      ${matches.map(match => `
        <button class="match" type="button" data-id="${esc(match.id)}">
          <span class="${liveStates.has(match.status) ? 'live-time' : 'time'}">${esc(when(match))}</span>
          <span class="teams"><span>${esc(match.home)}</span><span>${esc(match.away)}</span></span>
          <span class="score">${scoreHtml(match)}</span>
        </button>`).join('')}
    </section>`).join('') || '<p>Keine Spiele für diese Ansicht.</p>';
  shell(`
    <div class="daybar">
      <button type="button" id="prev">Zurück</button>
      <strong>${esc(label)}</strong>
      <button type="button" id="next">Weiter</button>
    </div>
    <input id="filter" placeholder="Mannschaft suchen" value="${esc(state.filter)}">
    ${list}`);
}

function playerName(player) {
  if (!player) return '';
  if (typeof player === 'string') return player;
  return player.name || player.player || '';
}

async function openMatch(id) {
  const match = state.matches.find(item => item.id === id);
  if (!match) return;
  state.match = match;
  state.detail = null;
  state.error = '';
  shell(`<p>Spiel wird geladen.</p>`);
  try {
    state.detail = await call('/v1/live/matches/' + numericId(id) + '/details');
  } catch (error) {
    state.error = error.message;
  }
  renderMatch();
}

function renderMatch() {
  const match = state.match;
  const data = state.detail?.data || {};
  const events = (data.events || []).map(event =>
    `<li><span>${esc(event.minute ?? '')}'</span> ${esc(event.team)} · ${esc(playerName(event.player))} · ${esc(event.detail || event.type)}</li>`).join('');
  const lineups = (data.lineups || []).map(team => `
    <div>
      <h3>${esc(team.team)} ${team.formation ? '· ' + esc(team.formation) : ''}</h3>
      <p>${(team.starters || []).map(player => esc(playerName(player))).filter(Boolean).join(', ') || 'Keine Aufstellung.'}</p>
    </div>`).join('');
  const stats = (data.statistics || []).map(team => {
    const metrics = Array.isArray(team.metrics) ? team.metrics.map(metric => {
      const label = metric.type || metric.name || '';
      const value = metric.value ?? metric.home ?? '';
      return esc(label) + ' ' + esc(value);
    }).join(' · ') : '';
    return `<p><strong>${esc(team.team)}</strong><br>${metrics}</p>`;
  }).join('');
  shell(`
    <button type="button" id="back">Zurück zu den Spielen</button>
    <h1>${esc(match.home)} ${scoreHtml(match)}</h1>
    <p class="lead">${esc(match.away)} · ${esc(when(match))}${data.venue ? ' · ' + esc(data.venue) : ''}</p>
    <h2>Spielverlauf</h2>
    ${events ? `<ul class="events">${events}</ul>` : '<p>Noch kein Spielverlauf.</p>'}
    <h2>Aufstellungen</h2>
    <div class="grid">${lineups || '<p>Keine Aufstellung.</p>'}</div>
    <h2>Statistik</h2>
    ${stats || '<p>Keine Statistik.</p>'}`);
}

async function showNews() {
  state.error = '';
  shell('<p>Nachrichten werden geladen.</p>');
  try {
    const result = await call('/v1/news?language=de');
    state.news = result.data || [];
  } catch (error) {
    state.error = error.message;
    state.news = [];
  }
  if (state.article) return renderArticle();
  shell(`<div class="news-list">${state.news.map((article, index) => `
    <button type="button" class="card story" data-news="${index}">
      <strong>${esc(article.title)}</strong>
      <span>${esc(new Date(article.publishedAt).toLocaleString('de-DE'))}</span>
    </button>`).join('') || '<p>Keine Nachrichten.</p>'}</div>`);
}

function renderArticle() {
  const article = state.article;
  shell(`
    <button type="button" id="news-back">Zurück</button>
    <h1>${esc(article.title)}</h1>
    <p class="lead">${esc(new Date(article.publishedAt).toLocaleString('de-DE'))}</p>
    <p>${esc(article.body).replace(/\n/g, '<br>')}</p>`);
}

function renderChat() {
  const name = state.session?.profile?.displayName || '';
  const thread = state.chat.map(message =>
    `<p class="${message.role}"><strong>${message.role === 'user' ? 'Du' : 'Goalavo AI'}</strong><br>${esc(message.content)}</p>`).join('');
  shell(`
    <h1>Goalavo AI</h1>
    <p>Eine Frage aus den Daten kostet einen Credit. Netz und X kosten drei. ${name ? esc(name) + ' ist angemeldet.' : 'Dafür brauchst du ein Konto.'}</p>
    <div class="thread">${thread}</div>
    ${state.session ? `<form id="ask"><input name="question" placeholder="Frag nach einem Spiel, Spieler oder Verein" required><button>Fragen</button></form>` : '<p><button type="button" id="to-account">Anmelden</button></p>'}`);
}

async function showAccount() {
  state.overview = null;
  if (state.session) {
    try { state.overview = await call('/v1/account/overview'); }
    catch { state.overview = null; }
  }
  const profile = state.session?.profile;
  const credits = state.overview?.credits;
  shell(profile ? `
    <h1>${esc(profile.displayName || profile.email)}</h1>
    <p>${esc(profile.email)}</p>
    <p>Tarif: ${esc(profile.plan || 'free')}${credits ? ' · ' + credits.remaining + ' von ' + credits.monthly + ' Credits' : ''}</p>
    <p>Käufe und Abos laufen über die Android-App bei Google Play.</p>
    <button type="button" id="logout">Abmelden</button>` : `
    <h1>Konto</h1>
    <form id="auth">
      <input name="email" type="email" placeholder="E-Mail" required>
      <input name="password" type="password" placeholder="Passwort" required minlength="8">
      <input name="displayName" placeholder="Name, nur bei Registrierung">
      <button name="mode" value="login">Anmelden</button>
      <button name="mode" value="register">Registrieren</button>
    </form>`);
}

async function openTab(tab) {
  state.tab = tab;
  state.article = null;
  state.match = null;
  state.error = '';
  if (tab === 'spiele' || tab === 'live') return showMatches();
  if (tab === 'news') return showNews();
  if (tab === 'ai') return renderChat();
  return showAccount();
}

document.addEventListener('click', event => {
  const tab = event.target.closest('[data-tab]');
  if (tab) { openTab(tab.dataset.tab); return; }
  const match = event.target.closest('[data-id]');
  if (match) { openMatch(match.dataset.id); return; }
  const story = event.target.closest('[data-news]');
  if (story) { state.article = state.news[Number(story.dataset.news)]; renderArticle(); return; }
  if (event.target.id === 'prev') { state.date = shift(state.date, -1); showMatches(); }
  if (event.target.id === 'next') { state.date = shift(state.date, 1); showMatches(); }
  if (event.target.id === 'back') { state.match = null; renderMatches(); }
  if (event.target.id === 'news-back') { state.article = null; showNews(); }
  if (event.target.id === 'to-account') openTab('konto');
  if (event.target.id === 'logout') { saveSession(null); showAccount(); }
});

document.addEventListener('input', event => {
  if (event.target.id === 'filter') {
    state.filter = event.target.value;
    renderMatches();
    const field = document.querySelector('#filter');
    if (field) { field.focus(); field.setSelectionRange(field.value.length, field.value.length); }
  }
});

document.addEventListener('submit', async event => {
  if (event.target.id === 'ask') {
    event.preventDefault();
    const question = new FormData(event.target).get('question').toString().trim();
    if (!question) return;
    state.chat.push({ role: 'user', content: question });
    state.error = '';
    renderChat();
    try {
      const result = await call('/v1/ai/chat', { method: 'POST', body: JSON.stringify({ messages: state.chat.slice(-9), answerLength: 'mittel' }) });
      state.chat.push({ role: 'assistant', content: result.text || 'Keine Antwort.' });
    } catch (error) {
      state.error = error.message;
    }
    renderChat();
  }
  if (event.target.id === 'auth') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    const mode = event.submitter?.value || 'login';
    state.error = '';
    try {
      const result = await call('/v1/account/' + mode, { method: 'POST', body: JSON.stringify(data) });
      saveSession({ token: result.token, profile: result.profile });
      await showAccount();
    } catch (error) {
      state.error = error.message;
      showAccount();
    }
  }
});

openTab('spiele');
