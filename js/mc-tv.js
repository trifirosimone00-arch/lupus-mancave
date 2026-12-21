// ===================== LUPUS DELLA MANCAVE – TV (regia della partita) =====================
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const IMG = { indemoniato: 'img/indemoniato-dipinto.webp', massone: 'img/massone-dipinto.webp', criceto: 'img/criceto-dipinto.webp', mitomane: 'img/mitomane-dipinto.webp', civetta: 'img/civetta-dipinto.webp', lupo: 'img/lupo-dipinto.webp', veggente: 'img/veggente-dipinto.webp', guardia: 'img/guardia-dipinto.webp', medium: 'img/medium-dipinto.webp', contadino: 'img/contadino.webp' };
const ROLE_NAME = { indemoniato: 'INDEMONIATO', massone: 'MASSONE', criceto: 'CRICETO MANNARO', mitomane: 'MITOMANE', civetta: 'CIVETTA', lupo: 'LUPO', veggente: 'VEGGENTE', guardia: 'GUARDIA', medium: 'MEDIUM', contadino: 'CONTADINO' };
const ROLE_COL = { indemoniato: ['#2E0F12', '#C8202A'], massone: ['#2B2414', '#D9B45B'], criceto: ['#3A2810', '#F29A3A'], mitomane: ['#2A1838', '#E07BD0'], civetta: ['#14263A', '#9FC9F0'], lupo: ['#3A1414', '#E2552B'], veggente: ['#2A1B4A', '#B58CFF'], guardia: ['#13284A', '#5EA2FF'], medium: ['#0F3335', '#4FD1C5'], contadino: ['#3A2A12', '#E0B455'] };
const BOT_NAMES = ['Bruno', 'Carla', 'Dario', 'Elisa', 'Franco', 'Greta', 'Ivo', 'Lina', 'Mauro', 'Nina', 'Otto', 'Paola', 'Rino', 'Tea', 'Ugo'];
const DEFAULTS = { optIndemoniato: false, optMassoni: false, optCriceto: false, optMitomane: false, optCivetta: false, v: 2, lateGuard: false, ghostVote: true, rolesManual: false, mWolves: 2, mSeer: true, mGuard: true, mMedium: true, gapSec: 3, turnSec: 30, discussSec: 180, faceSec: 90, chatSec: 90, voteSec: 30, lastSec: 15, bringSec: 15, test: false, bots: 7, mode: 'classica', mcSindaco: true, mcSoffiata: true, mcSenza: true, mcCassaforte: false, mcScudo: false, mcUlulato: true };
const SAVE_KEY = 'lupus-mancave-host-mc1'; // salvataggio separato dalla Classica

// ---------------- STATO ----------------
let S = load() || fresh();
S.settings.mode = 'mancave'; // questa pagina è sempre la versione Mancave
if (!S.settings.v) { S.settings = { ...DEFAULTS, ...S.settings, v: 2, gapSec: 3 }; }
// dic 2026: la guardia di base protegge già dalla prima notte (una volta sola, anche per le impostazioni già salvate)
if (!S.settings.lg1) { S.settings.lateGuard = false; S.settings.lg1 = true; }
function fresh(room) {
  return { room: room || makeRoom(), phase: 'lobby', settings: { ...DEFAULTS, ...((load() || {}).settings || {}) }, players: [],
    night: 0, day: 0, nd: null, dd: null, lastGuard: null, lastOut: null, owl: '', timer: null, countdown: 0, winner: null, deadTonight: null };
}
function makeRoom() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)]; return s; }
function load() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
const P = id => S.players.find(p => p.id === id);
const alive = () => S.players.filter(p => p.alive);
const name = id => (P(id) || {}).name || '?';
const wolvesAlive = () => alive().filter(p => p.role === 'lupo');
const hasRole = r => S.players.some(p => p.role === r);
const roleAlive = r => alive().find(p => p.role === r);
// ---- versione Mancave ----
const MC = () => !!S.mc;                      // questa partita è Mancave?
const mcOpt = k => !!(S.mc && S.mc.opt[k]);  // interruttore acceso in questa partita
const mayorId = () => S.mc && S.mc.mayor && P(S.mc.mayor) && P(S.mc.mayor).alive ? S.mc.mayor : null;
const weight = id => (id && id === mayorId()) ? 2 : 1; // il voto del sindaco vale doppio
const lostPower = role => !!(S.mc && S.mc.safe && S.mc.safe.disabled === role);
function shieldOn(id, forVote) { const sh = S.mc && S.mc.shield; if (!sh || sh.pid !== id) return false; return forVote ? sh.day === S.day - 1 : sh.day === S.day; }

// ---------------- RETE ----------------
const connOf = new Map(); // playerId -> conn
let net = null;
function startNet() {
  net = NET.host(S.room, {
    onReady: () => render(),
    onMessage: (conn, m) => onMsg(conn, m),
    onClose: conn => { for (const [pid, c] of connOf) if (c === conn) { connOf.delete(pid); const p = P(pid); if (p) p.connected = false; } render(); },
    onError: e => console.warn('rete', e && e.type)
  });
}
function onMsg(conn, m) {
  if (!m || typeof m !== 'object') return;
  // dalla sala d'attesa un telefono può uscire per rientrare con un altro nome
  if (m.t === 'leave') { const pid = [...connOf.entries()].find(([, c]) => c === conn)?.[0]; if (pid && S.phase === 'lobby') { S.players = S.players.filter(q => q.id !== pid); connOf.delete(pid); changed(); } return; }
  if (m.t === 'hello') {
    let p = m.pid && P(m.pid);
    if (!p) {
      if (S.phase !== 'lobby' && S.phase !== 'rules') { net.send(conn, { t: 'late' }); return; }
      const nm = String(m.name || '').trim().slice(0, 14);
      if (!nm) return;
      if (S.players.some(q => q.name.toLowerCase() === nm.toLowerCase())) { net.send(conn, { t: 'nameTaken' }); return; }
      p = { id: 'p' + Math.random().toString(36).slice(2, 9), name: nm, role: null, alive: true, bot: false };
      (S.phase === 'rules' && S.rulesBackup ? S.rulesBackup : S.players).push(p);
      if (AUDIO.voiceSettings.on) { sayLobby('Benvenuto nel villaggio, ' + nm + '.'); AUDIO.prepare((LINES.turno || ['{nome}'])[0].split('{nome}').join(nm)); }
    }
    p.connected = true; connOf.set(p.id, conn);
    net.send(conn, { t: 'welcome', pid: p.id, name: p.name, room: S.room });
    changed(); return;
  }
  const pid = [...connOf.entries()].find(([, c]) => c === conn)?.[0];
  if (!pid) return;
  act(pid, m);
}

// ---------------- AZIONI DEI GIOCATORI (umani e finti) ----------------
function act(pid, m) {
  const p = P(pid); if (!p) return;
  const pw = { seerPick: 'veggente', guardPick: 'guardia', mediumOk: 'medium' }[m.t]; if (pw && lostPower(pw)) return; // potere spento dalla cassaforte
  const nd = S.nd, dd = S.dd;
  switch (m.t) {
    case 'seen': if (S.phase === 'reveal') { p.seen = true; changed(); wake(); } break;
    case 'wolfPick': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo' && validTarget(m.target, x => x.role !== 'lupo')) { nd.wolfPicks[pid] = m.target; changed(); wake(); } break;
    case 'chat': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo') { const txt = String(m.text || '').trim().slice(0, 200); if (txt) { nd.chat.push({ from: p.name, pid, text: txt }); if (nd.chat.length > 60) nd.chat.shift(); changed(); } } break;
    case 'mitoPick': if (S.phase === 'n_mitomane' && p.alive && p.wasMito && !p.mitoDone && !nd.mitoTarget && validTarget(m.target, x => x.id !== pid)) {
      const t = P(m.target); nd.mitoTarget = m.target; p.mitoDone = true;
      p.role = t.role === 'lupo' ? 'lupo' : t.role === 'veggente' ? 'veggente' : 'contadino'; nd.mitoResult = p.role; changed(); wake(); } break;
    case 'owlPick': if (S.phase === 'n_civetta' && p.alive && p.role === 'civetta' && !nd.owlTarget && validTarget(m.target, x => x.id !== pid)) { nd.owlTarget = m.target; changed(); wake(); } break;
    case 'seerPick': if (S.phase === 'n_veggente' && p.alive && p.role === 'veggente' && p.id === (roleAlive('veggente') || {}).id && !nd.seerTarget && validTarget(m.target, x => x.id !== pid)) { nd.seerTarget = m.target; nd.seerResult = P(m.target).role === 'lupo'; changed(); wake(); } break;
    case 'guardPick': if (S.phase === 'n_guardia' && p.alive && p.role === 'guardia' && !nd.guardTarget && validTarget(m.target, x => guardOk(x, pid))) { nd.guardTarget = m.target; changed(); wake(); } break;
    case 'mediumOk': if (S.phase === 'n_medium' && p.role === 'medium') { nd.mediumOk = true; wake(); } break;
    case 'done': if (((S.phase === 'd_turni' || S.phase === 'd_spareggio') && dd.speaker === pid) || (S.phase === 'd_ultima' && dd.out === pid)) { dd.spoke[pid] = true; changed(); wake(); } break;
    case 'gvote': if (S.phase === 'd_turni' && dd.ghostVoting && !p.alive && !dd.gvotes[pid] && validTarget(m.target)) { dd.gvotes[pid] = m.target; changed(); wake(); } break;
    case 'suspect': if (S.phase === 'd_turni' && dd.speaker === pid && (!dd.spoke[pid] || dd.mustVote === pid) && (m.target === null || validTarget(m.target, x => x.id !== pid))) { dd.suspect[pid] = m.target; changed(); } break;
    case 'vote': if (S.phase === 'd_turni' && dd.speaker === pid && (!dd.spoke[pid] || dd.mustVote === pid) && p.alive && validTarget(m.target, x => x.id !== pid)) { dd.suspect[pid] = m.target; dd.votes[pid] = m.target; dd.spoke[pid] = true; changed(); wake(); break; }
      if (S.phase === 'd_voto' && (p.alive || (MC() && (S.settings.ghostVote ?? true))) && validTarget(m.target, x => x.id !== pid)) { dd.votes[pid] = m.target; changed(); wake(); } break;
    // ---- Mancave ----
    case 'senza': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo' && senzaAvail()) { nd.senza[pid] = !!m.on; changed(); } break;
    case 'wolfDone': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo') { nd.wolfDone[pid] = true; changed(); wake(); } break;
    case 'assalto': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo' && safeAvail() && !nd.assaltoGo) {
      nd.assalto[pid] = !!m.on;
      if (wolvesAlive().every(x => nd.assalto[x.id])) { nd.assaltoGo = true; nd.chat.push({ from: 'GUFO', pid: null, text: '🔐 Assalto alla cassaforte! Alzatevi piano e cercate la chiave sui telefoni. Avete solo stanotte.' }); }
      changed(); wake(); } break;
    case 'safe': if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo' && mcOpt('cassaforte') && nd.assaltoGo && !S.mc.safe.open) {
      const code = String(m.code || '').replace(/\D/g, '');
      if (code === S.mc.safe.code && safeRoles().includes(m.role)) {
        S.mc.safe.open = true; S.mc.safe.disabled = m.role; S.mc.safe.night = S.night;
        nd.chat.push({ from: 'GUFO', pid: null, text: '🔓 Cassaforte aperta! Da stanotte ' + ROLE_NAME[m.role].toLowerCase() + ' non ha più il suo potere.' });
      } else nd.chat.push({ from: 'GUFO', pid: null, text: '✗ ' + p.name + ' ha provato un codice sbagliato.' });
      changed(); } break;
    case 'cand': if (S.phase === 'd_sindaco' && p.alive && S.mc.el && S.mc.el.step === 'cand') { S.mc.el.cand[pid] = !!m.yes; changed(); wake(); } break;
    case 'mvote': if (S.phase === 'd_sindaco' && p.alive && S.mc.el && S.mc.el.step === 'vote' && S.mc.el.options.includes(m.target) && m.target !== pid) { S.mc.el.votes[pid] = m.target; changed(); wake(); } break;
    case 'bring': if (S.phase === 'd_porta' && dd.top.includes(pid) && !(pid in dd.bring)) {
      if (m.target === null || validTarget(m.target, x => !dd.top.includes(x.id))) { dd.bring[pid] = m.target; changed(); wake(); } } break;
    case 'svote': if (S.phase === 'd_spareggio' && dd.svoting && p.alive && dd.tied.includes(m.target) && m.target !== pid) { dd.svotes[pid] = m.target; changed(); wake(); } break;
    case 'bvote': if (S.phase === 'd_ballvoto' && p.alive && !dd.ballot.includes(pid) && dd.ballot.includes(m.target)) { dd.bvotes[pid] = m.target; changed(); wake(); } break;
  }
}
function senzaAvail() { return mcOpt('senza') && !S.mc.senza.used && S.night >= 2 && mcOpt('soffiata'); }
function safeAvail() { return mcOpt('cassaforte') && !S.mc.safe.open && !S.mc.safe.burned; }
function safeRoles() { return ['veggente', 'guardia', 'medium'].filter(r => S.players.some(x => x.role === r)); }
function validTarget(id, extra) { const t = P(id); return !!(t && t.alive && (!extra || extra(t))); }

// ---------------- FLUSSO (con pausa e "Avanti") ----------------
let FLOW = 0, paused = false, skipReq = false, wakeFn = null;
function wake() { if (wakeFn) wakeFn(); }
function sleep(ms) { // tempo che si ferma in pausa
  return new Promise(res => { let left = ms; const st = setInterval(() => { if (!paused) left -= 100; if (left <= 0) { clearInterval(st); res(); } }, 100); });
}
// aspetta finché cond() è vera, o finisce il tempo, o premi Avanti
function waitFor(sec, cond, opt = {}) {
  const fid = FLOW;
  return new Promise(res => {
    if (cond && cond()) return res('cond');
    S.timer = sec ? { total: sec * 1000, left: sec * 1000 } : null; skipReq = false; changed();
    let lastTick = 99;
    const done = why => { clearInterval(iv); wakeFn = null; S.timer = null; res(why); };
    wakeFn = () => { if (cond && cond()) setTimeout(() => { if (FLOW === fid) done('cond'); }, opt.graceMs || 600); };
    const iv = setInterval(() => {
      if (FLOW !== fid) { clearInterval(iv); return res('abort'); }
      if (skipReq && opt.skippable !== false) { skipReq = false; return done('skip'); }
      if (paused || !S.timer) return;
      S.timer.left -= 200;
      const s = Math.ceil(S.timer.left / 1000);
      if (opt.tick && s <= 5 && s > 0 && s !== lastTick) { lastTick = s; AUDIO.sfx('tick'); }
      if (S.timer.left <= 0) return done('time');
    }, 200);
  });
}
let pauseCount = 0;
let lobbyTalk = Promise.resolve();
function sayLobby(line) { if (S.phase !== 'lobby') return; lobbyTalk = lobbyTalk.then(() => new Promise(res => AUDIO.speak(line, res))); }
const unpaused = () => new Promise(res => { const iv = setInterval(() => { if (!paused) { clearInterval(iv); res(); } }, 150); });
async function say(key, vars = {}) {
  const fid = FLOW;
  // con la voce vera, le frasi coi nomi usano sempre la stessa versione: così si registrano una volta sola
  const opts = LINES[key] || [key];
  let line = (AUDIO.voiceSettings.on && Object.keys(vars).length) ? opts[0] : rnd(opts);
  for (const k in vars) line = line.split('{' + k + '}').join(vars[k]);
  return sayLine(line, fid);
}
async function sayLine(line, fid = FLOW) {
  S.owl = line; changed(); skipFlag = false;
  for (let tries = 0; tries < 3; tries++) {
    await unpaused(); if (FLOW !== fid) return false;
    const pc = pauseCount;
    $('owl').classList.add('talk');
    await new Promise(res => AUDIO.speak(line, res));
    $('owl').classList.remove('talk');
    if (FLOW !== fid) return false;
    if (pc === pauseCount || skipped()) break; // nessuna pausa nel mezzo: frase finita
  }
  await unpaused();
  return FLOW === fid;
}
let skipFlag = false; const skipped = () => { const v = skipFlag; skipFlag = false; return v; };
const live = fid => fid === FLOW;
function goto(phase) { FLOW++; S.phase = phase; S.timer = null; S.countdown = 0; skipReq = false; changed(); const fid = FLOW; setTimeout(async () => { await unpaused(); if (fid === FLOW && PH[phase]) PH[phase](fid); }, 50); }

// ---------------- FASI ----------------
const PH = {};
PH.lobby = async () => { AUDIO.setNight(false); AUDIO.startMusic('notte'); };

// quanti lupi e ruoli speciali: automatici (tabella) oppure scelti a mano nelle impostazioni
function rolePlan(n, st = S.settings) {
  if (!st.rolesManual) {
    const wolves = n <= 6 ? 1 : n <= 11 ? 2 : n <= 15 ? 3 : 4;
    const r = Array(wolves).fill('lupo');
    if (n >= 4) r.push('veggente'); if (n >= 6) r.push('guardia'); if (n >= 7) r.push('medium');
    return addOptional(r, n, st, '');
  }
  // a mano: i lupi devono essere meno della metà, sennò vincono subito
  const maxW = Math.max(1, Math.floor((n - 1) / 2) - 1);
  const wolves = Math.max(1, Math.min(st.mWolves || 1, maxW));
  const r = Array(wolves).fill('lupo');
  [['mSeer', 'veggente'], ['mGuard', 'guardia'], ['mMedium', 'medium']].forEach(([k, role]) => { if (st[k] && r.length < n) r.push(role); });
  return addOptional(r, n, st, wolves !== st.mWolves ? `Con ${n} giocatori i lupi possono essere al massimo ${maxW}: ne metto ${wolves}.` : '');
}
// personaggi opzionali (dal gioco vero): prendono il posto di contadini, ne resta sempre almeno uno
const OPTIONAL = [['optIndemoniato', ['indemoniato']], ['optMassoni', ['massone', 'massone']], ['optCivetta', ['civetta']], ['optMitomane', ['mitomane']], ['optCriceto', ['criceto']]];
function addOptional(r, n, st, note) {
  const skipped = [];
  OPTIONAL.forEach(([k, roles]) => { if (!st[k]) return; if (r.length + roles.length <= n - 1) r.push(...roles); else skipped.push(roles[0]); });
  if (skipped.length) note += ` Non c'è posto per: ${skipped.join(', ')} (servono più giocatori).`;
  return { roles: r, note };
}
function assignRoles() {
  const n = S.players.length;
  const roles = rolePlan(n).roles;
  while (roles.length < n) roles.push('contadino');
  const sh = shuffle(roles);
  S.players.forEach((p, i) => { p.role = sh[i]; p.alive = true; p.seen = !!p.bot; p.wasMito = p.role === 'mitomane'; p.mitoDone = false; });
  S.hadMitomane = S.players.some(p => p.wasMito); S.owlPick = null;
  S.night = 0; S.day = 0; S.lastGuard = null; S.lastOut = null; S.winner = null; S.deadTonight = null;
  const st = S.settings;
  S.mc = st.mode === 'mancave' ? { opt: { sindaco: st.mcSindaco, soffiata: st.mcSoffiata, senza: st.mcSenza, cassaforte: st.mcCassaforte, scudo: st.mcScudo, ululato: st.mcUlulato },
    mayor: null, mayorOff: false, el: null, lastVotes: {}, senza: { used: false, night: null }, safe: null, mission: null, shield: null, hadShield: {}, msgs: {}, n: 0,
    howl: { night: st.test ? 1 : 1 + Math.floor(Math.random() * 2), done: false, told: true, n: 0, w: 0 } } : null; // ululato: una notte a caso tra la 1ª e la 2ª (nella prova sempre la 1ª)
  if (S.mc && st.mcCassaforte) { const good = S.players.filter(p => p.role !== 'lupo'); S.mc.safe = { holder: rnd(good).id, code: String(1000 + Math.floor(Math.random() * 9000)), open: false, disabled: null }; }
}
// messaggio segreto sul telefono di un giocatore (soffiata, missione, scudo...): si legge col PIN
function secret(pid, kind, text) { if (!S.mc) return; S.mc.n++; (S.mc.msgs[pid] = S.mc.msgs[pid] || []).push({ id: S.mc.n, kind, text, day: S.day }); }

PH.reveal = async fid => {
  AUDIO.startMusic('notte');
  await say('carte'); if (!live(fid)) return;
  await waitFor(90, () => S.players.every(p => p.seen || !p.connected && !p.bot), { graceMs: 1200 });
  if (live(fid)) goto('n_inizio');
};

PH.n_inizio = async fid => {
  AUDIO.setNight(true); // notte: sottofondo forte
  S.night++; S.nd = { wolfPicks: {}, chat: [], seerTarget: null, seerResult: null, guardTarget: null, mediumOk: false, senza: {}, wolfDone: {}, assalto: {}, assaltoGo: false };
  AUDIO.startMusic('notte'); AUDIO.sfx('gufo');
  await say('notte'); if (!live(fid)) return;
  await sleep(2500); if (live(fid)) goto(next('n_inizio'));
};

// IL CORVO (Mancave, opzione 'ululato'): una volta a partita, appena i lupi hanno votato e confermato la vittima, gracchiano INSIEME i telefoni di due lupi e di un innocente
function howlNight() {
  const h = S.mc && S.mc.howl;
  if (!mcOpt('ululato') || !h || h.done || S.night < h.night) return false;
  const wolves = shuffle(wolvesAlive()).slice(0, 2), good = alive().filter(p => p.role !== 'lupo');
  if (!wolves.length || !good.length) return false;
  const ring = shuffle([...wolves, rnd(good)]), night = S.night;
  h.done = true; h.told = false; h.n = ring.length; h.w = wolves.length;
  // nella partita di prova coi giocatori finti, ulula anche il tuo telefono, così lo senti
  const who = S.settings.test ? [...new Set([...ring, ...S.players.filter(p => !p.bot)])] : ring;
  AUDIO.nightDip(3500); // il sottofondo si abbassa: il corvo deve sentirsi
  who.forEach(p => { const c = connOf.get(p.id); if (c) net.send(c, { t: 'howl' }); });
  return true;
}
PH.n_lupi = async fid => {
  AUDIO.sfx('ululato');
  await say('lupi'); if (!live(fid)) return;
  botsWolves(fid);
  const agreed = () => { const w = wolvesAlive(); if (!w.length) return true; const picks = w.map(x => S.nd.wolfPicks[x.id]); return picks.every(t => t && t === picks[0]); };
  // con la cassaforte i lupi possono alzarsi a cercare la chiave: la notte finisce quando tutti premono "Fatto" (o finisce il tempo)
  // assalto alla cassaforte: solo se lo scelgono tutti i lupi, una volta a partita. Quella notte finisce quando tutti premono "Fatto"
  const cond = () => agreed() && (!S.nd.assaltoGo || wolvesAlive().every(x => S.nd.wolfDone[x.id]));
  let rang = false;
  const bell = setInterval(() => { if (!live(fid) || S.phase !== 'n_lupi') return clearInterval(bell); if (S.nd.assaltoGo && !rang && S.timer && S.timer.left <= 10000) { rang = true; AUDIO.sfx('campana'); S.nd.back = true; changed(); } }, 250);
  await waitFor(S.settings.chatSec, cond, { graceMs: 2500, tick: true });
  clearInterval(bell);
  if (!live(fid)) return;
  if (S.nd.assaltoGo && !S.mc.safe.open) { S.mc.safe.burned = true; S.mc.safe.night = S.night; } // assalto fallito: la cassaforte si chiude per sempre
  if (howlNight()) { await sleep(2600); if (!live(fid)) return; } // il corvo gracchia appena i lupi hanno confermato
  await say('lupiFine'); if (live(fid)) stacco(next('n_lupi'));
};
const NIGHT_ORDER = ['n_mitomane', 'n_lupi', 'n_veggente', 'n_civetta', 'n_guardia', 'n_medium', 'alba'];
function next(ph) {
  let i = NIGHT_ORDER.indexOf(ph) + 1;
  while (i < NIGHT_ORDER.length - 1) {
    const r = { n_mitomane: 'mitomane', n_lupi: 'lupo', n_veggente: 'veggente', n_civetta: 'civetta', n_guardia: 'guardia', n_medium: 'medium' }[NIGHT_ORDER[i]];
    const late = S.night === 1 && (r === 'medium' || (r === 'guardia' && (S.settings.lateGuard ?? false)));
    const ok = r === 'lupo' || (r === 'mitomane' ? S.night === 2 && S.hadMitomane : hasRole(r));
    if (ok && !late) break; i++;
  }
  return NIGHT_ORDER[i];
}

async function roleStep(fid, role, key, sec, cond) {
  AUDIO.sfx('gufo');
  await say(key); if (!live(fid)) return false;
  const actor = role === 'mitomane' ? S.players.find(p => p.alive && p.wasMito && !p.mitoDone) : roleAlive(role);
  if (!actor || lostPower(role)) { await sleep(14000 + Math.random() * 6000); if (!live(fid)) return false; await say(key + 'Fine'); return live(fid); } // finto: tempo e frasi uguali, nessuno capisce che è morto
  botsRole(fid, role);
  await waitFor(sec, cond, { graceMs: ['veggente', 'medium', 'mitomane'].includes(role) ? 10000 : 4000 }); // qualche secondo per segnarsi tutto sul taccuino
  if (!live(fid)) return false;
  await say(key + 'Fine'); return live(fid);
}
// stacco tra un ruolo e l'altro: solo notte, musica e qualche verso, nessun nome
function stacco(dest) { S.nd.after = dest; goto('n_stacco'); }
PH.n_stacco = async fid => {
  const gap = (S.settings.gapSec ?? 3) * 1000;
  setTimeout(() => { if (live(fid) && !paused) AUDIO.sfx('gufo'); }, Math.max(500, gap / 2 - 500));
  await sleep(gap); if (live(fid)) goto(S.nd.after || 'alba');
};
PH.n_mitomane = async fid => { if (await roleStep(fid, 'mitomane', 'mitomane', 20, () => !!S.nd.mitoTarget)) stacco(next('n_mitomane')); };
PH.n_civetta = async fid => { if (await roleStep(fid, 'civetta', 'civetta', 20, () => !!S.nd.owlTarget)) stacco(next('n_civetta')); };
PH.n_veggente = async fid => { if (await roleStep(fid, 'veggente', 'veggente', 25, () => !!S.nd.seerTarget)) stacco(next('n_veggente')); };
PH.n_guardia = async fid => { if (await roleStep(fid, 'guardia', 'guardia', 20, () => !!S.nd.guardTarget)) stacco(next('n_guardia')); };
PH.n_medium = async fid => { if (await roleStep(fid, 'medium', 'medium', 15, () => S.nd.mediumOk)) stacco('alba'); };

PH.alba = async fid => {
  AUDIO.setNight(false);
  AUDIO.startMusic('giorno'); AUDIO.sfx('campana');
  // chi muore stanotte
  const w = wolvesAlive(), picks = w.map(x => S.nd.wolfPicks[x.id]).filter(Boolean);
  let target = null;
  // i lupi devono essere tutti d'accordo: se no, stanotte non muore nessuno
  if (w.length && picks.length === w.length && picks.every(t => t === picks[0])) target = picks[0];
  S.lastGuard = S.nd.guardTarget || null;
  S.deadTonight = null;
  const shielded = !!(target && MC() && shieldOn(target, false)); // lo scudo della missione salva dai lupi
  const senzaChosen = !!(MC() && senzaAvail() && w.length && w.every(x => S.nd.senza[x.id]));
  S.day++;
  await say('alba'); if (!live(fid)) return;
  const deaths = [];
  if (target && target !== S.nd.guardTarget && !shielded && P(target).role !== 'criceto') deaths.push(target);
  const seen = S.nd.seerTarget && P(S.nd.seerTarget);
  if (seen && seen.alive && seen.role === 'criceto' && !deaths.includes(seen.id)) deaths.push(seen.id);
  S.owlPick = S.nd.owlTarget || null;
  if (deaths.length) {
    for (const d of deaths) { P(d).alive = false; S.deadTonight = d; changed(); AUDIO.sfx('fuoco'); await say('morto', { nome: name(d) }); if (!live(fid)) return; }
  } else await say(target ? 'salvato' : 'nessunaPreda');
  S.nd.chat = []; // la chat dei lupi si cancella all'alba
  if (!live(fid)) return;
  if (MC() && !(await mcDawn(fid, deaths.includes(target) ? target : null, senzaChosen))) return;
  if (checkWin()) return;
  await sleep(1500); if (live(fid)) goto(dayFirst());
};
const dayFirst = () => (MC() && mcOpt('sindaco') && !mayorId() && !S.mc.mayorOff && alive().length > 5) ? 'd_sindaco' : (S.settings.discussSec > 0 ? 'd_discussione' : (MC() ? 'd_voto' : 'd_turni'));
// cose della Mancave che succedono all'alba
async function mcDawn(fid, victim, senzaChosen) {
  const mc = S.mc;
  if (mc.howl && mc.howl.done && !mc.howl.told) { mc.howl.told = true; await say(mc.howl.w >= 2 ? 'ululatoAlba' : 'ululatoAlbaUno'); if (!live(fid)) return false; }
  // la soffiata: un vivo a caso scopre l'ultimo voto del morto. Col "senza tracce" il gufo la annuncia lo stesso, ma non arriva a nessuno
  if (mcOpt('soffiata') && victim && S.night >= 2) {
    if (senzaChosen) { mc.senza.used = true; mc.senza.night = S.night; }
    else {
      const wit = rnd(alive()), lv = mc.lastVotes[victim];
      secret(wit.id, 'soffiata', lv ? `Prima di morire, ${name(victim)} aveva votato ${name(lv)}.` : `${name(victim)}, ieri, non aveva votato nessuno.`);
    }
    AUDIO.sfx('gufo'); await say('soffiata'); if (!live(fid)) return false;
  } else if (mcOpt('soffiata')) { AUDIO.sfx('gufo'); await say(S.night >= 2 ? 'soffiataNiente' : 'soffiataPrima'); if (!live(fid)) return false; } // il gufo ne parla ogni mattina
  // il gufo racconta com'è andato l'assalto alla cassaforte di stanotte (senza dire quale potere è stato spento)
  if (mc.safe && mc.safe.night === S.night && !mc.safe.told) {
    mc.safe.told = true; AUDIO.sfx('gong');
    await say(mc.safe.open ? 'cassaforteAperta' : 'cassaforteFallita'); if (!live(fid)) return false;
  }
  // la chiave della cassaforte passa (in silenzio) a un altro se chi l'aveva è morto
  if (mc.safe && !mc.safe.open && !P(mc.safe.holder).alive) { const g = alive().filter(x => x.role !== 'lupo'); if (g.length) mc.safe.holder = rnd(g).id; }
  // il sindaco
  if (mc.mayor && !P(mc.mayor).alive) { mc.mayor = null; if (alive().length > 5 && !mc.mayorOff) { await say('sindacoMorto'); if (!live(fid)) return false; } }
  if (!mc.mayorOff && alive().length <= 5) { mc.mayorOff = true; if (mc.mayor) { mc.mayor = null; await say('sindacoVia'); if (!live(fid)) return false; } }
  // lo scudo vale fino al voto del giorno dopo, poi sparisce
  if (mc.shield && mc.shield.day < S.day - 1) mc.shield = null;
  // la missione segreta di oggi (anche i lupi possono riceverla)
  mc.mission = null;
  if (mcOpt('scudo') && alive().length >= 3) {
    const cand = alive().filter(x => !mc.hadShield[x.id] && !(mc.shield && mc.shield.pid === x.id));
    if (cand.length) {
      const who = rnd(cand), tgt = rnd(alive().filter(x => x.id !== who.id));
      mc.mission = { pid: who.id, target: tgt.id, day: S.day };
      secret(who.id, 'missione', `Missione segreta di oggi: fai in modo che nessuno voti ${tgt.name} nel voto del villaggio. Se ${tgt.name} prende zero voti, ti guadagni lo scudo: fino a domani non puoi morire, né di notte né al voto.`);
    }
  }
  changed(); return true;
}

PH.d_turni = async fid => {
  AUDIO.setMusicQuiet(true);
  if (MC()) return mcTurni(fid);
  // il giro parte dal vivo subito dopo l'ultimo morto (come nell'originale), così ogni giorno comincia uno diverso
  const all = S.players, al = alive();
  let startIdx = 0;
  const lastDead = S.deadTonight || (S.lastOut && S.lastOut.id);
  if (lastDead) { const k = all.findIndex(p => p.id === lastDead); for (let j = 1; j <= all.length; j++) { const q = all[(k + j) % all.length]; if (q.alive) { startIdx = al.indexOf(q); break; } } }
  else startIdx = (S.day * 3) % al.length;
  const order = al.slice(startIdx).concat(al.slice(0, startIdx)).map(p => p.id);
  S.dd = { order, speaker: null, voting: false, spoke: {}, votes: {}, suspect: {}, voters: {}, shown: {}, log: [], open: true, top: [], bring: {}, ballot: [], bvotes: {}, bshown: {}, revote: false, out: null };
  await say('turni'); if (!live(fid)) return;
  for (const id of order) {
    if (!live(fid)) return;
    if (!P(id).alive) continue;
    const dd = S.dd;
    dd.speaker = id; dd.voting = false; changed();
    await say('turno', { nome: name(id) }); if (!live(fid)) return;
    for (const n of [3, 2, 1]) { S.countdown = n; changed(); AUDIO.sfx('tick'); await sleep(800); if (!live(fid)) return; }
    S.countdown = 0; AUDIO.sfx('via'); changed();
    botOpenVote(fid, id);
    const r = await waitFor(S.settings.turnSec, () => dd.spoke[id], { tick: true, graceMs: 200 });
    if (r === 'abort') return;
    dd.spoke[id] = true;
    // il sospetto diventa voto: confermato dal telefono, oppure a tempo scaduto
    let t = dd.votes[id] || dd.suspect[id] || null;
    if (!t || !P(t).alive) {
      // votare è obbligatorio: si aspetta finché sceglie (dal computer "Avanti" fa scegliere a caso)
      dd.mustVote = id; changed();
      await sayLine(name(id) + ', devi votare qualcuno.'); if (!live(fid)) return;
      botOpenVote(fid, id);
      const rr = await waitFor(0, () => dd.votes[id] || dd.suspect[id], { graceMs: 400 });
      if (rr === 'abort') return;
      t = dd.votes[id] || dd.suspect[id] || rnd(alive().filter(x => x.id !== id)).id;
      dd.mustVote = null;
    }
    if (t && P(t).alive) {
      dd.votes[id] = t; (dd.voters[t] = dd.voters[t] || []).push(id);
      dd.shown[t] = (dd.shown[t] || 0) + 1; changed(); AUDIO.sfx('tamburo');
      await sayLine(name(id) + ' vota ' + name(t) + '.');
    } else { changed(); await sayLine(name(id) + ' non vota nessuno.'); }
    if (!live(fid)) return;
  }
  S.dd.speaker = null;
  // i fantasmi (i morti) votano anche loro, in silenzio, come nell'originale
  const ghosts = S.players.filter(p => !p.alive);
  if ((S.settings.ghostVote ?? true) && ghosts.length && live(fid)) {
    const dd = S.dd; dd.gvotes = {}; dd.ghostVoting = true; changed();
    await sayLine('Adesso votano i fantasmi. In silenzio, sul telefono.'); if (!live(fid)) return;
    ghosts.filter(g => g.bot).forEach(g => botLater(fid, 1500 + Math.random() * 4000, () => act(g.id, { t: 'gvote', target: rnd(alive()).id })));
    await waitFor(S.settings.voteSec, () => ghosts.every(g => dd.gvotes[g.id]), { tick: true });
    if (!live(fid)) return;
    if (!ghosts.every(g => dd.gvotes[g.id])) {
      await sayLine('Manca il voto di qualche fantasma. Votare è obbligatorio.'); if (!live(fid)) return;
      const r = await waitFor(0, () => ghosts.every(g => dd.gvotes[g.id]), { graceMs: 400 });
      if (r === 'abort') return;
      ghosts.forEach(g => { if (!dd.gvotes[g.id]) dd.gvotes[g.id] = rnd(alive()).id; });
    }
    dd.ghostVoting = false; changed();
    for (const g of ghosts) {
      const t = dd.gvotes[g.id]; if (!t || !P(t).alive) continue;
      (dd.voters[t] = dd.voters[t] || []).push(g.id); dd.shown[t] = (dd.shown[t] || 0) + 1; changed(); AUDIO.sfx('tamburo');
      await sayLine('Il fantasma di ' + name(g.id) + ' vota ' + name(t) + '.'); if (!live(fid)) return;
    }
  }
  if (live(fid)) goto('d_lettura');
};
// ---- MANCAVE: elezione del sindaco ----
PH.d_sindaco = async fid => {
  AUDIO.setMusicQuiet(true);
  const mc = S.mc; mc.el = { step: 'cand', cand: {}, votes: {}, options: [] }; changed();
  await say('sindacoCandidature'); if (!live(fid)) return;
  alive().filter(p => p.bot).forEach(p => botLater(fid, 1500 + Math.random() * 5000, () => act(p.id, { t: 'cand', yes: Math.random() < 0.3 })));
  await waitFor(20, () => alive().every(p => p.id in mc.el.cand), { tick: true, graceMs: 800 });
  if (!live(fid)) return;
  let opts = alive().filter(p => mc.el.cand[p.id]).map(p => p.id), winner = null;
  if (opts.length === 1) winner = opts[0];
  else {
    if (!opts.length) { opts = alive().map(p => p.id); await say('sindacoNessuno'); }
    else await say('sindacoCandidati', { lista: listNames(opts) });
    if (!live(fid)) return;
    for (let round = 0; round < 2 && !winner; round++) {
      mc.el.step = 'vote'; mc.el.options = opts; mc.el.votes = {}; changed();
      alive().filter(p => p.bot).forEach(p => botLater(fid, 2000 + Math.random() * 6000, () => { const o = opts.filter(x => x !== p.id); if (o.length) act(p.id, { t: 'mvote', target: rnd(o) }); }));
      await waitFor(S.settings.voteSec, () => alive().every(p => mc.el.votes[p.id] || !opts.some(o => o !== p.id)), { tick: true });
      if (!live(fid)) return;
      if (!(await forceVotes(fid, mc.el.votes, 'mvote', p => opts.filter(o => o !== p.id)))) return; // votare il sindaco è obbligatorio
      const c = {}; Object.values(mc.el.votes).forEach(t => c[t] = (c[t] || 0) + 1);
      const mx = Math.max(0, ...Object.values(c)), top = opts.filter(o => mx > 0 && c[o] === mx);
      if (top.length === 1) winner = top[0];
      else if (round === 0) { if (top.length) opts = top; await say('sindacoPari', { lista: listNames(opts) }); if (!live(fid)) return; }
    }
    if (!winner) { mc.el = null; changed(); await say('sindacoNiente'); if (live(fid)) goto(S.settings.discussSec > 0 ? 'd_discussione' : 'd_voto'); return; }
  }
  mc.mayor = winner; mc.el = null; changed(); AUDIO.sfx('gong');
  await say('sindacoEletto', { nome: name(winner) });
  if (live(fid)) goto(S.settings.discussSec > 0 ? 'd_discussione' : 'd_voto');
};
// ---- MANCAVE: giro di parola (niente voti qui: si vota dopo, in segreto) ----
async function mcTurni(fid) {
  const all = S.players, al = alive();
  let startIdx = 0;
  const lastDead = S.deadTonight || (S.lastOut && S.lastOut.id);
  if (lastDead) { const k = all.findIndex(p => p.id === lastDead); for (let j = 1; j <= all.length; j++) { const q = all[(k + j) % all.length]; if (q.alive) { startIdx = al.indexOf(q); break; } } }
  else startIdx = (S.day * 3) % al.length;
  const order = al.slice(startIdx).concat(al.slice(0, startIdx)).map(p => p.id);
  S.dd = { order, speaker: null, voting: false, spoke: {}, votes: {}, suspect: {}, shown: {}, log: [], open: false, mcTurni: true, top: [], bring: {}, ballot: [], bvotes: {}, bshown: {}, revote: false, out: null };
  await say('turniMC'); if (!live(fid)) return;
  for (const id of order) {
    if (!live(fid)) return;
    if (!P(id).alive) continue;
    const dd = S.dd; dd.speaker = id; changed();
    await say('turno', { nome: name(id) }); if (!live(fid)) return;
    for (const n of [3, 2, 1]) { S.countdown = n; changed(); AUDIO.sfx('tick'); await sleep(800); if (!live(fid)) return; }
    S.countdown = 0; AUDIO.sfx('via'); changed();
    botDone(fid, id);
    const r = await waitFor(S.settings.turnSec, () => dd.spoke[id], { tick: true, graceMs: 200 });
    if (r === 'abort') return;
    dd.spoke[id] = true;
  }
  S.dd.speaker = null; changed();
  if (live(fid)) goto('d_voto');
}
PH.d_discussione = async fid => {
  AUDIO.setMusicQuiet(true);
  await say('discussione'); if (!live(fid)) return;
  await waitFor(S.settings.discussSec, null, { tick: true });
  if (live(fid)) goto(MC() ? 'd_voto' : 'd_turni');
};
PH.d_voto = async fid => {
  AUDIO.setMusicQuiet(false);
  if (MC()) S.dd = { order: [], speaker: null, voting: false, spoke: {}, votes: {}, suspect: {}, shown: {}, log: [], open: false, top: [], bring: {}, ballot: [], bvotes: {}, bshown: {}, revote: false, out: null };
  S.dd.votes = {}; S.dd.shown = {};
  await say(MC() ? 'votoMC' : 'voto'); if (!live(fid)) return;
  if (MC() && (S.settings.ghostVote ?? true) && S.players.some(g => !g.alive)) { await sayLine('Votano anche i fantasmi, in silenzio, dal telefono.'); if (!live(fid)) return; }
  botsVote(fid, 'vote');
  if (MC() && (S.settings.ghostVote ?? true)) S.players.filter(g => !g.alive && g.bot).forEach(g => botLater(fid, 1500 + Math.random() * 5000, () => act(g.id, { t: 'vote', target: rnd(alive()).id })));
  await waitFor(S.settings.voteSec, () => alive().every(p => S.dd.votes[p.id]), { tick: true });
  if (!live(fid)) return;
  if (MC() && !(await forceVotes(fid, S.dd.votes, 'vote', p => alive().filter(x => x.id !== p.id).map(x => x.id)))) return;
  if (live(fid)) goto('d_lettura');
};
PH.d_lettura = async fid => {
  const dd = S.dd;
  if (!dd.open) { await say('lettura'); if (!live(fid)) return; }
  const entries = dd.open ? [] : null;
  const entries2 = shuffle(Object.entries(dd.votes).filter(([v, t]) => (P(v).alive || MC()) && P(t).alive).flatMap(e => weight(e[0]) === 2 ? [e, e] : [e]));
  if (MC()) mcAfterVote();
  for (const [, t] of (entries || entries2)) {
    dd.shown[t] = (dd.shown[t] || 0) + 1; changed(); AUDIO.sfx('tamburo');
    await say('unVoto', { nome: name(t) }); if (!live(fid)) return;
    await sleep(400);
  }
  const c = dd.shown, ids = Object.keys(c);
  if (!ids.length) { await say('nessunVoto'); if (live(fid)) goto('n_inizio'); return; }
  const pick = splitTop(c, ids, 2);
  if (pick.tied.length) { dd.sure = pick.sure; dd.tied = pick.tied; dd.need = pick.need; dd.svotes = {}; dd.sshown = {}; dd.speaker = null; changed(); if (live(fid)) goto('d_spareggio'); return; }
  dd.top = pick.sure; changed();
  if (live(fid)) announceTop(fid);
};
// Mancave, dopo il voto: si ricorda l'ultimo voto di ognuno (per la soffiata) e si controlla la missione dello scudo
function mcAfterVote() {
  const dd = S.dd, mc = S.mc;
  mc.lastVotes = Object.fromEntries(Object.entries(dd.votes).filter(([v]) => P(v).alive));
  const ms = mc.mission;
  if (ms && ms.day === S.day && P(ms.pid).alive) {
    const ok = !Object.values(dd.votes).includes(ms.target);
    if (ok) { mc.shield = { pid: ms.pid, day: S.day }; mc.hadShield[ms.pid] = true; secret(ms.pid, 'scudo', `Missione riuscita: nessuno ha votato ${name(ms.target)}. Hai lo scudo! Stanotte i lupi non possono ucciderti e domani non puoi uscire al voto.`); }
    else secret(ms.pid, 'scudo', `Missione fallita: ${name(ms.target)} ha preso dei voti. Niente scudo, stavolta.`);
  }
  mc.mission = null;
}
// chi va sicuro al ballottaggio e chi è a pari per gli ultimi posti
function splitTop(c, ids, slots) {
  const sorted = ids.slice().sort((a, b) => c[b] - c[a]);
  if (sorted.length <= slots) return { sure: sorted, tied: [], need: 0 };
  const cut = c[sorted[slots - 1]];
  const sure = sorted.filter(id => c[id] > cut), tied = sorted.filter(id => c[id] === cut);
  if (sure.length + tied.length <= slots) return { sure: sure.concat(tied), tied: [], need: 0 };
  return { sure, tied, need: slots - sure.length };
}
async function announceTop(fid) {
  const dd = S.dd; AUDIO.sfx('gong');
  if (dd.top.length === 1) await say('ballottaggioUno', { a: name(dd.top[0]) });
  else if (dd.top.length === 2) await say('ballottaggio', { a: name(dd.top[0]), b: name(dd.top[1]) });
  else await say('ballottaggioTanti', { lista: listNames(dd.top) });
  dd.bring = {}; dd.broughtLine = null;
  const owlT = S.owlPick && P(S.owlPick) && P(S.owlPick).alive && !dd.top.includes(S.owlPick) ? S.owlPick : null;
  S.owlPick = null;
  if (owlT) { dd.top.push(owlT); dd.owlAdded = owlT; changed(); AUDIO.sfx('gufo'); await say('civettaIndica', { nome: name(owlT) }); if (!live(fid)) return; }
  // se ha preso voti uno solo, può portarsi dietro qualcuno al ballottaggio (se no va da solo ed esce)
  if (dd.top.length === 1) { changed(); if (live(fid)) goto('d_porta'); return; }
  dd.ballot = dd.top.slice(); changed();
  if (live(fid)) goto('d_faccia');
}
PH.d_spareggio = async fid => {
  const dd = S.dd; dd.svotes = {}; dd.sshown = {}; dd.svoting = false; // si vota solo dopo che hanno parlato tutti
  await say('spareggio', { lista: listNames(dd.tied), sure: dd.sure.length ? listNames(dd.sure) + (dd.sure.length > 1 ? ' sono già al faccia a faccia. ' : ' è già al faccia a faccia. ') : '' });
  if (!live(fid)) return;
  // prima del votino, ognuno di quelli a pari ha 30 secondi per difendersi
  dd.spoke = {};
  for (const id of dd.tied) {
    if (!live(fid)) return;
    dd.speaker = id; changed();
    await sayLine(name(id) + ', hai trenta secondi per difenderti.'); if (!live(fid)) return;
    for (const n of [3, 2, 1]) { S.countdown = n; changed(); AUDIO.sfx('tick'); await sleep(800); if (!live(fid)) return; }
    S.countdown = 0; AUDIO.sfx('via'); changed();
    botDone(fid, id);
    const r = await waitFor(S.settings.spareSec ?? 30, () => dd.spoke[id], { tick: true, graceMs: 200 });
    if (r === 'abort') return;
    dd.spoke[id] = true;
  }
  dd.speaker = null; changed();
  dd.svoting = true; changed();
  await sayLine('Adesso il ballottaggio: votate chi va al faccia a faccia.'); if (!live(fid)) return;
  botsVote(fid, 'svote');
  await waitFor(S.settings.voteSec, () => alive().every(p => dd.svotes[p.id] || (dd.tied.length === 1)), { tick: true });
  if (!live(fid)) return;
  if (!(await forceVotes(fid, dd.svotes, 'svote', p => dd.tied.filter(x => x !== p.id)))) return;
  for (const [, t] of shuffle(Object.entries(dd.svotes).filter(([v, t]) => P(v).alive && dd.tied.includes(t)).flatMap(e => weight(e[0]) === 2 ? [e, e] : [e]))) {
    dd.sshown[t] = (dd.sshown[t] || 0) + 1; changed(); AUDIO.sfx('tamburo');
    await say('unVoto', { nome: name(t) }); if (!live(fid)) return;
    await sleep(300);
  }
  const ids = dd.tied.slice(); ids.forEach(id => dd.sshown[id] = dd.sshown[id] || 0);
  const pick = splitTop(dd.sshown, ids, dd.need);
  if (pick.tied.length) { dd.top = dd.sure.concat(pick.sure, pick.tied); changed(); await say('spareggioPari', { lista: listNames(pick.tied) }); }
  else dd.top = dd.sure.concat(pick.sure);
  changed();
  if (live(fid)) announceTop(fid);
};
PH.d_porta = async fid => {
  const dd = S.dd; dd.bring = {};
  botsBring(fid);
  await waitFor(S.settings.bringSec, () => dd.top.every(id => id in dd.bring), { tick: true });
  if (!live(fid)) return;
  const set = [...dd.top];
  dd.top.forEach(id => { const b = dd.bring[id]; if (b && !set.includes(b) && P(b).alive) set.push(b); });
  dd.ballot = set; changed();
  const brought = dd.top.filter(id => dd.bring[id] && set.includes(dd.bring[id]));
  dd.broughtLine = brought.length ? brought.map(id => name(id) + ' si porta dietro ' + name(dd.bring[id])).join('. ') + '.' : 'Nessuno si è portato dietro qualcuno.';
  await sayLine(dd.broughtLine);
  if (live(fid)) goto('d_faccia');
};
PH.d_faccia = async fid => {
  AUDIO.setMusicQuiet(true);
  await say('faccia', { lista: listNames(S.dd.ballot) }); if (!live(fid)) return;
  await waitFor(S.settings.faceSec, null, { tick: true });
  if (live(fid)) goto('d_ballvoto');
};
PH.d_ballvoto = async fid => {
  AUDIO.setMusicQuiet(false);
  const dd = S.dd; dd.bvotes = {}; dd.bshown = {};
  if (dd.ballot.length === 1) { dd.out = dd.ballot[0]; return outOrShield(fid); }
  await say('votoBallottaggio'); if (!live(fid)) return;
  if (dd.broughtLine && !dd.revote) { await sayLine('Ricordate: ' + dd.broughtLine); if (!live(fid)) return; }
  botsVote(fid, 'bvote');
  await waitFor(S.settings.voteSec, () => alive().filter(p => !dd.ballot.includes(p.id)).every(p => dd.bvotes[p.id]), { tick: true });
  if (!live(fid)) return;
  if (!(await forceVotes(fid, dd.bvotes, 'bvote', p => dd.ballot.includes(p.id) ? [] : dd.ballot.slice()))) return;
  // lettura uno alla volta
  dd.bvoters = {};
  for (const [v, t] of shuffle(Object.entries(dd.bvotes).filter(([v, t]) => P(v).alive && dd.ballot.includes(t)).flatMap(e => MC() && weight(e[0]) === 2 ? [e, e] : [e]))) {
    dd.bshown[t] = (dd.bshown[t] || 0) + 1; changed(); AUDIO.sfx('tamburo');
    if (MC()) await say('unVoto', { nome: name(t) }); // nella Mancave il voto resta segreto
    else { (dd.bvoters[t] = dd.bvoters[t] || []).push(v); await sayLine(name(v) + ' vota ' + name(t) + '.'); }
    if (!live(fid)) return;
    await sleep(300);
  }
  const c = dd.bshown; const ids = dd.ballot.filter(id => c[id]);
  if (!ids.length) { await say('pareggioFinale'); if (live(fid)) goto('n_inizio'); return; }
  const mx = Math.max(...ids.map(id => c[id])); const tied = ids.filter(id => c[id] === mx);
  if (tied.length > 1) {
    if (!dd.revote) { dd.revote = true; dd.ballot = tied; await say('pareggio', { lista: listNames(tied) }); if (live(fid)) goto('d_ballvoto'); return; }
    await say('pareggioFinale'); if (live(fid)) goto('n_inizio'); return;
  }
  dd.out = tied[0]; changed();
  if (live(fid)) outOrShield(fid);
};
// chi ha lo scudo della missione non può uscire al voto
async function outOrShield(fid) {
  if (MC() && shieldOn(S.dd.out, true)) { AUDIO.sfx('gong'); await say('scudoSalva', { nome: name(S.dd.out) }); if (live(fid)) goto('n_inizio'); return; }
  goto('d_ultima');
}
PH.d_ultima = async fid => {
  const dd = S.dd; dd.spoke = {};
  AUDIO.setMusicQuiet(true);
  await say('esce', { nome: name(dd.out) }); if (!live(fid)) return; // regola vera: chi esce non ha l'ultima parola
  const p = P(dd.out); p.alive = false; S.lastOut = { id: p.id, wolf: p.role === 'lupo' };
  if (MC() && S.mc.safe && !S.mc.safe.open && S.mc.safe.holder === p.id) { const g = alive().filter(x => x.role !== 'lupo'); if (g.length) S.mc.safe.holder = rnd(g).id; }
  changed();
  AUDIO.setMusicQuiet(false); AUDIO.sfx('fuoco');
  await say('addio', { nome: p.name }); if (!live(fid)) return;
  if (checkWin()) return;
  await sleep(1500); if (live(fid)) goto('n_inizio');
};
// chi può proteggere la guardia: se stessa e la stessa persona di ieri solo se gli interruttori lo permettono
function guardOk(x, gid) { return (S.settings.guardSelf || x.id !== gid) && (S.settings.guardSame || x.id !== S.lastGuard); }
function checkWin() {
  const w = wolvesAlive().length, o = alive().length - w;
  let win = w === 0 ? 'villaggio' : w >= o ? 'lupi' : null;
  if (!win) return false;
  if (alive().some(p => p.role === 'criceto')) win = 'criceto';
  S.winner = win; goto('fine'); return true;
  return false;
}
PH.fine = async fid => {
  AUDIO.setNight(false);
  AUDIO.setMusicQuiet(false);
  if (S.winner === 'criceto') { AUDIO.startMusic('giorno'); AUDIO.sfx('festa'); await say('vinceCriceto'); }
  else if (S.winner === 'lupi') { AUDIO.startMusic('notte'); AUDIO.sfx('lupiVincono'); await say('vinconoLupi'); }
  else { AUDIO.startMusic('giorno'); AUDIO.sfx('festa'); await say('vinceVillaggio'); }
  if (!live(fid)) return;
  await say('carteFinali');
  if (live(fid) && MC() && S.mc.senza.used) await sayLine(`Un ultimo segreto: la notte ${S.mc.senza.night} i lupi hanno usato il senza tracce. Quella mattina la soffiata non l'aveva ricevuta nessuno.`);
  if (live(fid) && MC() && S.mc.safe && S.mc.safe.burned) await sayLine(`E la cassaforte: la notte ${S.mc.safe.night} i lupi hanno tentato l'assalto, ma la chiave non l'hanno trovata.`);
  if (live(fid) && MC() && S.mc.safe && S.mc.safe.open) await sayLine(`E la cassaforte: i lupi l'hanno aperta la notte ${S.mc.safe.night}, e da lì ${ROLE_NAME[S.mc.safe.disabled].toLowerCase()} non aveva più il suo potere.`);
};
// chi non ha votato allo scadere: il gufo lo chiama e si aspetta. "Avanti" sul computer fa votare a caso chi manca
async function forceVotes(fid, map, kind, optionsFor) {
  const missing = () => alive().filter(p => !map[p.id] && optionsFor(p).length);
  if (!missing().length) return true;
  await sayLine('Manca il voto di ' + listNames(missing().map(p => p.id)) + '. Votare è obbligatorio.'); if (!live(fid)) return false;
  const r = await waitFor(0, () => !missing().length, { graceMs: 400 });
  if (r === 'abort') return false;
  missing().forEach(p => { map[p.id] = rnd(optionsFor(p)); });
  changed(); return true;
}
function listNames(ids) { const n = ids.map(name); return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0]; }

// ---------------- GIOCATORI FINTI ----------------
const botLater = (fid, ms, fn) => setTimeout(function tick() { if (!live(fid)) return; if (paused) return setTimeout(tick, 500); fn(); }, ms);
function botsWolves(fid) {
  wolvesAlive().filter(p => p.bot).forEach(p => botLater(fid, 3000 + Math.random() * 6000, () => {
    const human = wolvesAlive().find(w => !w.bot && S.nd.wolfPicks[w.id]);
    const opts = alive().filter(x => x.role !== 'lupo');
    const t = human ? S.nd.wolfPicks[human.id] : (Object.values(S.nd.wolfPicks)[0] || (opts.length ? rnd(opts).id : null));
    if (t) act(p.id, { t: 'wolfPick', target: t });
    if (MC() && senzaAvail()) { const h = wolvesAlive().find(w => !w.bot); act(p.id, { t: 'senza', on: h ? !!S.nd.senza[h.id] : Math.random() < 0.3 }); }
    if (MC() && safeAvail() && !S.nd.assaltoGo) { const h = wolvesAlive().find(w => !w.bot); if (!h && S.night >= 2 && Math.random() < 0.15) act(p.id, { t: 'assalto', on: true }); }
    if (MC()) act(p.id, { t: 'wolfDone' });
    if (Math.random() < 0.5) act(p.id, { t: 'chat', text: rnd(['Andiamo su ' + name(t) + '?', 'Per me ' + name(t) + ' è pericoloso', 'Ok, ' + name(t)]) });
  }));
  // se un umano cambia idea, i lupi finti lo seguono
  const iv = setInterval(() => {
    if (!live(fid) || S.phase !== 'n_lupi') return clearInterval(iv);
    const human = wolvesAlive().find(w => !w.bot && S.nd.wolfPicks[w.id]);
    if (human) wolvesAlive().filter(w => w.bot).forEach(w => { if (S.nd.wolfPicks[w.id] !== S.nd.wolfPicks[human.id]) act(w.id, { t: 'wolfPick', target: S.nd.wolfPicks[human.id] }); });
    const ha = wolvesAlive().find(w => !w.bot); if (ha && MC() && safeAvail() && !S.nd.assaltoGo) wolvesAlive().filter(w => w.bot).forEach(w => { if (!!S.nd.assalto[w.id] !== !!S.nd.assalto[ha.id]) act(w.id, { t: 'assalto', on: !!S.nd.assalto[ha.id] }); });
    if (ha && MC() && S.nd.assaltoGo) wolvesAlive().filter(w => w.bot && !S.nd.wolfDone[w.id]).forEach(w => act(w.id, { t: 'wolfDone' }));
    const hs = wolvesAlive().find(w => !w.bot); if (hs && MC() && senzaAvail()) wolvesAlive().filter(w => w.bot).forEach(w => { if (!!S.nd.senza[w.id] !== !!S.nd.senza[hs.id]) act(w.id, { t: 'senza', on: !!S.nd.senza[hs.id] }); });
  }, 1500);
}
function botsRole(fid, role) {
  const p = role === 'mitomane' ? S.players.find(x => x.alive && x.wasMito && !x.mitoDone) : roleAlive(role); if (!p || !p.bot) return;
  if (role === 'mitomane') return botLater(fid, 3000 + Math.random() * 4000, () => act(p.id, { t: 'mitoPick', target: rnd(alive().filter(x => x.id !== p.id)).id }));
  botLater(fid, 3000 + Math.random() * 4000, () => {
    if (role === 'veggente') { const o = alive().filter(x => x.id !== p.id); act(p.id, { t: 'seerPick', target: rnd(o).id }); }
    if (role === 'guardia') { const o = alive().filter(x => guardOk(x, p.id)); if (o.length) act(p.id, { t: 'guardPick', target: rnd(o).id }); }
    if (role === 'medium') act(p.id, { t: 'mediumOk' });
    if (role === 'civetta') { const o = alive().filter(x => x.id !== p.id); act(p.id, { t: 'owlPick', target: rnd(o).id }); }
  });
}
function botDone(fid, id) { const p = P(id); if (p && p.bot) botLater(fid, 2500 + Math.random() * 4000, () => act(id, { t: 'done' })); }
function botsVote(fid, kind) {
  alive().filter(p => p.bot && !(kind === 'bvote' && S.dd.ballot.includes(p.id))).forEach(p => botLater(fid, 2000 + Math.random() * 7000, () => {
    let opts = kind === 'vote' ? alive().filter(x => x.id !== p.id) : (kind === 'svote' ? S.dd.tied : S.dd.ballot).filter(id => id !== p.id).map(P);
    if (p.role === 'lupo') { const good = opts.filter(x => x.role !== 'lupo'); if (good.length) opts = good; }
    if (opts.length) act(p.id, { t: kind, target: rnd(opts).id });
  }));
}
function botOpenVote(fid, id) {
  const p = P(id); if (!p || !p.bot) return;
  botLater(fid, 2500 + Math.random() * 3500, () => {
    let opts = alive().filter(x => x.id !== id);
    if (p.role === 'lupo') { const good = opts.filter(x => x.role !== 'lupo'); if (good.length) opts = good; }
    // a volte si accoda al più votato, come le persone vere
    const lead = Object.entries(S.dd.shown).sort((a, b) => b[1] - a[1])[0];
    const t = lead && Math.random() < 0.4 && lead[0] !== id && P(lead[0]).alive ? lead[0] : rnd(opts).id;
    act(id, { t: 'suspect', target: t });
    botLater(fid, 1500 + Math.random() * 2000, () => act(id, { t: 'vote', target: t }));
  });
}
function botsBring(fid) {
  S.dd.top.filter(id => P(id).bot).forEach(id => botLater(fid, 2000 + Math.random() * 5000, () => {
    const o = alive().filter(x => !S.dd.top.includes(x.id));
    act(id, { t: 'bring', target: Math.random() < 0.5 && o.length ? rnd(o).id : null });
  }));
}

// ---------------- VISTA PER OGNI TELEFONO ----------------
function viewFor(p) {
  const al = alive().map(x => ({ id: x.id, name: x.name, bot: !!x.bot }));
  const v = { t: 'state', game: S.gameId || '', rules: { lateGuard: S.settings.lateGuard ?? false, ghostVote: S.settings.ghostVote ?? true }, phase: S.phase, room: S.room, me: { id: p.id, name: p.name, alive: p.alive, role: p.alive || S.phase === 'fine' ? p.role : null, seen: !!p.seen },
    players: S.players.map(x => ({ id: x.id, name: x.name, alive: x.alive })), timerLeft: S.timer ? Math.max(0, S.timer.left) : null, paused, night: S.night, day: S.day, owl: S.owl };
  const nd = S.nd, dd = S.dd;
  if (S.phase === 'lobby') v.lobby = { names: S.players.map(x => x.name), mancave: S.settings.mode === 'mancave' };
  if (S.mc) {
    const sf = S.mc.safe, nightPh = S.phase.startsWith('n_');
    v.mc = { mayor: mayorId() ? name(mayorId()) : null, iAmMayor: mayorId() === p.id, msgs: S.mc.msgs[p.id] || [],
      key: sf && !sf.open && sf.holder === p.id && p.alive && S.phase === 'n_lupi' && S.nd && S.nd.assaltoGo ? sf.code : null, // la chiave compare solo nella notte dell'assalto, sul telefono appoggiato al tavolo
      lost: p.alive && lostPower(p.role) ? p.role : null };
    const roleOfPh = { n_veggente: 'veggente', n_guardia: 'guardia', n_medium: 'medium' }[S.phase];
    if (roleOfPh && p.alive && p.role === roleOfPh && lostPower(roleOfPh)) v.lost = roleOfPh;
    const el = S.mc.el;
    if (S.phase === 'd_sindaco' && el && p.alive) {
      if (el.step === 'cand') v.cand = { answered: p.id in el.cand, yes: !!el.cand[p.id] };
      if (el.step === 'vote' && el.options.some(o => o !== p.id)) v.mvote = { options: el.options.filter(o => o !== p.id).map(id => ({ id, name: name(id) })), mine: el.votes[p.id] || null };
    }
  }
  if (S.phase === 'n_lupi' && p.alive && p.role === 'lupo') {
    v.wolf = { mates: wolvesAlive().filter(x => x.id !== p.id).map(x => x.name), options: al.filter(x => P(x.id).role !== 'lupo'),
      myPick: nd.wolfPicks[p.id] || null, picks: Object.entries(nd.wolfPicks).filter(([k]) => k !== p.id).map(([k, t]) => ({ who: name(k), target: t })), chat: nd.chat.map(c => ({ from: c.from, me: c.pid === p.id, gufo: c.pid === null, text: c.text })) };
    if (S.mc) {
      v.wolf.mc = true; v.wolf.done = !!nd.wolfDone[p.id]; v.wolf.back = !!nd.back;
      v.wolf.needDone = !!nd.assaltoGo;
      if (senzaAvail()) v.wolf.senza = { mine: !!nd.senza[p.id], others: wolvesAlive().filter(x => x.id !== p.id && nd.senza[x.id]).map(x => x.name), all: wolvesAlive().length };
      else if (mcOpt('senza') && mcOpt('soffiata') && S.mc.senza.used) v.wolf.senzaUsed = true;
      if (mcOpt('cassaforte')) v.wolf.safe = { open: S.mc.safe.open, burned: !!S.mc.safe.burned, go: !!nd.assaltoGo, disabled: S.mc.safe.disabled, roles: safeRoles().map(r => ({ id: r, name: ROLE_NAME[r] })),
        assalto: { mine: !!nd.assalto[p.id], others: wolvesAlive().filter(x => x.id !== p.id && nd.assalto[x.id]).map(x => x.name) } };
    }
  }
  if (p.role === 'massone') v.me.mates = S.players.filter(x => x.role === 'massone' && x.id !== p.id).map(x => x.name);
  if (S.phase === 'n_mitomane' && p.alive && p.wasMito && (!p.mitoDone || nd.mitoTarget)) v.mito = { options: al.filter(x => x.id !== p.id), target: nd.mitoTarget, targetName: nd.mitoTarget ? name(nd.mitoTarget) : null, result: nd.mitoResult || null };
  if (S.phase === 'n_civetta' && p.alive && p.role === 'civetta') v.civetta = { options: al.filter(x => x.id !== p.id), target: nd.owlTarget, targetName: nd.owlTarget ? name(nd.owlTarget) : null };
  if (S.phase === 'n_veggente' && p.alive && p.role === 'veggente' && !lostPower('veggente') && p.id === (roleAlive('veggente') || {}).id) v.seer = { options: al.filter(x => x.id !== p.id), target: nd.seerTarget, result: nd.seerTarget ? nd.seerResult : null, targetName: nd.seerTarget ? name(nd.seerTarget) : null };
  if (S.phase === 'n_guardia' && p.alive && p.role === 'guardia' && !lostPower('guardia')) v.guard = { options: al.filter(x => guardOk(x, p.id)), target: nd.guardTarget, last: S.lastGuard && !S.settings.guardSame ? name(S.lastGuard) : null, self: !!S.settings.guardSelf };
  if (S.phase === 'n_medium' && p.alive && p.role === 'medium' && !lostPower('medium')) v.medium = S.lastOut ? { name: name(S.lastOut.id), wolf: S.lastOut.wolf, used: !!S.nd.mediumOk } : { none: true, used: !!S.nd.mediumOk };
  if (dd) {
    v.speaker = dd.speaker ? { id: dd.speaker, name: name(dd.speaker) } : null; v.voting = !!dd.voting;
    const idx = dd.order ? dd.order.indexOf(dd.speaker) : -1;
    v.nextSpeaker = idx >= 0 ? (dd.order.slice(idx + 1).map(P).find(x => x && x.alive) || {}).name || null : null;
    if (S.phase === 'd_turni' && !dd.mcTurni && dd.speaker === p.id && p.alive && (!dd.spoke[p.id] || dd.mustVote === p.id)) v.turn = { options: al.filter(x => x.id !== p.id), suspect: dd.suspect[p.id] || null, must: dd.mustVote === p.id };
    if (S.phase === 'd_turni' && dd.speaker && dd.suspect) v.suspectOf = dd.suspect[dd.speaker] ? name(dd.suspect[dd.speaker]) : null;
    if (S.phase === 'd_voto' && (p.alive || (S.mc && (S.settings.ghostVote ?? true)))) v.vote = { options: al.filter(x => x.id !== p.id), mine: dd.votes[p.id] || null, ghost: !p.alive };
    if (S.phase === 'd_turni' && dd.mcTurni && dd.speaker === p.id && !dd.spoke[p.id]) v.speak = true;
    if (S.phase === 'd_turni' && dd.ghostVoting && !p.alive) v.gvote = { options: al, mine: dd.gvotes[p.id] || null };
    if (S.phase === 'd_spareggio' && dd.svoting && p.alive) v.svote = { options: dd.tied.filter(id => id !== p.id).map(id => ({ id, name: name(id) })), mine: dd.svotes[p.id] || null, inTie: dd.tied.includes(p.id) };
    if (S.phase === 'd_porta' && dd.top.includes(p.id)) v.bring = { other: listNames(dd.top.filter(x => x !== p.id)) || null, options: al.filter(x => !dd.top.includes(x.id)), done: p.id in dd.bring, mine: dd.bring[p.id] ?? null };
    if (S.phase === 'd_ballvoto' && p.alive && !dd.ballot.includes(p.id)) v.bvote = { options: dd.ballot.filter(id => id !== p.id).map(id => ({ id, name: name(id), note: dd.top.includes(id) ? '' : 'portato da ' + name(dd.top.find(t => dd.bring[t] === id) || '') })), mine: dd.bvotes[p.id] || null, inBallot: dd.ballot.includes(p.id) };
    if (['d_faccia', 'd_porta', 'd_ballvoto'].includes(S.phase)) v.ballot = dd.ballot.length ? dd.ballot.map(name) : dd.top.map(name);
    if (S.phase === 'd_ultima') v.out = { id: dd.out, name: name(dd.out) };
  }
  if (S.phase === 'fine') v.end = { winner: S.winner, roles: S.players.map(x => ({ name: x.name, role: x.role, alive: x.alive })) };
  return v;
}
let bcT = null;
function changed() { save(); if (bcT) return; bcT = setTimeout(() => { bcT = null; broadcast(); render(); }, 60); }
function broadcast() { if (!net) return; for (const [pid, c] of connOf) { const p = P(pid); if (p) net.send(c, viewFor(p)); } }
setInterval(() => { if (S.timer && !paused) broadcastTimer(); }, 1000);
function broadcastTimer() { if (!net) return; for (const [, c] of connOf) net.send(c, { t: 'timer', left: S.timer ? S.timer.left : null }); }

// ---------------- DISEGNO DELLA TV ----------------
function fit() { const s = Math.min(innerWidth / 1280, innerHeight / 720); $('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

const NIGHT_PH = ['lobby', 'reveal', 'n_inizio', 'n_stacco', 'n_mitomane', 'n_civetta', 'n_lupi', 'n_veggente', 'n_guardia', 'n_medium'];
function isNight() { if (S.phase === 'rules') return !!(S.rulesSlide && S.rulesSlide.night); return NIGHT_PH.includes(S.phase) || (S.phase === 'fine' && S.winner === 'lupi'); }
function fmt(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function headerInfo() {
  const t = S.timer ? ' · ' + fmt(S.timer.left) : '';
  const N = 'NOTTE ' + S.night, G = 'GIORNO ' + S.day;
  const m = {
    lobby: ['LUPUS', 'IN ATTESA DEI GIOCATORI', '#F29A3A', '#1A1205'], rules: ['REGOLE', (S.rulesSlide ? S.rulesSlide.step : '') + ' · N = AVANTI · ESC = ESCI', '#F29A3A', '#1A1205'], reveal: ['LE CARTE', 'GUARDATE IL VOSTRO RUOLO' + t, '#F29A3A', '#1A1205'],
    n_inizio: [N, 'BENDE GIÙ', '#F29A3A', '#1A1205'], n_stacco: [N, 'IL VILLAGGIO DORME', '#2A3A6E', '#F4E9C8'], n_lupi: [N, 'I LUPI STANNO SCEGLIENDO' + t, '#F29A3A', '#1A1205'],
    n_veggente: [N, 'LA VEGGENTE GUARDA' + t, '#B58CFF', '#1A0F30'], n_guardia: [N, 'LA GUARDIA PROTEGGE' + t, '#5EA2FF', '#0A1630'],
    n_medium: [N, 'LA MEDIUM ASCOLTA' + t, '#4FD1C5', '#06201E'], n_mitomane: [N, 'IL MITOMANE SCEGLIE' + t, '#E07BD0', '#2A1838'], n_civetta: [N, 'LA CIVETTA INDICA' + t, '#9FC9F0', '#14263A'], alba: [G, "L'ALBA", '#F2C14A', '#1A1205'],
    d_turni: [G, S.mc ? 'GIRO DI PAROLA' : 'SOSPETTI E VOTO A TURNO', '#F2C14A', '#1A1205'], d_sindaco: [G, 'ELEZIONE DEL SINDACO' + t, '#F2C14A', '#1A1205'], d_discussione: [G, 'DISCUSSIONE' + t, '#F2C14A', '#1A1205'],
    d_voto: [G, 'VOTO SEGRETO' + t, '#3FA66B', '#FFFFFF'], d_lettura: [G, 'ECCO I VOTI', '#E2552B', '#FFFFFF'],
    d_spareggio: [G, 'BALLOTTAGGIO' + t, '#E2552B', '#FFFFFF'], d_porta: [G, 'FACCIA A FACCIA' + t, '#D7262B', '#FFFFFF'], d_faccia: [G, 'FACCIA A FACCIA' + t, '#D7262B', '#FFFFFF'],
    d_ballvoto: [G, 'VOTO FINALE' + t, '#D7262B', '#FFFFFF'], d_ultima: [G, 'ESCE', '#D7262B', '#FFFFFF'],
    fine: ['FINE', 'PARTITA FINITA', S.winner === 'lupi' ? '#C8202A' : '#F2C14A', S.winner === 'lupi' ? '#FFFFFF' : '#1A1205']
  };
  return m[S.phase] || ['', '', '#F29A3A', '#000'];
}

function render() {
  const night = isNight();
  $('bgN').classList.toggle('hidden', !night); $('bgD').classList.toggle('hidden', night); $('fireN').classList.toggle('hidden', !night); $('fireD').classList.toggle('hidden', night);
  // intestazione
  const [ti, ba, bb, bf] = headerInfo();
  const al = alive().length, dead = S.players.length - al;
  $('header').innerHTML = S.phase === 'lobby' ? '' : `<span class="h-title">${esc(ti)}</span><span class="h-badge" style="background:${bb};color:${bf}">${esc(ba)}</span><span class="h-count">${al} vivi · ${dead} eliminati</span>`;
  renderFx(night);
  renderPalo();
  renderSafe();
  renderHouses();
  renderChars();
  renderCenter();
  $('countdown').classList.toggle('hidden', !S.countdown);
  if (S.countdown && $('countdown').textContent !== String(S.countdown)) { $('countdown').textContent = S.countdown; $('countdown').style.animation = 'none'; void $('countdown').offsetWidth; $('countdown').style.animation = ''; }
  $('sub').classList.toggle('hidden', !S.owl || S.phase === 'lobby' || S.phase === 'rules');
  $('subText').textContent = S.owl;
  $('sTest').disabled = $('sBots').disabled = S.phase !== 'lobby';
}
setInterval(() => { if (S.timer) { const [ti, ba, bb, bf] = headerInfo(); const b = document.querySelector('.h-badge'); if (b) b.textContent = ba; } renderBadges(); }, 250);

// registro dei voti aperti: chi ha votato chi, in alto nel cielo
const LOG_PH = ['d_turni', 'd_lettura', 'd_spareggio', 'd_porta', 'd_faccia', 'd_ballvoto', 'd_ultima'];
function renderVoteLog() {
  let el = $('votelog');
  if (!el) { el = document.createElement('div'); el.id = 'votelog'; $('stage').appendChild(el); }
  const log = S.dd && S.dd.log;
  if (!log || !log.length || !LOG_PH.includes(S.phase)) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = '';
  const h = '<b>Voti di oggi</b><div>' + log.map(x => `<span>${esc(name(x.from))} <i>→</i> ${esc(name(x.to))}</span>`).join('') + '</div>';
  if (el.innerHTML !== h) el.innerHTML = h;
}
function renderFx(night) {
  let h = '';
  if (S.phase === 'fine' && S.winner === 'lupi') {
    h += `<div style="position:absolute;inset:0;background:rgba(110,8,20,.32)"></div><div style="position:absolute;left:272px;top:40px;width:46px;height:46px;border-radius:50%;background:#C8202A;box-shadow:0 0 40px 16px rgba(220,30,40,.75)"></div>`;
    [[585, 318], [668, 332], [300, 330], [960, 322]].forEach(([x, y]) => h += `<div style="position:absolute;left:${x}px;top:${y}px;display:flex;gap:9px"><i style="width:11px;height:6px;border-radius:50%;background:#FFE14D;box-shadow:0 0 12px 4px rgba(255,210,60,.85)"></i><i style="width:11px;height:6px;border-radius:50%;background:#FFE14D;box-shadow:0 0 12px 4px rgba(255,210,60,.85)"></i></div>`);
  }
  if (S.phase === 'fine' && S.winner === 'villaggio') {
    h += `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(255,200,90,.25) 0%,rgba(255,200,90,0) 60%)"></div>`;
    for (let i = 0; i < 34; i++) h += `<div class="confetti" style="left:${(i * 137) % 1260}px;top:0;width:${6 + (i % 3) * 3}px;height:${10 + (i % 4) * 2}px;background:${['#F2C14A', '#E2552B', '#5EA2FF', '#4FD1C5', '#B58CFF'][i % 5]};animation-duration:${4 + (i % 5)}s;animation-delay:-${(i * 0.37) % 5}s"></div>`;
  }
  const tint = { n_veggente: 'rgba(150,90,255,.4)', n_guardia: 'rgba(80,140,255,.3)', n_medium: 'rgba(79,209,197,.3)' }[S.phase];
  if (tint) h += `<div style="position:absolute;left:240px;top:90px;width:800px;height:420px;border-radius:50%;background:radial-gradient(ellipse at center,${tint} 0%,rgba(0,0,0,0) 70%)"></div>`;
  if ($('fx').dataset.k !== S.phase + S.winner) { $('fx').innerHTML = h; $('fx').dataset.k = S.phase + S.winner; }
}

// il palo con il cartello "Via Mancave": c'è solo nelle partite Mancave
function renderPalo() {
  let el = $('palo');
  if (!el) { el = document.createElement('div'); el.id = 'palo'; el.innerHTML = '<img src="img/palo-via.webp" alt=""><span>VIA<br>MANCAVE</span>'; $('stage').insertBefore(el, $('houses')); }
  el.style.display = S.mc && !['lobby', 'fine', 'rules'].includes(S.phase) ? '' : 'none';
}
// la cassaforte davanti al falò: chiusa, aperta (assalto riuscito) o chiusa con i due gufi guardiani (assalto fallito)
function renderSafe() {
  let el = $('safeBox');
  if (!el) { el = document.createElement('div'); el.id = 'safeBox'; $('stage').insertBefore(el, $('chars')); }
  const sf = S.mc && S.mc.safe, show = sf && !['lobby', 'fine', 'rules'].includes(S.phase);
  // si vede com'è andata solo dalla mattina dopo, quando il gufo lo annuncia
  const state = !show ? '' : (sf.open && sf.told) ? 'aperta' : (sf.burned && sf.told) ? 'guardata' : 'chiusa';
  if (el.dataset.k === state) return; el.dataset.k = state;
  el.style.display = show ? '' : 'none';
  el.innerHTML = !show ? '' : (state === 'guardata' ? '<img class="guard l" src="img/gufo-guardia.webp" alt="">' : '') +
    `<img class="safe ${state}" src="img/cassaforte-${state === 'aperta' ? 'aperta' : 'chiusa'}.webp" alt="">` +
    (state === 'guardata' ? '<img class="guard r" src="img/gufo-guardia.webp" alt="">' : '');
}
let layout = [];
function computeLayout() {
  const names = S.players.map(p => p.id), n = names.length, half = Math.ceil(n / 2);
  // fino a 8 giocatori: disposizione originale. Oltre: una sola fila, case più piccole e più distanziate
  const big = n > 8;
  const [l0, l1, r0, r1] = big ? [80, 515, 770, 1160] : [95, 470, 810, 1150];
  const place = (list, x0, x1) => list.map((id, j) => {
    const k = list.length, x = k === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * j / (k - 1);
    const f = Math.max(0, Math.min(1, (Math.abs(x - 640) - 150) / 420));
    const y = 422 + 70 * Math.pow(f, 1.3);
    let s;
    if (!big) s = 0.92 + 0.22 * f;
    else { const gap = (x1 - x0) / Math.max(1, k - 1); s = Math.min(0.85, gap / 178) * (0.96 + 0.08 * f); }
    return { id, x, y, s };
  });
  if (n <= 12) { layout = [...place(names.slice(0, half), l0, l1), ...place(names.slice(half), r0, r1)]; return; }
  // 13-16 giocatori: due file ben separate (quella davanti più in basso), così nessun cartello viene coperto
  const L = names.slice(0, half), R = names.slice(half);
  const row = (list, x0, x1, y, sc) => list.map((id, j) => ({ id, x: list.length === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * j / (list.length - 1), y, s: sc }));
  const back = a => a.slice(0, 4), front = a => a.slice(4);
  layout = [
    ...row(back(L), 85, 480, 428, 0.66), ...row(front(L), 165, 445, 578, 0.72),
    ...row(back(R), 800, 1160, 428, 0.66), ...row(front(R), 835, 1115, 578, 0.72)
  ];
}
function votesTxt(id, src) {
  const dd = S.dd, list = ((src || dd.voters || {})[id] || []).map(name);
  const n = list.length || dd.shown[id] || 0;
  const who = list.join(', '); // tutti i nomi, senza tagli
  return n + (n === 1 ? ' voto' : ' voti') + (who ? ' · ' + who : '');
}
function houseState(id) {
  if (S.phase === 'rules') { const b = S.rulesSlide && S.rulesSlide.badges && S.rulesSlide.badges[id]; return { badge: b || null, hot: !!(b && b[3]), spot: false, dim: false }; }
  const p = P(id), dd = S.dd, ph = S.phase;
  let badge = null, hot = false, spot = false, dim = false;
  if (ph === 'reveal' && p.seen) badge = ['✓ ha visto', 'rgba(20,16,10,.85)', '#F4E9C8'];
  if (dd) {
    if (ph === 'd_turni' && dd.ghostVoting && !p.alive) badge = dd.gvotes[id] ? ['✓ ha votato', 'rgba(20,16,10,.85)', '#F4E9C8'] : ['il fantasma vota…', 'rgba(20,16,10,.85)', '#B9C2E8'];
    else if (ph === 'd_turni') { const v = dd.shown[id] || 0; const sus = dd.speaker && !dd.spoke[dd.speaker] && dd.suspect[dd.speaker] === id; if (dd.speaker === id) { spot = true; badge = ['PARLA' + (S.timer ? ' · ' + fmt(S.timer.left) : ''), '#F2C14A', '#1A1205']; } else if (sus) { badge = ['SOSPETTATO' + (v ? ' · ' + votesTxt(id) : ''), '#E2552B', '#fff']; hot = true; } else if (v) badge = [votesTxt(id), '#F29A3A', '#1A1205']; else if (!dd.spoke[id]) dim = true; }
    if (ph === 'd_voto' && p.alive) badge = dd.votes[id] ? ['✓ votato', '#3FA66B', '#fff'] : ['sta votando…', 'rgba(20,16,10,.85)', '#F4E9C8'];
    if (ph === 'd_voto' && !p.alive && (S.settings.ghostVote ?? true)) badge = dd.votes[id] ? ['✓ il fantasma ha votato', 'rgba(20,16,10,.85)', '#B9C2E8'] : ['il fantasma vota…', 'rgba(20,16,10,.85)', '#B9C2E8'];
    if (ph === 'd_spareggio' && dd.speaker) { if (dd.speaker === id) { spot = true; badge = ['SI DIFENDE' + (S.timer ? ' · ' + fmt(S.timer.left) : ''), '#F2C14A', '#1A1205']; } else if (dd.tied.includes(id)) { badge = ['BALLOTTAGGIO', '#E2552B', '#fff']; hot = true; } else if (dd.sure.includes(id)) badge = ['FACCIA A FACCIA', '#D7262B', '#fff']; else dim = true; }
    else if (ph === 'd_spareggio') {
      if (dd.sure.includes(id)) badge = ['FACCIA A FACCIA', '#D7262B', '#fff'];
      else if (dd.tied.includes(id)) { const b = dd.sshown[id] || 0; badge = b ? [b + (b === 1 ? ' voto' : ' voti'), '#F29A3A', '#1A1205'] : ['BALLOTTAGGIO', '#E2552B', '#fff']; hot = true; }
      else if (p.alive) { dim = true; badge = dd.svotes[id] ? ['✓ votato', '#3FA66B', '#fff'] : null; }
    }
    const inBal = ['d_porta', 'd_faccia', 'd_ballvoto', 'd_ultima'].includes(ph);
    if (ph === 'd_lettura' || inBal) {
      const v = dd.shown[id] || 0, top = dd.top.includes(id), brought = dd.ballot.includes(id) && !top;
      if (ph === 'd_lettura' && v) badge = [dd.voters ? votesTxt(id) : v + (v === 1 ? ' voto' : ' voti'), top ? '#D7262B' : '#F29A3A', top ? '#fff' : '#1A1205'];
      if (inBal && ph !== 'd_ballvoto' && ph !== 'd_ultima') {
        if (top) badge = [v + (v === 1 ? ' voto' : ' voti') + ' · FACCIA A FACCIA', '#D7262B', '#fff'];
        else if (brought) { const by = dd.top.find(t => dd.bring[t] === id); badge = ['portato da ' + name(by), 'rgba(20,16,10,.85)', '#FFB8A0']; }
        else if (p.alive) dim = true;
        hot = top || brought;
      }
      if (ph === 'd_ballvoto') {
        if (dd.ballot.includes(id)) { const b = dd.bshown[id] || 0; const by = dd.top.find(t => dd.bring[t] === id); badge = b ? [S.mc ? b + (b === 1 ? ' voto' : ' voti') : votesTxt(id, dd.bvoters), '#F29A3A', '#1A1205'] : [by && !dd.top.includes(id) ? 'portato da ' + name(by) : 'al faccia a faccia', '#D7262B', '#fff']; hot = true; }
        else if (p.alive) { dim = true; badge = dd.bvotes[id] ? ['✓ votato', '#3FA66B', '#fff'] : null; }
      }
      if (ph === 'd_ultima') { if (dd.out === id) { badge = ['ESCE', '#D7262B', '#fff']; hot = true; } else if (p.alive) dim = true; }
    }
  }
  if (S.mc && ph === 'd_sindaco' && S.mc.el && p.alive) {
    const el = S.mc.el;
    if (el.step === 'cand') badge = el.cand[id] ? ['CANDIDATO', '#F2C14A', '#1A1205'] : (id in el.cand ? ['✓', 'rgba(20,16,10,.85)', '#F4E9C8'] : null);
    else if (el.options.includes(id)) { badge = ['CANDIDATO', '#F2C14A', '#1A1205']; hot = false; spot = true; } else dim = true;
  }
  if (S.mc && id === mayorId()) { if (!badge) badge = ['🎖 SINDACO', '#F2C14A', '#1A1205']; else badge = [badge[0], badge[1], badge[2], badge[3], '🎖 SINDACO']; } // la fascia del sindaco resta sempre visibile
  return { badge, hot, spot, dim };
}
let housesKey = '';
function renderHouses() {
  if (S.phase === 'lobby' || S.phase === 'fine') { $('houses').innerHTML = ''; housesKey = ''; return; }
  computeLayout();
  const night = isNight();
  let h = '';
  layout.forEach(({ id, x, y, s }) => {
    const p = P(id), st = houseState(id);
    const hh = Math.round(175 * s), w = Math.round(hh * .96), sw = Math.round(Math.max(56, 108 * s)), sh = Math.round(sw * .95);
    const fs = p.name.length > 7 ? Math.round(sw * .15) : p.name.length > 5 ? Math.round(sw * .17) : Math.round(sw * .2);
    const sx = Math.round((w - sw) / 2), sy = Math.round(hh - sh * .3), ty = Math.round(sh * .2);
    const filt = night ? 'brightness(1.12) saturate(1.1) drop-shadow(0 0 6px rgba(255,180,90,.7)) drop-shadow(0 10px 12px rgba(0,0,0,.5))' : 'brightness(1.15) saturate(1.1) drop-shadow(0 0 4px rgba(255,200,120,.5)) drop-shadow(0 10px 12px rgba(0,0,0,.35))';
    h += `<div class="house" style="left:${Math.round(x - w / 2)}px;top:${Math.round(y - hh)}px;width:${w}px;height:${hh + Math.round(sh * .75)}px;z-index:${Math.round(y) + 10};opacity:${st.dim ? .7 : 1}">`;
    if (st.spot) h += `<div class="glow" style="left:-35%;right:-35%;top:-25%;height:${Math.round(hh * 1.5)}px;background:radial-gradient(ellipse at center,rgba(255,230,150,.75) 0%,rgba(255,210,110,.3) 45%,rgba(255,210,110,0) 72%)"></div>`;
    if (st.hot) h += `<div class="glow" style="left:-30%;right:-30%;top:0;height:${hh}px;background:radial-gradient(ellipse at center,rgba(230,40,30,.75) 0%,rgba(230,40,30,.3) 45%,rgba(230,40,30,0) 72%)"></div>`;
    h += `<div class="shadow" style="top:${hh - 12}px"></div>`;
    if (p.alive) {
      h += `<div class="smoke" style="left:${Math.round(w * .66)}px;top:${Math.round(-hh * .06)}px;width:16px;height:16px;background:rgba(220,220,230,.35)"></div>`;
      h += `<img class="h" src="img/casa-dipinta.webp" style="width:${w}px;height:${hh}px;filter:${filt}" alt="">`;
    } else {
      h += `<div class="smoke" style="left:36%;top:${Math.round(-hh * .1)}px;width:${Math.round(w * .3)}px;height:${Math.round(w * .3)}px;background:rgba(20,16,16,.7)"></div><div class="smoke" style="left:31%;top:${Math.round(-hh * .3)}px;width:${Math.round(w * .38)}px;height:${Math.round(w * .38)}px;background:rgba(25,20,20,.5);animation-delay:1.2s"></div>`;
      h += `<img class="h" src="img/casa-distrutta-dipinta.webp" style="width:${w}px;height:${hh}px;filter:brightness(.55) saturate(.6) drop-shadow(0 0 16px rgba(255,80,20,.9))" alt=""><div class="flame" style="top:${Math.round(hh * .7)}px"></div>`;
    }
    h += `<div class="sign ${p.alive ? '' : 'dead'}" style="left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px"><img src="img/${p.alive ? 'cartello-v3' : 'cartello-rotto-v3'}.webp" alt=""><span style="top:${ty}px;font-size:${fs}px">${esc(p.name)}</span>${p.alive ? '' : `<i style="top:${Math.round(ty + fs * .62)}px"></i>`}</div>`;
    h += `</div>`;
  });
  if (h !== housesKey) { $('houses').innerHTML = h; housesKey = h; }
}
function wrapNames(txt, max) {
  const out = []; let cur = '';
  txt.split(', ').forEach((n, i, a) => { const piece = n + (i < a.length - 1 ? ',' : ''); if (cur && (cur + ' ' + piece).length > max) { out.push(cur); cur = piece; } else cur = cur ? cur + ' ' + piece : piece; });
  if (cur) out.push(cur); return out;
}
function renderBadges() {
  if (S.phase === 'lobby' || S.phase === 'fine') { $('badges').innerHTML = ''; return; }
  computeLayout();
  const big = ['d_lettura', 'd_ballvoto', 'd_spareggio'].includes(S.phase);
  const items = [];
  layout.forEach(({ id, x, y, s }) => {
    const st = houseState(id); if (!st.badge) return;
    const fs = big ? 21 : 16, parts = st.badge[0].split(' · '), isVote = /\d+ vot[oi]$/.test(parts[0]) || parts[0] === 'SOSPETTATO';
    const head = (st.badge[4] ? st.badge[4] + ' · ' : '') + (isVote ? parts[0] : st.badge[0]), names = isVote ? parts.slice(1).join(' · ') : '';
    // le "nuvolette" coi nomi vanno su più righe se sono tanti, e hanno la punta verso la casa
    const lines = names ? wrapNames(names, 22) : [];
    const w = Math.max(head.length * fs * 0.6, ...lines.map(l => l.length * 15 * 0.56)) + 26;
    const hgt = 30 + lines.length * 19;
    const cx = Math.max(w / 2 + 6, Math.min(1274 - w / 2, x));
    items.push({ x: cx, hx: x, w, hgt, top: Math.round(y - 175 * s - 22 - lines.length * 19), fs, b: st.badge, head, lines });
  });
  items.sort((a, b) => a.x - b.x);
  const placed = [];
  items.forEach(it => {
    let guard = 0;
    while (guard++ < 5 && placed.some(q => Math.abs(q.x - it.x) < (q.w + it.w) / 2 + 4 && it.top < q.top + q.hgt + 4 && q.top < it.top + it.hgt + 4)) it.top -= 30;
    placed.push(it);
  });
  const h = placed.map(it => `<span class="badge${it.lines.length ? ' vote' : ''}" style="left:${Math.round(it.x)}px;top:${it.top}px;background:${it.b[1]};color:${it.b[2]};font-size:${it.fs}px;--tail:${Math.round(it.hx - it.x)}px;--bg:${it.b[1]}">${esc(it.head)}${it.lines.map(l => `<small>${esc(l)}</small>`).join('')}</span>`).join('');
  if ($('badges').innerHTML !== h) $('badges').innerHTML = h;
}
function renderChars() {
  let c = [];
  const glow = col => `radial-gradient(ellipse at center,${col} 0%,rgba(0,0,0,0) 68%)`;
  if (S.phase === 'n_lupi') {
    c.push({ img: IMG.lupo, x: 470, y: 205, w: 150, h: 230, z: 400, g: glow('rgba(255,200,60,.35)') });
    if (wolvesAlive().length > 1) c.push({ img: IMG.lupo, x: 680, y: 200, w: 150, h: 230, z: 400, g: glow('rgba(255,200,60,.35)') });
  }
  // gli altri personaggi stanno in piedi DIETRO al falò, come i lupi (i piedi sul bordo dietro, la cassaforte resta libera)
  const back = (img, w, h, col) => { const k = 235 / h; c.push({ img, x: Math.round(640 - w * k / 2), y: 440 - 235, w: Math.round(w * k), h: 235, z: 400, g: glow(col) }); };
  if (S.phase === 'n_veggente') back(IMG.veggente, 170, 280, 'rgba(180,110,255,.7)');
  if (S.phase === 'n_guardia') back(IMG.guardia, 190, 280, 'rgba(94,162,255,.65)');
  if (S.phase === 'n_mitomane') back(IMG.mitomane, 150, 290, 'rgba(224,123,208,.6)');
  if (S.phase === 'n_civetta') back(IMG.civetta, 130, 300, 'rgba(159,201,240,.6)');
  if (S.phase === 'n_medium') back(IMG.medium, 170, 280, 'rgba(79,209,197,.65)');
  const h = c.map(o => `<div class="char" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;z-index:${o.z}"><div class="aura" style="background:${o.g}"></div><img src="${o.img}" style="width:${o.w}px;height:${o.h}px;object-fit:contain" alt=""></div>`).join('');
  if ($('chars').dataset.k !== S.phase) { $('chars').innerHTML = h; $('chars').dataset.k = S.phase; }
}
function renderCenter() {
  let h = '', key = S.phase;
  if (S.phase === 'lobby') {
    const url = playUrl();
    key += S.players.map(p => p.name).join() + S.settings.test + S.settings.bots + S.settings.mode;
    const humans = S.players.filter(p => !p.bot).length, total = S.players.length + (S.settings.test ? S.settings.bots : 0);
    h = `<div class="lobby"><div class="qr" id="qr"></div><div style="flex:1">
      <h1>LUPUS DELLA MANCAVE</h1>
      <p>Inquadra il codice col telefono e scrivi il tuo nome.</p>
      <p class="mode">Versione: <b>MANCAVE</b> <a class="modeLink" href="index.html">Passa alla Classica</a></p>
      <p style="margin-top:6px;font-size:15px;color:#9AA3C7">Oppure apri <b>${esc(url.replace(/^https?:\/\//, ''))}</b> · stanza <span class="code">${esc(S.room)}</span></p>
      <div class="names">${S.players.filter(p => !p.bot).map(p => `<span>${esc(p.name)}<button class="kick" data-kick="${p.id}" title="Togli dalla partita">✕</button></span>`).join('') || '<span style="opacity:.5;border-style:dashed">nessuno ancora…</span>'}${S.settings.test ? `<span class="bot">+ ${S.settings.bots} giocatori finti</span>` : ''}</div>
      <button id="bStart" ${total >= 4 ? '' : 'disabled'}>Inizia la partita</button> <button id="bRules" class="ghost">Spiega le regole</button>${total < 4 ? '<span style="margin-left:12px;color:#9AA3C7">servono almeno 4 giocatori</span>' : ''}${S.settings.test ? '<span class="test">PARTITA DI PROVA</span>' : ''}
    </div></div>`;
  }
  if (S.phase === 'rules' && S.rulesSlide) {
    const sl = S.rulesSlide; key += sl.step + sl.title;
    h = `<div class="rulesBox"><button id="bExitRules" class="exitRules">✕ Esci dalla spiegazione</button><div class="rStep">${esc(sl.step)}</div><h2>${esc(sl.title)}</h2>${sl.imgs && sl.imgs.length ? `<div class="rImgs">${sl.imgs.map(r => `<div><img src="${IMG[r]}" alt=""><span style="color:${ROLE_COL[r][1]}">${ROLE_NAME[r]}</span></div>`).join('')}</div>` : ''}<ul>${sl.text.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  }
  if (S.phase === 'fine') {
    key += S.winner + S.players.map(p => p.name + p.alive).join();
    // tutte le carte devono stare tra il titolo e le scritte del gufo: righe e misure calcolate sul numero di giocatori
    const n = S.players.length, cols = n <= 8 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
    const cw = Math.min(118, Math.floor((1120 - 10 * (cols - 1)) / cols)), ch = rows === 1 ? 200 : 168, ih = rows === 1 ? 110 : 84;
    const top = rows === 1 ? 290 : 225;
    h = `<div class="endTitle" style="top:${rows === 1 ? 150 : 110}px;color:${S.winner === 'lupi' ? '#FF5A5A' : '#FFD66B'}">${S.winner === 'lupi' ? 'VINCONO I LUPI' : S.winner === 'criceto' ? 'VINCE IL CRICETO MANNARO' : 'VINCE IL VILLAGGIO'}</div><div class="cards" style="top:${top}px;grid-template-columns:repeat(${cols},${cw}px)">` +
      S.players.map(p => `<div class="card" style="width:${cw}px;height:${ch}px;background:${ROLE_COL[p.role][0]};border-color:${ROLE_COL[p.role][1]};opacity:${p.alive ? 1 : .55}"><img src="${IMG[p.role]}" style="height:${ih}px" alt=""><b style="font-size:${cw < 100 ? 11 : 13}px">${ROLE_NAME[p.role]}</b><span>${esc(p.name)}</span></div>`).join('') + `</div>`;
  }
  if ($('center').dataset.k !== key) {
    $('center').innerHTML = h; $('center').dataset.k = key;
    const xr = $('bExitRules'); if (xr) xr.onclick = endRules;
    if (S.phase === 'lobby') { drawQR(); const b = $('bStart'); if (b) b.onclick = startGame; const r = $('bRules'); if (r) r.onclick = startRules; document.querySelectorAll('[data-kick]').forEach(k => k.onclick = () => kick(k.dataset.kick));  }
  }
}
function playUrl() { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'mancave-play.html?r=' + S.room; }
function drawQR() {
  const el = $('qr'); if (!el) return;
  const q = qrcode(0, 'M'); q.addData(playUrl()); q.make();
  el.innerHTML = q.createImgTag(8, 0);
}

// ---------------- AVVIO PARTITA / CONTROLLI ----------------
function startGame() {
  AUDIO.init();
  S.players = S.players.filter(p => !p.bot && (p.connected !== false));
  if (S.settings.test) { const used = new Set(S.players.map(p => p.name.toLowerCase())); BOT_NAMES.filter(n => !used.has(n.toLowerCase())).slice(0, S.settings.bots).forEach(n => S.players.push({ id: 'b' + Math.random().toString(36).slice(2, 8), name: n, bot: true, alive: true, connected: true })); }
  if (S.players.length < 4) return;
  S.players = shuffle(S.players);
  S.gameId = Date.now().toString(36); // ogni partita ha il suo taccuino, che riparte vuoto
  assignRoles(); S.dd = null; S.nd = null;
  goto('reveal');
}
// ---------------- SPIEGAZIONE DELLE REGOLE (sulla TV, raccontata dal gufo) ----------------
const DEMO = ['Marco', 'Sara', 'Luca', 'Giulia', 'Pietro', 'Anna', 'Paolo', 'Chiara'];
function rulesSlides() {
  const st = S.settings, B = (txt, bg, fg, hot) => [txt, bg, fg, hot];
  const lg = st.lateGuard ?? false, gv = st.ghostVote ?? true;
  const pl = DEMO.map((n, i) => ({ id: 'demo' + i, name: n, alive: true }));
  const opts = ids => ids.map(i => ({ id: 'demo' + i, name: DEMO[i] }));
  const ph = (phase, over = {}, extra = {}) => ({ state: { t: 'state', phase, rules: { lateGuard: lg, ghostVote: gv }, room: 'DEMO', night: 1, day: 1, owl: '', timerLeft: null, players: pl,
    ...over, mc: { msgs: [], mayor: null, ...(over.mc || {}) }, me: { id: 'demo0', name: 'Marco', alive: true, role: 'contadino', seen: false, ...(over.me || {}) } }, ...extra });
  const card = (role, more = {}) => ph('reveal', { me: { role, ...more } }, { flipped: true });
  const on = k => !!st[k], msg = (kind, text, day = 2) => ({ mc: { msgs: [{ id: 1, kind, text, day }] } });
  const sl = [
    { title: 'Benvenuti nella Mancave', night: true, phone: { join: 'Marco' },
      text: ['Niente narratore: guido io, il gufo, e giocate tutti.', 'Questa è la <b>versione Mancave</b>: voto segreto, PIN sul telefono, taccuino e qualche sorpresa in più.', 'Sulla TV seguite la storia, il telefono è la vostra carta e il vostro voto.'],
      say: 'Buonasera, miei cari amici. Io sono il gufo, e stasera guido io la partita. Questa è la versione Mancave: il voto è segreto, il telefono ha un PIN, c\'è il taccuino, e qualche sorpresa in più. Sulla televisione seguite la storia del villaggio. Il telefono è la vostra carta e il vostro voto. Ascoltatemi bene.' },
    { title: 'Come si entra', night: true, phone: ph('lobby', { lobby: { names: DEMO.slice(0, 6) } }),
      text: ['Inquadrate il codice QR sulla TV con la fotocamera.', 'Scrivete il vostro nome: comparirà sul cartello della vostra casa.', 'Tenete il telefono acceso: se si spegne, riaprite la pagina e rientrate da soli.', 'Chi organizza preme «Inizia» sul computer.'],
      say: 'Per entrare, inquadrate il codice sulla televisione con la fotocamera del telefono, e scrivete il vostro nome: comparirà sul cartello della vostra casa. Se il telefono si spegne, riaprite la pagina e rientrate da soli. Quando ci siete tutti, chi organizza preme Inizia sul computer.' },
    { title: 'Due squadre', night: false, imgs: ['lupo', 'contadino'], phone: card('contadino'),
      text: ['<b>I lupi</b>: pochi, si conoscono tra loro e di notte uccidono.', '<b>Il villaggio</b>: tutti gli altri, e non sa chi sono i lupi.', 'Il villaggio vince se caccia tutti i lupi.', 'I lupi vincono quando sono tanti quanti gli altri.'],
      say: 'Nel villaggio ci sono due squadre. I lupi sono pochi, si conoscono tra loro e di notte uccidono. Il villaggio sono tutti gli altri, e non sa chi sono i lupi. Il villaggio vince se caccia tutti i lupi. I lupi vincono quando diventano tanti quanti gli altri.' },
    { title: 'La tua carta, sul telefono', night: true, phone: card('veggente'),
      text: ['A inizio partita sul telefono c\'è una carta coperta: <b>toccala</b> per girarla, di nascosto.', 'Sulla carta c\'è scritto cosa fai e quando. Poi premi <b>«Ho visto, nascondi»</b>.', 'Per rivederla tocca <b>«🃏 La mia carta e i segreti»</b>: serve il PIN.', 'Non mostratela mai a nessuno. Mentire sul vostro ruolo è permesso.'],
      say: 'All\'inizio, sul telefono, vedrete una carta coperta. Toccatela per girarla, di nascosto, e leggete cosa fa il vostro personaggio. Poi premete: ho visto, nascondi. Per rivederla c\'è il tasto: la mia carta e i segreti. Ma serve il PIN. Non mostratela mai a nessuno, e sul vostro ruolo mentite quanto volete.' },
    { title: 'Il tuo PIN', night: true, phone: ph('reveal', { me: { role: 'contadino', seen: true } }),
      text: ['Dopo la carta scegli un <b>PIN di quattro cifre</b>. Non dirlo a nessuno.', 'Quando scende la notte il telefono <b>si blocca da solo</b>.', 'La mattina compare «Buongiorno!»: metti il PIN e il telefono resta aperto tutto il giorno.', 'Se lo dimentichi, tocca «Ho dimenticato il PIN» e ne scegli uno nuovo.'],
      say: 'Dopo la carta, scegliete un PIN di quattro cifre, e non ditelo a nessuno. Quando scende la notte, il telefono si blocca da solo. La mattina vi dice buongiorno: mettete il PIN, e il telefono resta aperto per tutto il giorno. Se lo dimenticate, toccate: ho dimenticato il PIN, e ne scegliete uno nuovo.' },
    { title: 'La notte: bende giù', night: true, phone: ph('n_stacco'),
      text: ['Quando scende la notte, tutti mettono la benda.', 'Il telefono <b>resta acceso, appoggiato sul tavolo</b> davanti a voi: niente risparmio energetico.', 'Quando chiamo il vostro ruolo, togliete la benda, fate la mossa sul telefono e rimettetela.', 'Tra un ruolo e l\'altro c\'è qualche secondo di musica, così nessuno capisce chi si è mosso.'],
      say: 'Quando scende la notte, tutti mettono la benda. Il telefono resta acceso, appoggiato sul tavolo davanti a voi: togliete il risparmio energetico. Quando chiamo il vostro ruolo, togliete la benda, fate la mossa sul telefono e rimettetela subito. Tra un ruolo e l\'altro c\'è qualche secondo di musica, così nessuno capisce chi si è mosso.' },
    { title: 'I lupi e la loro chat', night: true, imgs: ['lupo'], phone: ph('n_lupi', { me: { role: 'lupo' }, wolf: { mates: ['Paolo'], options: opts([1, 2, 3, 4, 5, 7]), myPick: 'demo2', picks: [{ who: 'Paolo', target: 'demo2' }], chat: [{ from: 'Paolo', me: false, text: 'Andiamo su Luca? Parla troppo.' }, { from: 'Marco', me: true, text: 'Ok, Luca.' }] } }, { wsel: 'demo2' }),
      text: ['I lupi si svegliano insieme e sul telefono hanno una <b>chat segreta</b>, solo tra loro.', 'Scrivono per mettersi d\'accordo, poi toccano un nome e premono <b>«Conferma»</b>.', 'Devono confermare <b>tutti lo stesso nome</b> entro il tempo: se no, quella notte non muore nessuno.', 'All\'alba la chat si cancella.'],
      say: 'I lupi si svegliano insieme. Sul telefono hanno una chat segreta, solo tra loro: scrivono per mettersi d\'accordo, poi toccano un nome e premono conferma. Attenzione: devono confermare tutti lo stesso nome prima che finisca il tempo, altrimenti quella notte non muore nessuno. All\'alba la chat si cancella.' },
    { title: 'La veggente', night: true, imgs: ['veggente'], phone: ph('n_veggente', { me: { role: 'veggente' }, seer: { options: [], target: 'demo6', result: true, targetName: 'Paolo' } }),
      text: ['Ogni notte, dalla prima, tocca un nome.', 'Il telefono le dice subito se quella persona <b>è un lupo</b> oppure no.', 'Di giorno decide lei se dirlo, quando e come.'],
      say: 'La veggente, ogni notte, tocca un nome sul telefono, e il telefono le dice subito se quella persona è un lupo oppure no. Di giorno decide lei se dirlo, e come.' },
    { title: 'La guardia', night: true, imgs: ['guardia'], phone: ph('n_guardia', { night: 2, me: { role: 'guardia' }, guard: { options: opts([0, 2, 3, 4, 5, 6, 7]).filter(o => o.id !== 'demo0'), target: null, last: 'Sara' } }, { sel: 'demo3' }),
      text: [`Ogni notte, ${lg ? 'dalla seconda' : 'dalla prima'}, tocca il nome di chi vuole proteggere e preme <b>«Proteggi»</b>.`, 'Se i lupi scelgono proprio lui, quella notte non muore nessuno.', st.guardSelf && st.guardSame ? 'Può proteggere anche se stessa, e anche la stessa persona più notti di fila.' : st.guardSelf ? 'Può proteggere anche se stessa, ma non la stessa persona due notti di fila.' : st.guardSame ? 'Non può proteggere se stessa, ma può proteggere la stessa persona più notti di fila.' : 'Non può proteggere se stessa, né la stessa persona due notti di fila.'],
      say: `La guardia, ${lg ? 'dalla seconda notte' : 'ogni notte'}, tocca il nome di chi vuole proteggere. Se i lupi scelgono proprio quella persona, non muore nessuno. ${st.guardSelf && st.guardSame ? 'Può proteggere anche se stessa, e anche la stessa persona più notti di fila.' : st.guardSelf ? 'Può proteggere anche se stessa, ma non la stessa persona due notti di fila.' : st.guardSame ? 'Non può proteggere se stessa, ma può proteggere la stessa persona più notti di fila.' : 'Non può proteggere se stessa, né la stessa persona due notti di fila.'}` },
    { title: 'La medium', night: true, imgs: ['medium'], phone: ph('n_medium', { night: 2, me: { role: 'medium' }, medium: { name: 'Pietro', wolf: false } }),
      text: ['Dalla seconda notte, il telefono le dice se l\'ultimo cacciato col voto <b>era un lupo</b>.', 'Preme «Ho visto» e rimette la benda.', 'Chiamo ogni ruolo anche se è morto: aspetto lo stesso, così nessuno capisce chi c\'è ancora.'],
      say: 'La medium, dalla seconda notte, scopre sul telefono se l\'ultimo cacciato dal villaggio era un lupo. Ricordate: chiamo tutti i ruoli anche quando sono morti, e aspetto lo stesso, così nessuno capisce chi c\'è ancora.' },
    { title: "L'alba", night: false, scene: { dead: [4] }, phone: ph('alba', { day: 1 }),
      text: ['Suona la campana: tutti via le bende.', 'Vi dico chi è morto: la sua casa brucia e il cartello si spezza.', 'Chi muore diventa un <b>fantasma</b>: sul telefono non vede più niente e non può più parlare.', 'Se nessuno è morto, non vi dico perché.'],
      say: 'All\'alba suona la campana e vi togliete le bende. Vi dico chi è morto: la sua casa brucia. Chi muore diventa un fantasma: non può più parlare, e sul telefono non vede più la sua carta. Se stanotte non è morto nessuno, non vi dirò mai perché.' },
    ...(on('mcSindaco') ? [{ title: 'Il sindaco', night: false, scene: { dead: [4], badges: { 3: B('🎖 SINDACO', '#F2C14A', '#1A1205', 1) } }, phone: ph('d_sindaco', { cand: { answered: false } }),
      text: ['Il primo giorno, dopo l\'alba, si elegge il <b>sindaco</b>. Chi vuole si candida sul telefono.', 'Poi si vota in segreto. Se non si candida nessuno, si vota tra tutti. Se c\'è pareggio si rivota una volta.', 'Il <b>voto del sindaco vale doppio</b>, anche al faccia a faccia. Tutti sanno chi è, nessuno sa da che parte sta.', 'Se muore se ne elegge un altro. Quando restate in cinque, il sindaco sparisce.'],
      say: 'Il primo giorno, dopo l\'alba, si elegge il sindaco. Chi vuole si candida sul telefono, poi si vota in segreto. Se non si candida nessuno, si vota tra tutti, e se c\'è un pareggio si rivota una volta. Il voto del sindaco vale doppio, anche al faccia a faccia. Tutti sanno chi è, ma nessuno sa da che parte sta. Se il sindaco muore, se ne elegge un altro. Quando restate in cinque, il sindaco sparisce.' }] : []),
    { title: 'Il giorno: la discussione', night: false, scene: { dead: [4] }, phone: ph('d_discussione', { timerLeft: 150000 }),
      text: ['Di giorno c\'è solo la <b>discussione libera</b>, con il timer sulla TV.', 'Niente giro a turno: tutti parlano con tutti. Accusate, difendetevi, mentite.', 'I fantasmi ascoltano in silenzio.'],
      say: 'Di giorno c\'è la discussione libera, con il timer sulla televisione. Nella Mancave non c\'è il giro a turno: parlate tutti con tutti. Accusate, difendetevi, mentite. I fantasmi ascoltano in silenzio.' },
    { title: 'Il taccuino', night: false, scene: { dead: [4] }, phone: ph('d_discussione', { timerLeft: 140000 }, { notes: true }),
      text: ['Sul telefono c\'è la <b>nuvoletta del taccuino</b>: toccala per aprirlo, e chiudilo quando vuoi.', 'Per ogni giocatore segni <b>«lupo?»</b> o <b>«innocente?»</b> e scrivi i tuoi appunti.', 'La nuvoletta la <b>trascini col dito</b> dove ti dà meno fastidio.', 'Si apre di giorno, e di notte mentre usi il tuo potere. A ogni partita nuova si svuota.'],
      say: 'Sul telefono c\'è la nuvoletta del taccuino. Toccatela per aprirlo: per ogni giocatore potete segnare, lupo, oppure, innocente, e scrivere i vostri appunti. La nuvoletta potete trascinarla col dito dove vi dà meno fastidio. Il taccuino si apre di giorno, e di notte mentre usate il vostro potere. Ad ogni partita nuova si svuota.' },
    { title: 'Il voto segreto', night: false, scene: { dead: [4], badges: { 6: B('3 voti', '#E2552B', '#fff', 1), 1: B('2 voti', '#F29A3A', '#1A1205') } },
      phone: ph('d_voto', { timerLeft: 20000, vote: { options: opts([1, 2, 3, 5, 6, 7]), mine: null } }, { sel: 'demo6' }),
      text: ['Finita la discussione, tutti votano <b>in segreto</b> sul telefono chi cacciare.', 'Votare è obbligatorio.', 'Io dico solo <b>quanti voti</b> ha preso ognuno, <b>mai chi ha votato chi</b>.'],
      say: 'Finita la discussione, tutti votano in segreto sul telefono chi cacciare dal villaggio. Votare è obbligatorio. Io dirò solo quanti voti ha preso ognuno, mai chi ha votato chi.' }
  ];
  if (gv) sl.push({ title: 'Il voto dei fantasmi', night: false, scene: { dead: [4] }, phone: ph('d_voto', { me: { alive: false }, vote: { ghost: true, options: opts([0, 1, 2, 3, 5, 6, 7]), mine: null } }, { sel: 'demo6' }),
    text: ['Nel voto segreto votano anche i <b>fantasmi</b>, sul telefono, in silenzio.', 'Il loro voto conta come quello dei vivi, e nessuno sa chi l\'ha dato.', 'I fantasmi votano solo qui, non al faccia a faccia.'],
    say: 'Nel voto segreto votano anche i fantasmi, dal telefono, in silenzio. Il loro voto conta come quello dei vivi, e nessuno sa chi l\'ha dato. Al faccia a faccia, invece, i fantasmi non votano.' });
  sl.push(
    { title: 'Il faccia a faccia', night: false, scene: { dead: [4], badges: { 1: B('FACCIA A FACCIA', '#D7262B', '#fff', 1), 6: B('FACCIA A FACCIA', '#D7262B', '#fff', 1) } },
      phone: ph('d_ballvoto', { timerLeft: 20000, bvote: { options: [{ id: 'demo1', name: 'Sara', note: '' }, { id: 'demo6', name: 'Paolo', note: '' }], mine: null, inBallot: false } }, { sel: 'demo6' }),
      text: ['I <b>due più votati</b> vanno al <b>faccia a faccia</b> e si sfidano, col timer.', 'Se c\'è un pareggio, chi è a pari ha 30 secondi per difendersi e si fa un <b>ballottaggio</b>.', 'Se ha preso voti uno solo, può portarsi dietro qualcuno.', 'Poi tutti gli altri votano <b>in segreto</b> sul telefono. I due accusati non votano.'].concat(on('mcSindaco') ? ['Anche qui il voto del sindaco vale doppio.'] : []),
      say: 'I due più votati vanno al faccia a faccia, e si sfidano. Se c\'è un pareggio, chi è a pari ha trenta secondi per difendersi e si fa un ballottaggio. Se invece ha preso voti uno solo, può portarsi dietro qualcuno. Poi tutti gli altri votano in segreto sul telefono: i due accusati non votano.' },
    { title: 'Chi esce', night: false, scene: { dead: [4, 1] }, phone: ph('d_ultima', { me: { id: 'demo1', name: 'Sara' }, out: { id: 'demo1', name: 'Sara' } }),
      text: ['Io svelo i voti del faccia a faccia uno alla volta.', 'Chi prende più voti <b>esce subito, in silenzio</b>: niente ultima parola, e da quel momento non può più parlare.', 'La sua casa brucia, ma <b>la sua carta resta segreta</b> fino alla fine.', 'Se resta il pareggio anche dopo una nuova votazione, quel giorno non esce nessuno.'],
      say: 'Poi svelo i voti del faccia a faccia, uno alla volta. Chi ne prende di più esce subito, in silenzio: niente ultima parola, e da quel momento non può più parlare. La sua casa brucia, ma la sua carta resta segreta fino alla fine. Se resta il pareggio anche dopo una seconda votazione, quel giorno non esce nessuno. E torna la notte.' },
    ...(on('mcSoffiata') ? [{ title: 'La soffiata', night: false, scene: { dead: [4, 1] }, phone: ph('alba', { day: 2, ...msg('soffiata', 'Prima di morire, Luca aveva votato Paolo.') }),
      text: ['Dalla seconda notte, quando i lupi uccidono qualcuno, uno dei vivi riceve una <b>soffiata</b>.', 'Sul telefono legge chi aveva votato la vittima, l\'ultima volta.', 'Io annuncio solo che qualcuno l\'ha ricevuta, mai chi.', 'Per leggerla: «🃏 La mia carta e i segreti», con il PIN.'],
      say: 'Dalla seconda notte, quando i lupi uccidono qualcuno, uno di voi riceve una soffiata. Sul telefono legge chi aveva votato la vittima l\'ultima volta. Io annuncio soltanto che qualcuno l\'ha ricevuta, mai chi. Per leggerla toccate: la mia carta e i segreti, e mettete il PIN.' }] : []),
    ...(on('mcSenza') && on('mcSoffiata') ? [{ title: 'Senza tracce', night: true, imgs: ['lupo'], phone: ph('n_lupi', { night: 2, me: { role: 'lupo' }, wolf: { mates: ['Paolo'], options: opts([1, 2, 3, 4, 5, 7]), myPick: null, picks: [], chat: [], mc: true, senza: { mine: true, others: ['Paolo'], all: 2 } } }),
      text: ['<b>Una volta sola</b> in tutta la partita, i lupi possono uccidere <b>senza tracce</b>.', 'Devono sceglierlo tutti i lupi, sul telefono.', 'Quella notte la soffiata non arriva a nessuno, ma io la annuncio lo stesso.', 'Alla fine della partita vi dico quale notte l\'hanno usato.'],
      say: 'Una volta sola in tutta la partita, i lupi possono uccidere senza tracce. Devono sceglierlo tutti, sul telefono. Quella notte la soffiata non arriva a nessuno, ma io la annuncio lo stesso, così non capite niente. Alla fine della partita vi dirò quale notte l\'hanno usato.' }] : []),
    ...(on('mcCassaforte') ? [{ title: "L'assalto alla cassaforte", night: true, imgs: ['lupo'], phone: ph('n_lupi', { night: 2, me: { role: 'lupo' }, wolf: { mates: ['Paolo'], options: opts([1, 2, 3, 4, 5, 7]), myPick: 'demo2', picks: [], chat: [], mc: true, needDone: true, done: false, safe: { open: false, burned: false, go: true, roles: [{ id: 'veggente', name: 'VEGGENTE' }, { id: 'guardia', name: 'GUARDIA' }, { id: 'medium', name: 'MEDIUM' }], assalto: { mine: true, others: ['Paolo'] } } } }),
      text: ['Davanti al falò c\'è la <b>cassaforte</b> con i poteri del villaggio.', '<b>Una volta sola</b>, se lo premono tutti i lupi, parte l\'assalto: il codice compare sul telefono di uno del villaggio, appoggiato sul tavolo.', 'I lupi hanno <b>un minuto e mezzo</b>: si alzano piano, trovano il codice e spengono il potere di un personaggio.', 'Se sbagliano, arrivano i miei due guardiani e la cassaforte resta chiusa per sempre.'],
      say: 'Davanti al falò c\'è la cassaforte, con i poteri del villaggio. Una volta sola, se lo scelgono tutti i lupi, parte l\'assalto. Quella notte il codice compare sul telefono di uno del villaggio, appoggiato sul tavolo. I lupi hanno un minuto e mezzo: si alzano piano, trovano il codice, e spengono il potere di un personaggio. Se sbagliano, arrivano i miei due guardiani, e la cassaforte resta chiusa per sempre.' },
      { title: 'La chiave sul tuo telefono', night: true, phone: ph('n_stacco', { night: 2, mc: { msgs: [], key: '4721' } }),
      text: ['Durante l\'assalto, il codice può comparire <b>sul tuo telefono</b>, mentre dormi.', 'Tu non ti accorgi di niente: hai la benda.', 'Per questo di notte il telefono resta acceso e a faccia in su sul tavolo.'],
      say: 'Durante l\'assalto, il codice può comparire sul vostro telefono mentre dormite. Voi non vi accorgete di niente, perché avete la benda. Per questo, di notte, il telefono resta acceso e appoggiato sul tavolo.' }] : []),
    ...(on('mcScudo') ? [{ title: 'Lo scudo', night: false, scene: { dead: [4] }, phone: ph('d_discussione', { timerLeft: 140000, day: 2, ...msg('missione', 'Missione segreta di oggi: fai in modo che nessuno voti Anna nel voto del villaggio. Se Anna prende zero voti, ti guadagni lo scudo.') }),
      text: ['Ogni giorno uno di voi, anche un lupo, riceve una <b>missione segreta</b>: «fai in modo che nessuno voti…» qualcuno.', 'Se quella persona prende <b>zero voti</b>, ti guadagni lo <b>scudo</b>.', 'Con lo scudo, quella notte i lupi non possono ucciderti e il giorno dopo non puoi uscire al voto.'],
      say: 'Ogni giorno, uno di voi, anche un lupo, riceve una missione segreta: fai in modo che nessuno voti una certa persona. Se quella persona prende zero voti, vi guadagnate lo scudo. Con lo scudo, quella notte i lupi non possono uccidervi, e il giorno dopo non potete uscire al voto.' }] : []),
    ...(on('mcUlulato') ? [{ title: 'Il corvo', night: true, imgs: ['lupo'], phone: ph('n_stacco'),
      text: ['<b>Una volta sola</b>, la <b>prima o la seconda notte</b> (non si sa quale), <b>appena i lupi hanno votato e confermato la vittima</b>, <b>si sentirà un corvo</b>: gracchia da <b>tre telefoni insieme</b>, quelli di <b>due lupi e di un innocente</b>.', 'Con la benda giù ascoltate bene da dove arriva ogni corvo.', 'La mattina vi dico io cosa è successo. Poi ne parlate nella discussione: chi ha suonato si difende.', 'Per sentirlo: <b>togliete il silenzioso</b> e alzate il volume del telefono.'],
      say: 'Una volta sola, la prima o la seconda notte, e non si sa quale, appena i lupi hanno votato e confermato la vittima, si sentirà un corvo. Gracchierà da tre telefoni insieme: quelli di due lupi, e di un innocente. Con la benda giù, ascoltate bene da dove arriva ogni corvo. La mattina vi dirò io cosa è successo, e poi ne parlerete nella discussione. Mi raccomando: togliete il silenzioso e alzate il volume del telefono.' }] : []),
    { title: 'La fine', night: false, scene: { dead: [4, 1, 6] }, phone: ph('fine', { end: { winner: 'villaggio', roles: DEMO.map((n, i) => ({ name: n, role: i === 6 || i === 3 ? 'lupo' : i === 2 ? 'veggente' : 'contadino', alive: ![4, 1, 6, 3].includes(i) })) } }),
      text: ['Si va avanti notte dopo giorno finché una squadra vince.', 'Alla fine giro tutte le carte, sulla TV e sui telefoni.', 'Con «Nuova partita» si rigioca con gli stessi giocatori e ruoli nuovi.'],
      say: 'Si va avanti, notte dopo giorno, finché una squadra vince. Alla fine giro tutte le carte, sulla televisione e sui telefoni. E con nuova partita si ricomincia subito, con ruoli nuovi.' },
    { title: 'Ultimi consigli', night: true, phone: ph('n_stacco'),
      text: ['Di notte bende sempre giù, telefono acceso sul tavolo e in silenzio.', 'Chi è morto non parla, non fa facce e non suggerisce.', 'Chi organizza può mettere in <b>pausa</b> con la barra spaziatrice.', 'Mentite, accusate, difendetevi: è il bello del gioco.'],
      say: 'Ultimi consigli: di notte bende sempre giù, e il telefono acceso sul tavolo, in silenzio. Chi è morto non parla e non fa facce. Chi organizza può mettere in pausa con la barra spaziatrice. E ora, mentite, accusate, difendetevi.' },
    { title: 'Personaggi opzionali', night: true, imgs: ['indemoniato', 'massone', 'criceto', 'mitomane', 'civetta'], phone: card('indemoniato'),
      text: ['Se siete in tanti, chi organizza può aggiungere dei personaggi in più.', 'Prendono il posto di qualche contadino.', 'Chi li riceve trova tutto spiegato sulla sua carta. Eccoli, uno per uno.'],
      say: 'Se siete in tanti, si possono aggiungere dei personaggi in più. Chi li riceve trova tutto spiegato sulla sua carta. Ve li presento uno per uno.' },
    { title: 'Indemoniato', night: true, imgs: ['indemoniato'], phone: card('indemoniato'),
      text: ['È umano, ma <b>tifa per i lupi</b> e vince con loro.', 'Non sa chi sono i lupi, e loro non sanno chi è lui.', 'Per la veggente risulta innocente. Di notte non fa niente.'],
      say: 'L\'indemoniato è un umano, ma tifa per i lupi e vince con loro. Non sa chi sono, e loro non sanno chi è lui. Per la veggente risulta innocente.' },
    { title: 'Massoni', night: true, imgs: ['massone'], phone: card('massone', { mates: ['Anna'] }),
      text: ['Sono <b>due contadini che si conoscono</b> fin dall\'inizio.', 'Sulla carta ognuno vede il nome dell\'altro massone.', 'Possono fidarsi l\'uno dell\'altro. Di notte non fanno niente.'],
      say: 'I massoni sono due contadini che si conoscono fin dall\'inizio: sulla carta ognuno vede il nome dell\'altro. Possono fidarsi l\'uno dell\'altro.' },
    { title: 'Criceto mannaro', night: true, imgs: ['criceto'], phone: card('criceto'),
      text: ['Gioca <b>da solo</b>.', 'I lupi non possono ucciderlo, ma se la veggente lo guarda, muore.', 'Se è ancora vivo quando la partita finisce, <b>vince solo lui</b>.'],
      say: 'Il criceto mannaro gioca da solo. I lupi non possono ucciderlo, ma se la veggente lo guarda, muore. Se è ancora vivo quando la partita finisce, vince solo lui, e tutti gli altri perdono.' },
    { title: 'Mitomane', night: true, imgs: ['mitomane'], phone: card('mitomane'),
      text: ['La <b>seconda notte</b> sceglie una persona sul telefono.', 'Se è un lupo diventa lupo, se è la veggente diventa veggente.', 'Altrimenti diventa un semplice contadino.'],
      say: 'Il mitomane, la seconda notte, sceglie una persona da imitare. Se è un lupo diventa lupo, se è la veggente diventa veggente, altrimenti diventa un semplice contadino.' },
    { title: 'Civetta', night: true, imgs: ['civetta'], phone: card('civetta'),
      text: ['Ogni notte, dalla prima, indica una persona sul telefono.', 'Il giorno dopo quella persona va <b>per forza al faccia a faccia</b>, oltre ai più votati.'],
      say: 'La civetta, ogni notte, indica una persona sul telefono. Il giorno dopo quella persona va per forza al faccia a faccia, insieme ai più votati. Questo è tutto, miei cari. Buona partita!' }
  );
  return sl.map((x, i, a) => ({ ...x, step: (i + 1) + '/' + a.length }));
}
function showDemoPhone(msg) {
  let f = $('demoPhone');
  if (!f) {
    f = document.createElement('div'); f.id = 'demoPhone';
    f.innerHTML = '<div class="dpLabel">SUL TUO TELEFONO</div><div class="dpBody"><iframe src="mancave-play.html?demo=1" title="telefono"></iframe></div>';
    $('stage').appendChild(f);
  }
  f.style.display = msg ? '' : 'none';
  if (!msg) return;
  const ifr = f.querySelector('iframe');
  const send = () => ifr.contentWindow && ifr.contentWindow.postMessage({ t: 'demo', ...msg }, '*');
  if (ifr.dataset.ready) send(); else ifr.onload = () => { ifr.dataset.ready = 1; setTimeout(send, 300); };
}
// dal computer si toglie chi non gioca più, senza rifare la stanza
function kick(pid) {
  if (S.phase !== 'lobby') return;
  const p = P(pid); if (!p || !window.confirm('Togliere ' + p.name + ' dalla partita?')) return;
  const c = connOf.get(pid); if (c) net.send(c, { t: 'kicked' });
  S.players = S.players.filter(q => q.id !== pid); connOf.delete(pid); changed();
}
function startRules() {
  if (S.phase !== 'lobby') return;
  AUDIO.init();
  S.rulesBackup = S.players;
  S.players = DEMO.map((n, i) => ({ id: 'demo' + i, name: n, alive: true, role: 'contadino', bot: true }));
  goto('rules');
}
function endRules() {
  if (S.phase !== 'rules') return;
  AUDIO.stopSpeech(); FLOW++;
  S.players = S.rulesBackup || []; S.rulesBackup = null; S.rulesSlide = null; S.owl = '';
  const dp = $('demoPhone'); if (dp) dp.remove();
  goto('lobby');
}
PH.rules = async fid => {
  for (const sl of rulesSlides()) {
    if (!live(fid)) return;
    S.players.forEach((p, i) => { p.alive = !(sl.scene && sl.scene.dead && sl.scene.dead.includes(i)); });
    S.rulesSlide = { ...sl, badges: sl.scene && sl.scene.badges ? Object.fromEntries(Object.entries(sl.scene.badges).map(([k, v]) => ['demo' + k, v])) : null };
    if (sl.night) AUDIO.startMusic('notte'); else AUDIO.startMusic('giorno');
    showDemoPhone(sl.phone);
    if (sl.scene && sl.scene.dead && sl.title === "L'alba") AUDIO.sfx('campana');
    changed();
    await sayLine(sl.say); if (!live(fid)) return;
    await sleep(1800);
  }
  if (live(fid)) endRules();
};
function newGame() {
  if (S.phase === 'lobby') return;
  AUDIO.stopSpeech(); FLOW++;
  S.players = S.players.filter(p => !p.bot);
  S.phase = 'lobby'; S.owl = ''; S.dd = null; S.nd = null; S.mc = null; S.winner = null; S.timer = null;
  goto('lobby');
}
function togglePause() {
  if (S.phase === 'lobby') return;
  paused = !paused; if (paused) pauseCount++; AUDIO.setPaused(paused); $('pause').classList.toggle('hidden', !paused); broadcast();
}
function skip() { if (paused) return; skipReq = true; skipFlag = true; AUDIO.stopSpeech(); }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape' && S.phase === 'rules') { endRules(); return; }
  if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  if (e.key === 'n' || e.key === 'N' || e.key === 'ArrowRight') skip();
  if (e.key === 'm' || e.key === 'M') AUDIO.toggleMute();
});
let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 2500); });
addEventListener('pointerdown', () => AUDIO.init(), { once: true });
$('bPause').onclick = togglePause; $('bSkip').onclick = skip; $('bMute').onclick = () => { AUDIO.init(); $('bMute').textContent = AUDIO.toggleMute() ? 'Audio spento' : 'Audio'; };
$('bNew').onclick = () => { if (confirmNew()) newGame(); };
function confirmNew() { return S.phase === 'fine' || window.confirm('Vuoi interrompere questa partita e tornare alla stanza?'); }
$('bSettings').onclick = () => {
  const s = S.settings; $('sTurn').value = s.turnSec; $('sDiscuss').value = s.discussSec; $('sFace').value = s.faceSec; $('sChat').value = s.chatSec; $('sVote').value = s.voteSec; $('sLast').value = s.lastSec; $('sRolesManual').checked = !!s.rolesManual; $('sGhost').checked = s.ghostVote ?? true; $('sLateGuard').checked = s.lateGuard ?? false; $('sGuardSelf').checked = !!s.guardSelf; $('sNightVol').value = Math.round(AUDIO.getNightVol() * 100); $('sGuardSame').checked = !!s.guardSame; $('oIndemoniato').checked = !!s.optIndemoniato; $('oMassoni').checked = !!s.optMassoni; $('oCivetta').checked = !!s.optCivetta; $('oMitomane').checked = !!s.optMitomane; $('oCriceto').checked = !!s.optCriceto; $('sMWolves').value = s.mWolves; $('sMSeer').checked = s.mSeer; $('sMGuard').checked = s.mGuard; $('sMMedium').checked = s.mMedium; rolesUi(); $('sElKey').value = AUDIO.voiceSettings.key; $('sElWorker').value = AUDIO.voiceSettings.worker; $('sElVoice').value = AUDIO.voiceSettings.voice; $('sElMsg').textContent = ''; $('sGap').value = s.gapSec ?? 3; $('sTest').checked = s.test; $('sBots').value = s.bots; $('sModeM').checked = s.mode === 'mancave'; $('sModeC').checked = s.mode !== 'mancave'; $('mSindaco').checked = !!s.mcSindaco; $('mSoffiata').checked = !!s.mcSoffiata; $('mSenza').checked = !!s.mcSenza; $('mCassaforte').checked = !!s.mcCassaforte; $('mScudo').checked = !!s.mcScudo; $('mUlulato').checked = s.mcUlulato ?? true; mcUi();
  $('settings').classList.remove('hidden');
};
$('sSave').onclick = () => {
  const n = (id, a, b, d) => { const v = parseInt($(id).value, 10); return isNaN(v) ? d : Math.max(a, Math.min(b, v)); };
  const s = S.settings;
  s.turnSec = n('sTurn', 10, 180, 30); s.discussSec = n('sDiscuss', 0, 900, 180); s.faceSec = n('sFace', 20, 600, 90); s.chatSec = n('sChat', 20, 300, 90); s.voteSec = n('sVote', 10, 120, 30); s.lastSec = n('sLast', 5, 60, 15); s.gapSec = n('sGap', 0, 30, 3);
  if (S.phase === 'lobby') { s.test = $('sTest').checked; s.bots = n('sBots', 1, 15, 7); s.rolesManual = $('sRolesManual').checked; s.ghostVote = $('sGhost').checked; s.lateGuard = $('sLateGuard').checked; s.guardSelf = $('sGuardSelf').checked; s.guardSame = $('sGuardSame').checked; s.optIndemoniato = $('oIndemoniato').checked; s.optMassoni = $('oMassoni').checked; s.optCivetta = $('oCivetta').checked; s.optMitomane = $('oMitomane').checked; s.optCriceto = $('oCriceto').checked; s.mWolves = n('sMWolves', 1, 5, 2); s.mSeer = $('sMSeer').checked; s.mGuard = $('sMGuard').checked; s.mMedium = $('sMMedium').checked; s.mode = 'mancave'; s.mcSindaco = $('mSindaco').checked; s.mcSoffiata = $('mSoffiata').checked; s.mcSenza = $('mSenza').checked; s.mcCassaforte = $('mCassaforte').checked; s.mcScudo = $('mScudo').checked; s.mcUlulato = $('mUlulato').checked; }
  AUDIO.voiceSettings.set($('sElKey').value.trim(), $('sElVoice').value.trim()); AUDIO.voiceSettings.setWorker($('sElWorker').value.trim()); AUDIO.voiceSettings.failed = false;
  $('settings').classList.add('hidden'); changed();
};
function mcUi() {
  const lobby = S.phase === 'lobby', on = $('sModeM').checked;
  ['sModeC', 'sModeM'].forEach(id => $(id).disabled = !lobby);
  ['mSindaco', 'mSoffiata', 'mSenza', 'mCassaforte', 'mScudo'].forEach(id => $(id).disabled = !lobby || !on);
  $('mcMsg').textContent = !lobby ? 'La versione e le sue regole si scelgono solo prima di iniziare: premi "Nuova partita" per tornare alla stanza d\'attesa.' : (on && $('mSenza').checked && !$('mSoffiata').checked ? 'Il senza tracce funziona solo con la soffiata accesa.' : '');
}
['sModeC', 'sModeM', 'mSindaco', 'mSoffiata', 'mSenza', 'mCassaforte', 'mScudo'].forEach(id => $(id).addEventListener('change', mcUi));
function rolesUi() {
  const lobby = S.phase === 'lobby';
  ['sGuardSelf', 'sGuardSame', 'sRolesManual', 'sMWolves', 'sMSeer', 'sMGuard', 'sMMedium', 'sGhost', 'sLateGuard', 'oIndemoniato', 'oMassoni', 'oCivetta', 'oMitomane', 'oCriceto'].forEach(id => $(id).disabled = !lobby);
  $('sRolesBox').classList.toggle('off', !$('sRolesManual').checked);
  const n = S.players.filter(p => !p.bot).length + ($('sTest').checked ? (parseInt($('sBots').value, 10) || 0) : 0);
  const st = { optIndemoniato: $('oIndemoniato').checked, optMassoni: $('oMassoni').checked, optCivetta: $('oCivetta').checked, optMitomane: $('oMitomane').checked, optCriceto: $('oCriceto').checked, rolesManual: $('sRolesManual').checked, mWolves: parseInt($('sMWolves').value, 10) || 1, mSeer: $('sMSeer').checked, mGuard: $('sMGuard').checked, mMedium: $('sMMedium').checked };
  if (!lobby) { $('sRolesMsg').textContent = 'I ruoli si scelgono solo prima di iniziare: premi "Nuova partita" per tornare alla stanza d\'attesa.'; return; }
  if (n < 4) { $('sRolesMsg').textContent = 'Con almeno 4 giocatori ti dico come vengono i ruoli.'; return; }
  const plan = rolePlan(n, st), c = r => plan.roles.filter(x => x === r).length;
  $('sRolesMsg').textContent = `Con ${n} giocatori: ${c('lupo')} lupi, ${['veggente', 'guardia', 'medium', 'indemoniato', 'civetta', 'mitomane', 'criceto'].filter(c).concat(c('massone') ? ['2 massoni'] : []).join(', ') || 'nessun ruolo speciale'}, ${n - plan.roles.length} contadini. ${plan.note}`;
}
['sGuardSelf', 'sGuardSame', 'sRolesManual', 'sMWolves', 'sMSeer', 'sMGuard', 'sMMedium', 'sTest', 'sBots', 'oIndemoniato', 'oMassoni', 'oCivetta', 'oMitomane', 'oCriceto'].forEach(id => { $(id).addEventListener('input', rolesUi); $(id).addEventListener('change', rolesUi); });
$('sElTest').onclick = async () => {
  AUDIO.init(); AUDIO.voiceSettings.set($('sElKey').value.trim(), $('sElVoice').value.trim()); AUDIO.voiceSettings.setWorker($('sElWorker').value.trim());
  $('sElMsg').textContent = 'Provo…';
  try { await AUDIO.testVoice(); $('sElMsg').textContent = '✓ Funziona'; $('sElVoice').value = AUDIO.voiceSettings.voice; }
  catch (e) { $('sElMsg').textContent = '✗ Non va: controlla chiave e nome della voce (' + (e.message || e) + ')'; }
};
$('sReset').onclick = () => { if (!window.confirm('Chiudere la stanza? I telefoni dovranno rientrare col nuovo codice.')) return; const st = S.settings; localStorage.removeItem(SAVE_KEY); S = fresh(); S.settings = st; save(); location.reload(); };
$('settings').onclick = e => { if (e.target.id === 'settings') $('settings').classList.add('hidden'); };

// ---------------- PARTENZA ----------------
// dopo un ricaricamento la partita riprende dall'inizio della fase in cui era
S.players.forEach(p => { if (!p.bot) p.connected = false; });
startNet();
render();
goto(S.phase);
window.__S = () => S; window.__act = (pid, m) => act(pid, m); window.__render = () => { render(); renderBadges(); }; // per le prove
})();

// volume della notte: si sente subito mentre lo sposti
document.getElementById('sNightVol').addEventListener('input', e => { AUDIO.init(); AUDIO.setNightVol(e.target.value / 100); AUDIO.setNight(true); clearTimeout(window.__nvT); window.__nvT = setTimeout(() => { const ph = window.__S ? String(window.__S().phase) : ''; if (!ph.startsWith('n_')) AUDIO.setNight(false); }, 2500); });
