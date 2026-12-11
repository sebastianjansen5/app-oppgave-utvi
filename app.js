/* Ryddeappen – vanilla JS, ingen byggesteg. Åpne index.html eller bruk Live Server i VS Code. */

const ICONS = {
  home: '⌂',
  list: '☷',
  clock: '◷',
  chart: '▥',
  logout: '↪',
  plus: '+',
  trophy: '★',
  check: '✓',
  back: '‹',
};
function ic(n) {
  return `<span class="icon">${ICONS[n]}</span>`;
}

// ---------- Data (demo – bytt ut med ekte backend senere) ----------
const USERS = { sebastian: { pass: 'passord', name: 'Sebastian' } };
const PEOPLE = {
  Mamma: 'var(--p-mamma)', Pappa: 'var(--p-pappa)',
  Sebastian: 'var(--p-sebastian)', Filippa: 'var(--p-filippa)',
};
const TASKS = [
  { name: 'Støvsuge', room: 'Stue', min: 20 },
  { name: 'Vaske do', room: 'Bad', min: 15 },
  { name: 'Tømme søppel', room: 'Kjøkken', min: 5 },
  { name: 'Ta oppvasken', room: 'Kjøkken', min: 15 },
  { name: 'Rydde rommet', room: 'Rom', min: 10 },
];
const state = {
  user: null,
  loginError: false,
  filterDone: 'Alle',
  filterStat: 'Uke',
  preselect: null,
  toast: '',
  log: [
    { task: 'Støvsuge', who: 'Sebastian', when: 'i dag 17:30' },
    { task: 'Vaske do', who: 'Mamma', when: 'i går 19:10' },
    { task: 'Tømme søppel', who: 'Pappa', when: 'i går 08:00' },
    { task: 'Ta oppvasken', who: 'Filippa', when: 'i går 20:15' },
    { task: 'Rydde rommet', who: 'Sebastian', when: 'man 16:40' },
    { task: 'Vaske tøy', who: 'Mamma', when: 'man 10:05' },
  ],
  // Grunntall fra Figma (denne uken). Nye registreringer legges oppå.
  base: { Mamma: 12, Pappa: 8, Sebastian: 5, Filippa: 4 },
};
const PERIOD_FACTOR = { Uke: 1, 'Måned': 4, Totalt: 9 }; // kun demo

function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function initial(n) {
  return n.charAt(0).toUpperCase();
}

function counts() {
  const c = { ...state.base };
  state.log.filter((e) => e.isNew).forEach((e) => {
    c[e.who] = (c[e.who] || 0) + 1;
  });
  return c;
}

function route() {
  return location.hash.replace('#/', '') || 'oppgaver';
}

function go(r) {
  location.hash = '#/' + r;
}

// ---------- Felles komponenter ----------
const NAV = [
  ['oppgaver', 'Oppgaver', 'list'],
  ['utfort', 'Utført', 'clock'],
  ['statistikk', 'Statistikk', 'chart'],
];

function shell(active, content) {
  const side = NAV.map(([r, label, icon]) =>
    `<button class="nav-item ${active === r ? 'active' : ''}" data-go="${r}">${ic(icon)}<span>${label}</span></button>`).join('');
  const tabs = NAV.map(([r, label, icon]) =>
    `<button class="tab ${active === r ? 'active' : ''}" data-go="${r}"><span class="pillbg">${ic(icon)}</span>${label}</button>`).join('')
    + `<button class="tab" data-action="logout"><span class="pillbg">${ic('logout')}</span>Logg ut</button>`;
  return `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand"><span class="tile">${ic('home')}</span>Ryddeappen</div>
      ${side}
      <div class="spacer"></div>
      <button class="me" data-action="logout" aria-label="Logg ut">
        <span class="avatar">${initial(state.user)}</span>
        <span class="grow"><span class="name">${esc(state.user)}</span><span class="out">Logg ut</span></span>
        ${ic('logout')}
      </button>
    </aside>
    <main class="main">${content}</main>
  </div>
  <nav class="tabbar" aria-label="Hovedmeny">${tabs}</nav>
  ${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}`;
}

function taskRow(t) {
  return `
  <div class="task">
    <span class="ic">${ic('check')}</span>
    <div class="txt"><span class="t">${esc(t.name)}</span><span class="m">${esc(t.room)} · ca. ${t.min} min</span></div>
    <button class="pill" data-register="${esc(t.name)}">Registrer</button>
  </div>`;
}

function barsCard(title) {
  const c = counts(); const f = PERIOD_FACTOR[state.filterStat];
  const rows = Object.keys(PEOPLE).map((n) => [n, c[n] * f]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map((r) => r[1]));
  return `<section class="card"><h2>${title}</h2><div class="bars">${rows.map(([n, v]) => `
    <div class="bar-row"><span class="who">${n}</span>
      <div class="track"><div class="bar" style="width:${Math.round((v / max) * 100)}%;background:${PEOPLE[n]}"></div></div>
      <span class="n">${v}</span></div>`).join('')}</div></section>`;
}

// ---------- Visninger ----------
function viewLogin() {
  return `
  <div class="login">
    <section class="login-hero">
      <div class="logo-tile">${ic('home')}</div>
      <h1>Hold orden hjemme, sammen.</h1>
      <p>Se hvem som har gjort hva, og hold oversikt over husarbeidet i familien.</p>
      <ul>
        <li>${ic('check')}Registrer oppgaver på sekunder</li>
        <li>${ic('check')}Se statistikk for hele familien</li>
        <li>${ic('check')}Rettferdig fordeling av husarbeidet</li>
      </ul>
    </section>
    <section class="login-panel">
      <form class="login-form" id="login" novalidate>
        <div class="mobile-logo">${ic('home')}</div>
        <div><h2>Velkommen tilbake</h2><p class="sub">Logg inn for å fortsette.</p></div>
        <div class="field"><label for="u">Brukernavn</label><input id="u" name="u" autocomplete="username" placeholder="sebastian"></div>
        <div class="field"><label for="p">Passord</label><input id="p" name="p" type="password" autocomplete="current-password" placeholder="••••••••"></div>
        ${state.loginError ? '<div class="error" role="alert">Feil brukernavn eller passord. Prøv igjen.</div>' : ''}
        <button class="btn btn-primary btn-block" type="submit">Logg inn</button>
        <p class="footnote">Kontoer opprettes på forhånd av administrator.</p>
      </form>
    </section>
  </div>`;
}

function viewOppgaver() {
  const c = counts(); const mine = c[state.user] ?? 0;
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];

  return shell('oppgaver', `
    <header class="page-head">
      <div class="titles"><h1>Hei, ${esc(state.user)}</h1><p>Hva har du ryddet i dag?</p></div>
      <button class="btn btn-primary" data-go="registrer">${ic('plus')}Registrer oppgave</button>
    </header>
    <section class="summary"><span class="k">Din uke</span><span class="v">${mine} oppgaver</span>
      <span class="chip">${ic('trophy')}Familien: ${total} til sammen</span></section>
    <section class="stats">
      <div class="card stat"><span class="badge b-blue">${ic('list')}</span><div><div class="label">Dine oppgaver denne uken</div><div class="value">${mine}</div></div></div>
      <div class="card stat"><span class="badge b-green">${ic('clock')}</span><div><div class="label">Familien totalt</div><div class="value">${total}</div></div></div>
      <div class="card stat"><span class="badge b-amber">${ic('trophy')}</span><div><div class="label">Flest denne uken</div><div class="value">${top}</div></div></div>
    </section>
    <div class="two-col">
      <section class="card flat"><h2>Oppgaver</h2><div class="rows">${TASKS.map(taskRow).join('')}</div></section>
      <div class="hide-mobile">${barsCard('Oppgaver per person')}</div>
    </div>`);
}

function viewUtfort() {
  const f = state.filterDone;
  const list = state.log.filter((e) => f === 'Alle' || (f === 'Meg' ? e.who === state.user : e.who !== state.user));
  const chips = ['Alle', 'Meg', 'Familien'].map((n) =>
    `<button class="chip-btn ${f === n ? 'active' : ''}" data-filter-done="${n}">${n}</button>`).join('');
  const rows = list.map((e) => `
    <div class="tr">
      <div class="cell-task"><span class="ic">${ic('check')}</span>${esc(e.task)}</div>
      <div class="cell-who"><span class="avatar" style="background:var(--tint);color:${PEOPLE[e.who] || 'var(--primary)'}">${initial(e.who)}</span><span class="nm">${esc(e.who)}</span></div>
      <div class="cell-when" data-who="${esc(e.who)}">${esc(e.when)}</div>
    </div>`).join('');
  return shell('utfort', `
    <header class="page-head"><div class="titles"><h1>Utført</h1><p>Siste registreringer i familien.</p></div></header>
    <div class="chips">${chips}</div>
    <section class="card table">
      <div class="tr head"><span>Oppgave</span><span>Utført av</span><span>Tidspunkt</span></div>
      ${rows || '<div class="empty">Ingen registreringer ennå.</div>'}
    </section>`);
}

function viewStatistikk() {
  const c = counts(); const f = PERIOD_FACTOR[state.filterStat];
  const [topName, topVal] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  const chips = ['Uke', 'Måned', 'Totalt'].map((n) =>
    `<button class="chip-btn ${state.filterStat === n ? 'active' : ''}" data-filter-stat="${n}">${n}</button>`).join('');
  return shell('statistikk', `
    <header class="page-head"><div class="titles"><h1>Statistikk</h1><p>Hvem gjør mest hjemme?</p></div></header>
    <div class="chips">${chips}</div>
    <div style="max-width:640px;display:flex;flex-direction:column;gap:16px">
      ${barsCard('Oppgaver per person')}
      <section class="card best"><span class="badge">${ic('trophy')}</span>
        <div><div class="k">Flest ${state.filterStat === 'Uke' ? 'denne uken' : state.filterStat === 'Måned' ? 'denne måneden' : 'totalt'}</div>
        <div class="v">${topName} med ${topVal * f} oppgaver</div></div></section>
    </div>`);
}

function viewRegistrer() {
  const sel = state.preselect || TASKS[0].name;
  const opts = TASKS.map((t) => `<option ${t.name === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  return shell('oppgaver', `
    <button class="back" data-go="oppgaver">${ic('back')}Tilbake til oppgaver</button>
    <header class="page-head"><div class="titles"><h1>Registrer oppgave</h1><p>Fortell hva du har gjort.</p></div></header>
    <form class="card form-card" id="reg">
      <div class="field"><label for="task">Oppgave</label><select id="task">${opts}</select></div>
      <div class="field"><label for="when">Når ble den utført?</label>
        <select id="when"><option>I dag, nå</option><option>I dag, tidligere</option><option>I går</option></select></div>
      <div class="field"><label for="by">Utført av</label><input id="by" value="${esc(state.user)} (deg)" readonly></div>
      <p class="hint">Navnet hentes fra innloggingen, så du kan bare registrere for deg selv.</p>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-go="oppgaver">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lagre</button>
      </div>
    </form>`);
}

// ---------- Ruting + hendelser ----------
const VIEWS = { oppgaver: viewOppgaver, utfort: viewUtfort, statistikk: viewStatistikk, registrer: viewRegistrer };

function render() {
  const app = document.getElementById('app');
  const r = route();
  if (!state.user) { app.innerHTML = viewLogin(); return; }
  app.innerHTML = (VIEWS[r] || viewOppgaver)();
}

function nowLabel(when) {
  const d = new Date();
  const hm = d.toTimeString().slice(0, 5);
  if (when === 'I går') return 'i går ' + hm;
  return 'i dag ' + hm;
}

document.addEventListener('click', function (e) {
  const t = e.target.closest('[data-go],[data-action],[data-register],[data-filter-done],[data-filter-stat]');
  if (!t) return;
  if (t.dataset.go) {
    state.preselect = null;
    go(t.dataset.go);
  } else if (t.dataset.action === 'logout') {
    state.user = null;
    state.loginError = false;
    go('oppgaver');
    render();
  } else if (t.dataset.register) {
    state.preselect = t.dataset.register;
    go('registrer');
  } else if (t.dataset.filterDone) {
    state.filterDone = t.dataset.filterDone;
    render();
  } else if (t.dataset.filterStat) {
    state.filterStat = t.dataset.filterStat;
    render();
  }
});

document.addEventListener('submit', function (e) {
  e.preventDefault();
  if (e.target.id === 'login') {
    const u = e.target.u.value.trim().toLowerCase();
    const acc = USERS[u];
    if (acc && acc.pass === e.target.p.value) {
      state.user = acc.name;
      state.loginError = false;
      go('oppgaver');
    } else {
      state.loginError = true;
    }
    render();
  } else if (e.target.id === 'reg') {
    const task = e.target.task.value;
    state.log.unshift({
      task: task,
      who: state.user,
      when: nowLabel(e.target.when.value),
      isNew: true
    });
    state.toast = `${task} er registrert.`;
    state.preselect = null;
    go('utfort');
    setTimeout(function () {
      state.toast = '';
      render();
    }, 2500);
  }
});

window.addEventListener('hashchange', function () {
  render();
});
render();
