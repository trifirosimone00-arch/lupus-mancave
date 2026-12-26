// ===================== LUPUS DELLA MANCAVE – TELEFONO =====================
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const room = (new URLSearchParams(location.search).get('r') || '').toUpperCase();
const KEY = 'lupus-mancave-player-' + room;
const ROLE = {
  lupo: { img: 'img/lupo-dipinto.webp', name: 'LUPO', col: '#E2552B', bg: '#3A1414', team: 'SQUADRA: LUPI', desc: 'Ogni notte, dalla prima, ti svegli col branco e in chat scegliete chi eliminare: dovete toccare tutti lo stesso nome. Di giorno fingi di essere innocente.' },
  veggente: { img: 'img/veggente-dipinto.webp', name: 'VEGGENTE', col: '#B58CFF', bg: '#2A1B4A', team: 'SQUADRA: VILLAGGIO', desc: 'Ogni notte, dalla prima, scegli un giocatore e scopri se è un lupo. Se ti scoprono, sei il primo bersaglio.' },
  guardia: { img: 'img/guardia-dipinto.webp', name: 'GUARDIA', col: '#5EA2FF', bg: '#13284A', team: 'SQUADRA: VILLAGGIO', desc: g => `Ogni notte, ${g ? 'dalla seconda' : 'dalla prima'}, proteggi una persona dai lupi. Non te stesso, e non la stessa persona due notti di fila.` },
  medium: { img: 'img/medium-dipinto.webp', name: 'MEDIUM', col: '#4FD1C5', bg: '#0F3335', team: 'SQUADRA: VILLAGGIO', desc: "Ogni notte, dalla seconda, scopri se l'ultimo cacciato col voto era un lupo." },
  contadino: { img: 'img/contadino.webp', name: 'CONTADINO', col: '#E0B455', bg: '#3A2A12', team: 'SQUADRA: VILLAGGIO', desc: 'Nessun potere: solo la tua voce e il tuo voto. Smaschera i lupi!' },
  indemoniato: { img: 'img/indemoniato-dipinto.webp', name: 'INDEMONIATO', col: '#C8202A', bg: '#2E0F12', team: 'TIFI PER I LUPI', desc: "Sei umano, ma vinci se vincono i lupi. Non sai chi sono e loro non sanno chi sei tu. Per la veggente risulti innocente. Di notte non fai niente: aiuta i lupi di giorno." },
  massone: { img: 'img/massone-dipinto.webp', name: 'MASSONE', col: '#D9B45B', bg: '#2B2414', team: 'SQUADRA: VILLAGGIO', desc: "Siete due massoni e vi conoscete fin dall'inizio: di lui puoi fidarti. Di notte non fate niente." },
  criceto: { img: 'img/criceto-dipinto.webp', name: 'CRICETO MANNARO', col: '#F29A3A', bg: '#3A2810', team: 'GIOCHI DA SOLO', desc: "I lupi non possono ucciderti, ma se la veggente ti guarda muori. Se arrivi vivo a fine partita vinci solo tu. Di notte non fai niente." },
  mitomane: { img: 'img/mitomane-dipinto.webp', name: 'MITOMANE', col: '#E07BD0', bg: '#2A1838', team: 'SQUADRA: ?', desc: "La seconda notte scegli qualcuno da imitare: se è un lupo diventi lupo, se è la veggente diventi veggente, altrimenti diventi contadino." },
  oste: { img: 'img/oste-dipinto.webp', name: 'OSTE', col: '#6CCB8E', bg: '#123524', team: 'SQUADRA: VILLAGGIO', desc: (g, n) => `Ogni notte, dalla prima, offri da bere a ${n > 1 ? "un massimo di " + n + " persone" : "una persona"}: la mattina il gufo dice chi beve. Non a te stesso, e non a chi ha già bevuto la notte prima.` },
  civetta: { img: 'img/civetta-dipinto.webp', name: 'CIVETTA', col: '#9FC9F0', bg: '#14263A', team: 'SQUADRA: VILLAGGIO', desc: "Ogni notte, dalla prima, indichi una persona: il giorno dopo finisce per forza al faccia a faccia, oltre ai più votati." }
};
let me = JSON.parse(localStorage.getItem(KEY) || 'null'); // {pid, name}
let peek = false; // la carta rivista si mostra coperta: si gira solo toccandola
let st = null, timerEnd = null, sel = null, wsel = null, flipped = false, showCard = false, conn = null, lastPhase = null, chatDraft = '';
// ---- taccuino: i tuoi sospetti, salvati solo su questo telefono ----
let showNotes = false;
let osel = []; // a chi offre l'Oste
const notesKey = () => KEY + '-taccuino-' + ((st && st.game) || '');
const notes = () => { try { return JSON.parse(localStorage.getItem(notesKey()) || '{}'); } catch (e) { return {}; } };
const saveNote = (n, k, v) => { const o = notes(); o[n] = { ...(o[n] || {}), [k]: v }; localStorage.setItem(notesKey(), JSON.stringify(o)); };
function notesPanel(s) {
  const n = notes();
  return `<div class="mycard notesSheet"><div class="tacc"><img src="img/taccuino.webp" alt=""><p>Il tuo taccuino: i sospetti, solo per te.</p></div><div class="vbody">` +
    s.players.filter(x => x.id !== s.me.id).map((x, i) => { const o = n[x.name] || {}; return `<div class="nrow ${x.alive ? '' : 'dead'}"><div class="nhead"><b>${esc(x.name)}</b><span>${['', 'lupo?', 'innocente?'].map(t => `<button class="tag ${o.tag === t ? 'on' : ''} ${t === 'lupo?' ? 'w' : t ? 'g' : ''}" data-tag="${esc(x.name)}" data-v="${t}">${t || '–'}</button>`).join('')}</span></div><textarea id="note_${i}" data-note="${esc(x.name)}" rows="1" placeholder="appunti…">${esc(o.text || '')}</textarea></div>`; }).join('') +
    `</div><button class="btn ghost" id="closeNotes" style="max-width:300px">Chiudi il taccuino</button></div>`;
}
const notesFab = s => (s && s.me && !['lobby', 'late', 'reveal', 'fine'].includes(s.phase) && (!s.phase.startsWith('n_') || s.seer || s.guard || s.medium || s.civetta || s.oste || s.mito || s.wolf)) ? `<button class="notesFab" id="notesFab" aria-label="Taccuino"><img src="img/taccuino-icona.webp" alt=""></button>` : '';

const DEMO = new URLSearchParams(location.search).has('demo');
if (!room && !DEMO) { $('app').innerHTML = `<div class="center"><h1>Lupus della Mancave</h1><p class="note">Inquadra il codice sulla TV per entrare nella partita.</p></div>`; return; }

function connect() {
  conn = NET.join(room, {
    onOpen: () => { $('conn').classList.add('hidden'); if (me) conn.send({ t: 'hello', pid: me.pid, name: me.name }); else render(); },
    onClose: () => $('conn').classList.remove('hidden'),
    onMessage: onMsg
  });
}
function onMsg(m) {
  if (m.t === 'welcome') { me = { pid: m.pid, name: m.name }; localStorage.setItem(KEY, JSON.stringify(me)); return; }
  if (m.t === 'kicked') { me = null; st = null; localStorage.removeItem(KEY); render(); setTimeout(() => alert('Sei stato tolto dalla partita. Se vuoi, rientra con un nome.'), 50); return; }
  if (m.t === 'nameTaken') { alert('Questo nome è già preso, scegline un altro.'); me = null; render(); return; }
  if (m.t === 'late') { st = { phase: 'late' }; render(); return; }
  if (m.t === 'timer') { timerEnd = m.left == null ? null : Date.now() + m.left; return; }
  if (m.t === 'state') {
    if (actsNow(m) && !(st && actsNow(st))) showNotes = false;
    if (m.phase !== lastPhase) { sel = null; wsel = null; osel = []; lastPhase = m.phase; showNotes = false; if (navigator.vibrate && actsNow(m)) navigator.vibrate(200); }
    if (m.game && (!st || st.game !== m.game)) Object.keys(localStorage).filter(k => k.startsWith(KEY + '-taccuino') && k !== KEY + '-taccuino-' + m.game).forEach(k => localStorage.removeItem(k));
    if (m.beve && !m.beve.done && !(st && st.beve) && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (m.osteNew && !(st && st.osteNew)) flipped = false; // la carta nuova arriva sempre coperta
    st = m; timerEnd = m.timerLeft == null ? null : Date.now() + m.timerLeft;
    $('pauseP').classList.toggle('hidden', !m.paused);
    render();
  }
}
function actsNow(m) { return !!(m.civetta || m.oste || m.wolf || m.seer || m.guard || m.medium || m.vote || m.bring || m.bvote || (m.speaker && m.speaker.id === m.me.id) || (m.out && m.out.id === m.me.id)); }
const left = () => timerEnd ? Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000)) : null;
const fmt = s => s == null ? '' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
setInterval(() => { document.querySelectorAll('[data-t]').forEach(el => { const s = left(); el.textContent = fmt(s) || (el.tagName === 'B' ? '…' : ''); const t = el.closest('.timer'); if (t) t.classList.toggle('low', s != null && s <= 5); }); }, 250);
const send = m => conn && conn.send(m);

// ---------- schermate ----------
function top(title, pill, col = '#F29A3A', fg = '#1A1205') {
  return `<div class="top"><b>${esc(title)}</b>${pill ? `<span class="pill" style="background:${col};color:${fg}">${esc(pill)}${timerEnd ? ' · <span data-t>' + fmt(left()) + '</span>' : ''}</span>` : ''}</div>`;
}
function optList(opts, cls = 'list', noteFn) {
  return `<div class="${cls}">` + opts.map(o => `<button class="opt ${sel === o.id ? 'sel' : ''}" data-sel="${esc(o.id)}"><span class="dot">${esc(o.name[0] || '?')}</span><span class="nm">${esc(o.name)}</span><small>${esc(noteFn ? noteFn(o) : (o.note || ''))}</small></button>`).join('') + `</div>`;
}
function cardHtml(role, on) {
  const r = ROLE[role];
  return `<div class="cardwrap"><div class="flip ${on ? 'on' : ''}" id="flip">
    <div class="face back"><img src="img/luna-carta.webp" alt=""><div class="lab"><b>LUPUS</b><span>DELLA MANCAVE</span></div></div>
    <div class="face front" style="background:${r.bg};border-color:${r.col}"><img src="${r.img}" alt=""><b>${r.name}</b><p>${esc(typeof r.desc === 'function' ? r.desc(st && st.rules ? st.rules.lateGuard : false, st && st.rules ? st.rules.osteN || 1 : 1) : r.desc)}${st && st.me && st.me.mates && st.me.mates.length ? '<br><b style="font-size:16px;color:' + r.col + '">L\'altro massone è ' + esc(st.me.mates.join(', ')) + '</b>' : ''}</p><small style="color:${r.col}">${r.team}</small></div>
  </div></div>`;
}
function phaseTitle(s) { return s.phase.startsWith('n_') || s.phase === 'reveal' ? 'NOTTE ' + (s.night || 1) : s.phase === 'fine' ? 'FINE' : 'GIORNO ' + s.day; }

function render() {
  if (!showCard) peek = false; // quando chiudi, la carta torna coperta
  if (FAB.active) { FAB.pending = true; return; } // mentre sposti la nuvoletta non ridisegno
  const A = $('app');
  if (!me) {
    A.innerHTML = `<div class="center"><img src="img/gufo-v3.webp" style="height:150px" alt=""><h1>Lupus della Mancave</h1><p class="note">Scrivi il tuo nome: comparirà sul cartello della tua casa.</p>
      <input class="name" id="nm" maxlength="14" placeholder="Il tuo nome" autocomplete="off"></div><div class="bottom"><button class="btn big" id="go">Entra nel villaggio</button></div>`;
    $('go').onclick = () => { const n = $('nm').value.trim(); if (!n) return; me = { pid: null, name: n }; send({ t: 'hello', name: n }); wake(); A.innerHTML = `<div class="center"><p class="note">Entro nel villaggio…</p></div>`; };
    $('nm').onkeydown = e => { if (e.key === 'Enter') $('go').click(); };
    return;
  }
  if (!st) { A.innerHTML = `<div class="center"><p class="note">Mi collego alla TV…</p></div>`; return; }
  const s = st, m = s.me || {};
  let h = '';
  const ph = s.phase;
  if (ph === 'late') h = `<div class="center"><img src="img/gufo-v3.webp" style="height:140px" alt=""><h2>Partita in corso</h2><p class="note">Aspetta la prossima: quando torna la stanza, ricarica questa pagina.</p></div>`;
  else if (ph === 'lobby') h = `${top('LUPUS', 'IN ATTESA')}<div class="center"><img src="img/gufo-v3.webp" style="height:150px" alt=""><h2>Ciao ${esc(m.name)}!</h2><p class="note">Sei dentro. Aspetta che inizi la partita.</p><p class="muted">${esc((s.lobby?.names || []).join(' · '))}</p><p><button class="linkbtn" id="changeName">Non sei ${esc(m.name)}? Entra con un altro nome</button></p></div>`;
  else if (ph === 'fine') {
    const win = s.end.winner === 'lupi', cri = s.end.winner === 'criceto';
    h = `${top('FINE', win ? 'VINCONO I LUPI' : cri ? 'VINCE IL CRICETO' : 'VINCE IL VILLAGGIO', win ? '#C8202A' : '#F2C14A', win ? '#fff' : '#1A1205')}<div class="center"><h2>${win ? 'I lupi hanno vinto' : cri ? 'Il criceto mannaro ha fregato tutti' : 'Il villaggio ha vinto'}</h2>
      <div class="roles">${s.end.roles.map(r => `<div style="opacity:${r.alive ? 1 : .55}"><span>${esc(r.name)}</span><b style="color:${ROLE[r.role].col}">${ROLE[r.role].name}</b></div>`).join('')}</div>${osteEnd(s.end.oste)}</div>`;
  }
  else if (s.gvote) h = voteScreen(s, s.gvote.options, s.gvote.mine, 'gvote', 'Fantasma, chi voti?', 'Sei morto, ma il tuo voto conta ancora. Non parlare!', 'VOTO DEI FANTASMI', '#5A6AA8', '#fff');
  else if (s.beve) { // l'Oste ti ha offerto da bere: il gioco aspetta «Ho bevuto»
    showCard = false;
    h = `${top(phaseTitle(s), "L'OSTE", '#6CCB8E', '#0B2417')}<div class="center"><img class="bigMug" src="img/boccale-oste.webp" alt=""><h1>${s.beve.done ? 'Alla salute!' : s.beve.ultimo ? 'Un ultimo sorso!' : 'Tocca a te bere!'}</h1><p class="note">${s.beve.done ? 'Fatto. Guarda la TV.' : s.beve.ultimo ? "L'Oste ti aveva offerto da bere proprio stanotte. Bevi un sorso, e poi silenzio." : "Stanotte l'Oste ha offerto da bere a te. Bevi un sorso di quello che hai nel bicchiere."}</p></div>
      <div class="bottom">${s.beve.done ? '<button class="btn big green" disabled>✓ Ho bevuto</button>' : '<button class="btn big" id="bevuto">Ho bevuto</button>'}</div>`;
  }
  else if (!m.alive && ph !== 'reveal') h = `${top(phaseTitle(s), 'SEI FUORI', '#555', '#fff')}<div class="center"><img src="img/casa-distrutta-dipinta.webp" style="height:150px" alt=""><h2>Sei fuori dal gioco</h2><p class="note">La tua casa è bruciata. ${s.rules && s.rules.ghostVote ? 'Da adesso non puoi più parlare. Però sei un fantasma: quando te lo dice il gufo, voti anche tu dal telefono, in silenzio.' : 'Da adesso non puoi più parlare né votare: goditi lo spettacolo, senza fare facce!'}</p></div>`;
  else if (s.osteNew) { // hai ereditato la locanda: carta nuova, coperta come a inizio partita
    showCard = false; showNotes = false;
    h = `${top('CARTA NUOVA', 'SEGRETA')}<p class="note" style="text-align:center">${flipped ? 'Quando hai letto, premi <b>«Ho visto, nascondi»</b>.' : 'Il tuo ruolo è cambiato. Tocca la carta per girarla, senza farti vedere.'}</p>${cardHtml('oste', flipped)}
      <div class="bottom"><button class="btn" id="osteSeen" ${flipped ? '' : 'disabled'}>Ho visto, nascondi</button></div>`;
  }
  else if (ph === 'reveal') {
    h = `${top('LA TUA CARTA', 'SEGRETA')}<p class="note" style="text-align:center">${m.seen ? 'Puoi toccare la carta per rivederla.' : flipped ? 'Quando hai letto, premi <b>«Ho visto, nascondi»</b>.' : 'Tocca la carta per girarla, senza farti vedere.'}</p>${cardHtml(m.role, flipped)}
      <div class="bottom"><button class="btn ${m.seen ? 'green' : ''}" id="seen" ${flipped && !m.seen ? '' : 'disabled'}>${m.seen ? '✓ Fatto, aspetta gli altri' : 'Ho visto, nascondi'}</button></div>`;
  }
  else if (s.wolf) {
    const w = s.wolf;
    h = `${top(phaseTitle(s), 'CHAT DEI LUPI', '#E2552B', '#fff')}
      <div class="box wolf"><img src="img/lupo-dipinto.webp" alt=""><div><b>Sei un lupo, ${esc(m.name)}</b><div class="muted" style="color:#F4D2C4">${w.mates.length ? 'Il tuo branco: ' + esc(w.mates.join(', ')) + '.' : 'Sei rimasto solo.'} La chat si cancella all'alba.</div></div></div>
      <div class="chat" id="chat">${w.chat.map(c => `<div class="msg ${c.me ? 'me' : 'them'}">${c.me ? '' : `<b>${esc(c.from)}</b>`}${esc(c.text)}</div>`).join('') || '<p class="muted" style="text-align:center">Scrivete qui per mettervi d\'accordo.</p>'}</div>
      ${w.mates.length ? `<div class="send"><input id="msg" maxlength="200" placeholder="Scrivi al branco…" value="${esc(chatDraft)}"><button id="sendB" aria-label="Invia">›</button></div>` : ''}
      <div class="muted" style="font-weight:700;letter-spacing:1px">CHI ELIMINATE STANOTTE?</div>
      <div class="grid3">${w.options.map(o => { const by = w.picks.filter(p => p.target === o.id).map(p => p.who); const on = (wsel || w.myPick) === o.id; return `<button class="opt ${on ? 'sel' : ''}" data-wolf="${esc(o.id)}">${esc(o.name)}<small>${esc(by.length ? by.join(', ') + (w.myPick === o.id ? ' + tu' : '') : (w.myPick === o.id ? 'tu' : ''))}</small></button>`; }).join('')}</div>
      ${wsel && wsel !== w.myPick ? `<button class="btn red" id="wolfOk">Conferma: ${esc((w.options.find(o => o.id === wsel) || {}).name)}</button>` : `<p class="muted" style="text-align:center;margin:0">${w.myPick ? 'Hai confermato ' + esc((w.options.find(o => o.id === w.myPick) || {}).name) + '. Se non scegliete tutti lo stesso, stanotte non muore nessuno.' : 'Tocca un nome e poi conferma. Se non scegliete tutti lo stesso, stanotte non muore nessuno.'}</p>`}`;
  }
  else if (s.mito) {
    const v = s.mito;
    if (v.target) h = `${top(phaseTitle(s), 'MITOMANE', '#E07BD0', '#2A1838')}<div class="center"><img src="${ROLE[v.result].img}" style="height:170px" alt=""><p class="note">Hai imitato ${esc(v.targetName)}…</p><div class="result" style="background:rgba(224,123,208,.2);border:2px solid #E07BD0">Ora sei: ${ROLE[v.result].name}</div><p class="muted">${v.result === 'lupo' ? 'Dalla prossima notte ti svegli col branco.' : v.result === 'veggente' ? 'Ora hai anche tu il potere della veggente.' : 'Sei un semplice contadino.'} Rimetti la benda quando te lo dice il gufo.</p></div>`;
    else h = `${top(phaseTitle(s), 'MITOMANE', '#E07BD0', '#2A1838')}<h2>Chi vuoi imitare?</h2><p class="note">Se è un lupo diventi lupo, se è la veggente diventi veggente, altrimenti contadino.</p>${optList(v.options)}<div class="bottom"><button class="btn" id="mitoOk" ${sel ? '' : 'disabled'}>Imita</button></div>`;
  }
  else if (s.oste) {
    const v = s.oste;
    osel = osel.filter(id => v.options.some(o => o.id === id));
    const nomi = osel.map(id => v.options.find(o => o.id === id).name), chi = nomi.length > 1 ? nomi.slice(0, -1).join(', ') + ' e ' + nomi[nomi.length - 1] : nomi[0];
    if (v.done) h = `${top(phaseTitle(s), 'OSTE', '#6CCB8E', '#0B2417')}<div class="center"><img src="img/oste-dipinto.webp" style="height:190px" alt=""><h2>Offri da bere a ${esc(v.done)}</h2><p class="muted">Rimetti la benda quando te lo dice il gufo.</p></div>`;
    else h = `${top(phaseTitle(s), 'OSTE', '#6CCB8E', '#0B2417')}<h2>A chi offri da bere?</h2><p class="note">Domattina il gufo dirà a tutti chi beve, ma non chi sei.${v.max > 1 ? ' Puoi scegliere <b>fino a ' + v.max + ' persone</b>.' : ''}${v.last ? ' Non puoi scegliere ' + esc(v.last) + ': ha' + (v.lastN > 1 ? 'nno' : '') + ' già bevuto ieri.' : ''}</p><div class="list">${v.options.map(o => `<button class="opt ${osel.includes(o.id) ? 'sel' : ''}" data-ost="${esc(o.id)}"><span class="dot">${esc(o.name[0] || '?')}</span><span class="nm">${esc(o.name)}</span><small>${osel.includes(o.id) ? '<img class="mug" src="img/boccale-oste.webp" alt="">' : ''}</small></button>`).join('')}</div><div class="bottom"><button class="btn green" id="osteOk" ${osel.length ? '' : 'disabled'}>${osel.length ? 'Offri a ' + esc(chi) : 'Scegli un nome'}</button></div>`;
  }
  else if (s.civetta) {
    const v = s.civetta;
    if (v.target) h = `${top(phaseTitle(s), 'CIVETTA', '#9FC9F0', '#14263A')}<div class="center"><img src="img/civetta-dipinto.webp" style="height:170px" alt=""><h2>Domani ${esc(v.targetName)} va al faccia a faccia</h2><p class="muted">Rimetti la benda quando te lo dice il gufo.</p></div>`;
    else h = `${top(phaseTitle(s), 'CIVETTA', '#9FC9F0', '#14263A')}<h2>Chi mandi al faccia a faccia?</h2><p class="note">Domani questa persona finirà per forza al faccia a faccia, oltre ai più votati.</p>${optList(v.options)}<div class="bottom"><button class="btn" id="owlOk" ${sel ? '' : 'disabled'}>Indica</button></div>`;
  }
  else if (s.seer) {
    const v = s.seer;
    if (v.target) h = `${top(phaseTitle(s), 'VEGGENTE', '#B58CFF', '#1A0F30')}<div class="center"><img src="img/veggente-dipinto.webp" style="height:170px" alt=""><p class="note">La sfera ha parlato…</p>
      <div class="result" style="background:${v.result ? 'rgba(226,85,43,.25)' : 'rgba(63,166,107,.25)'};border:2px solid ${v.result ? '#E2552B' : '#3FA66B'}">${esc(v.targetName)} ${v.result ? 'È UN LUPO' : 'NON è un lupo'}</div><p class="muted">Ricordatelo. Tra poco il gufo ti dirà di rimettere la benda.</p></div>`;
    else h = `${top(phaseTitle(s), 'VEGGENTE', '#B58CFF', '#1A0F30')}<h2>Su chi posi lo sguardo?</h2><p class="note">Scegli un giocatore: scoprirai se è un lupo.</p>${optList(v.options)}<div class="bottom"><button class="btn" id="ok" ${sel ? '' : 'disabled'}>Guarda nella sfera</button></div>`;
  }
  else if (s.guard) {
    const g = s.guard;
    if (g.target) h = `${top(phaseTitle(s), 'GUARDIA', '#5EA2FF', '#0A1630')}<div class="center"><img src="img/guardia-dipinto.webp" style="height:170px" alt=""><h2>Stanotte proteggi ${esc((s.players.find(p => p.id === g.target) || {}).name)}</h2><p class="muted">Rimetti la benda quando te lo dice il gufo.</p></div>`;
    else h = `${top(phaseTitle(s), 'GUARDIA', '#5EA2FF', '#0A1630')}<h2>Chi proteggi stanotte?</h2><p class="note">${g.self ? 'Puoi proteggere anche te stesso' + (g.last ? ', ma non ' + esc(g.last) + ' come ieri' : '') : 'Non puoi proteggere te stesso' + (g.last ? ', né ' + esc(g.last) + ' come ieri' : '')}.</p>${optList(g.options)}<div class="bottom"><button class="btn" id="ok" ${sel ? '' : 'disabled'}>Proteggi</button></div>`;
  }
  else if (s.medium) {
    const md = s.medium;
    h = `${top(phaseTitle(s), 'MEDIUM', '#4FD1C5', '#06201E')}<div class="center"><img src="img/medium-dipinto.webp" style="height:170px" alt="">${md.none ? '<h2>Stanotte non c\'è niente da vedere</h2><p class="note">Nessuno è ancora stato cacciato col voto. Aspetta qualche secondo.</p>' :
      `<p class="note">Gli spiriti sussurrano…</p><div class="result" style="background:${md.wolf ? 'rgba(226,85,43,.25)' : 'rgba(63,166,107,.25)'};border:2px solid ${md.wolf ? '#E2552B' : '#3FA66B'}">${esc(md.name)} ${md.wolf ? 'ERA UN LUPO' : 'NON era un lupo'}</div>`}</div>
      <div class="bottom">${md.used ? '<button class="btn green" disabled>✓ Fatto: rimetti la benda</button>' : '<button class="btn" id="mok">Ho visto</button>'}</div>`;
  }
  else if (ph.startsWith('n_')) h = `<div class="sleepBg"></div>${top(phaseTitle(s), 'NOTTE', '#2A3A6E', '#F4E9C8')}<div class="center sleep"><h1>Benda giù</h1><p class="note">Dormi… e speriamo di vederti all'alba.</p></div>${cardLink()}`;
  else if (ph === 'alba') h = `${top(phaseTitle(s), "L'ALBA", '#F2C14A')}<div class="center"><h2>È l'alba!</h2><p class="note">Toglietevi le bende e guardate la TV.</p></div>${cardLink()}`;
  else if (ph === 'd_turni' && s.vote) h = voteScreen(s, s.vote.options, s.vote.mine, 'vote', 'Chi voti?', 'Il tuo voto compare subito sulla TV, davanti a tutti.', 'VOTO APERTO', '#3FA66B', '#fff');
  else if (ph === 'd_turni' && s.voting && s.speaker && s.speaker.id !== m.id) h = `${top(phaseTitle(s), 'VOTO APERTO', '#3FA66B', '#fff')}<div class="center"><p class="muted">STA VOTANDO</p><h1>${esc(s.speaker.name)}</h1><p class="note">Guarda la TV: il suo voto si vede subito.</p></div>${cardLink()}`;
  else if (ph === 'd_turni') {
    if (s.turn) { const sel2 = s.turn.suspect; const nm = (s.turn.options.find(o => o.id === sel2) || {}).name;
      h = `${top(phaseTitle(s), 'TOCCA A TE', '#F2C14A')}<div class="top" style="justify-content:center;gap:14px"><div class="timer" style="width:96px;height:96px;border-width:6px"><b data-t style="font-size:30px">${fmt(left()) || '…'}</b></div><div><h2 style="margin:0">${s.turn.must ? 'Devi votare!' : 'Chi sospetti?'}</h2><p class="note" style="margin:4px 0 0">Parla e tocca un nome. A fine tempo il sospetto diventa il tuo voto.</p></div></div>
      <div class="list">${s.turn.options.map(o => `<button class="opt ${sel2 === o.id ? 'sel' : ''}" data-sus="${esc(o.id)}"><span class="dot">${esc(o.name[0] || '?')}</span><span class="nm">${esc(o.name)}</span><small>${sel2 === o.id ? 'sospettato' : ''}</small></button>`).join('')}</div>
      <div class="bottom">${sel2 ? `<button class="btn big green" id="susOk">Conferma: voto ${esc(nm)}</button><button class="linkbtn" id="susNone">Togli il sospetto</button>` : `<p class="note" style="text-align:center;margin:0">${s.turn.must ? '<b>Il tempo è finito: devi votare qualcuno!</b>' : 'Votare è obbligatorio: tocca un nome.'}</p>`}</div>`; }
    else h = `${top(phaseTitle(s), 'SOSPETTI A TURNO', '#F2C14A')}<div class="center"><p class="muted">ORA PARLA</p><h1>${esc(s.speaker ? s.speaker.name : '…')}</h1><p class="note">${s.suspectOf ? 'Sospetta di <b>' + esc(s.suspectOf) + '</b>' : 'Ascolta bene: chi accusa chi?'}</p></div>${cardLink()}`;
  }
  else if (ph === 'd_discussione') h = `${top(phaseTitle(s), 'DISCUSSIONE', '#F2C14A')}<div class="center"><h1>Discussione libera</h1><div class="timer"><b data-t>${fmt(left()) || '…'}</b><span class="muted">rimasti</span></div><p class="note">Tutti contro tutti. Poi si vota.</p></div>${cardLink()}`;
  else if (s.vote) h = voteScreen(s, s.vote.options, s.vote.mine, 'vote', 'Chi vuoi cacciare dal villaggio?', 'Nessuno vede il tuo voto finché il gufo non lo legge.', 'VOTO SEGRETO', '#3FA66B', '#fff');
  else if (ph === 'd_lettura') h = `${top(phaseTitle(s), 'ECCO I VOTI', '#E2552B', '#fff')}<div class="center"><h2>Il gufo legge i voti</h2><p class="note">Guarda la TV.</p></div>`;
  else if (s.bring) {
    const b = s.bring;
    if (b.done) h = `${top(phaseTitle(s), 'FACCIA A FACCIA', '#D7262B', '#fff')}<div class="center"><h2>${b.mine ? 'Porti con te ' + esc((s.players.find(p => p.id === b.mine) || {}).name) : 'Vai da solo'}</h2><p class="note">Aspetta la scelta dell'altro.</p></div>`;
    else h = `${top(phaseTitle(s), 'FACCIA A FACCIA', '#D7262B', '#fff')}<div class="box red"><b style="color:#FFB8A0">${b.other ? 'Sei al faccia a faccia con ' + esc(b.other) : 'Sei l\'unico votato'}</b><span class="note">Puoi portare con te una persona che secondo te merita di essere votata. Non sei obbligato.</span></div>
      <h2>Chi porti con te?</h2>${optList(b.options)}<div class="bottom"><button class="btn red" id="bringB" ${sel ? '' : 'disabled'}>${sel ? 'Porto ' + esc((b.options.find(o => o.id === sel) || {}).name) : 'Scegli qualcuno'}</button><button class="btn ghost" id="alone">No, vado da solo</button></div>`;
  }
  else if (ph === 'd_porta') h = `${top(phaseTitle(s), 'FACCIA A FACCIA', '#D7262B', '#fff')}<div class="center"><h2>${esc((s.ballot || []).join(' e '))} sono al faccia a faccia</h2><p class="note">Stanno scegliendo se portarsi dietro qualcuno… magari proprio te.</p></div>`;
  else if (ph === 'd_faccia') { const inB = (s.ballot || []).includes(m.name); h = `${top(phaseTitle(s), 'FACCIA A FACCIA', '#D7262B', '#fff')}<div class="center"><h1>${inB ? 'Difenditi!' : 'Faccia a faccia'}</h1><div class="timer"><b data-t>${fmt(left()) || '…'}</b><span class="muted">rimasti</span></div><p class="note">Al faccia a faccia: ${esc((s.ballot || []).join(', '))}.${inB ? '' : ' Fai le tue domande!'}</p></div>`; }
  else if (ph === 'd_spareggio' && s.speaker) {
    if (s.speaker.id === m.id) h = `${top(phaseTitle(s), 'BALLOTTAGGIO', '#E2552B', '#fff')}<div class="center"><span class="muted" style="letter-spacing:1px">TOCCA A TE, ${esc(m.name.toUpperCase())}</span><h1>Difenditi!</h1>
      <div class="timer"><b data-t>${fmt(left()) || '…'}</b><span class="muted">secondi rimasti</span></div><p class="note">Sei a pari per l'ultimo posto del faccia a faccia. Convinci tutti a non votarti.</p></div>
      <div class="bottom"><button class="btn big" id="done" style="background:#F2C14A">Ho finito</button></div>`;
    else h = `${top(phaseTitle(s), 'BALLOTTAGGIO', '#E2552B', '#fff')}<div class="center"><p class="muted">SI DIFENDE</p><h1>${esc(s.speaker.name)}</h1><p class="note">Ascolta bene: tra poco voti chi va al ballottaggio.</p></div>`;
  }
  else if (s.svote) h = voteScreen(s, s.svote.options, s.svote.mine, 'svote', 'Ballottaggio: chi va al faccia a faccia?', 'Pareggio per l\'ultimo posto. Si vota solo tra chi è a pari.' + (s.svote.inTie ? " Il tuo nome non c'è: non puoi votarti." : ''), 'BALLOTTAGGIO', '#E2552B', '#fff');
  else if (s.bvote) h = voteScreen(s, s.bvote.options, s.bvote.mine, 'bvote', 'Chi deve uscire?', 'Si vota solo tra chi è al faccia a faccia.' + (s.bvote.inBallot ? " Il tuo nome non c'è: non puoi votarti." : ''), 'FACCIA A FACCIA', '#D7262B', '#fff');
  else if (ph === 'd_ballvoto') h = `${top(phaseTitle(s), 'FACCIA A FACCIA', '#D7262B', '#fff')}<div class="center"><h1>Il villaggio vota</h1><p class="note">Sei al faccia a faccia: come nel gioco originale, tu non voti. Incrocia le dita…</p></div>`;
  else if (ph === 'd_ultima') {
    if (s.out && s.out.id === m.id) h = `${top(phaseTitle(s), 'ESCI', '#D7262B', '#fff')}<div class="center"><h1>Il villaggio ti caccia</h1><p class="note">Esci in silenzio: da adesso <b>non puoi più parlare</b>, né dire chi eri.</p></div>`;
    else h = `${top(phaseTitle(s), 'ESCE', '#D7262B', '#fff')}<div class="center"><p class="muted">ESCE</p><h1>${esc(s.out ? s.out.name : '')}</h1><p class="note">Esce in silenzio, senza ultima parola.</p></div>`;
  }
  else h = `${top(phaseTitle(s), '')}<div class="center"><p class="note">Guarda la TV.</p></div>${cardLink()}`;

  if (s.beve) showNotes = false;
  if (showNotes && (!ph.startsWith('n_') || s.seer || s.guard || s.medium || s.civetta || s.oste || s.mito || s.wolf)) h += notesPanel(s); else if (!showCard && !s.beve) h += notesFab(s);
  if (showCard && m.role && m.alive) h += `<div class="mycard" id="mycard"><p class="note" style="text-align:center;margin:4px 0">${peek ? 'Tocca di nuovo per coprirla.' : 'Tocca la carta per girarla, senza farti vedere.'}</p>${cardHtml(m.role, peek)}<button class="btn ghost" id="hideCard" style="max-width:300px">Nascondi</button></div>`;
  // conserva il testo che stai scrivendo e lo scroll della chat
  const inp = $('msg'); if (inp) chatDraft = inp.value;
  const act = document.activeElement, actId = act && act.id && (act.tagName === 'INPUT' || act.tagName === 'TEXTAREA') ? act.id : null;
  const caret = actId ? [act.selectionStart, act.selectionEnd] : null;
  const vb0 = document.querySelector('.vbody'), vScroll = vb0 ? vb0.scrollTop : 0;
  A.innerHTML = h;
  bind();
  if (actId && $(actId)) { const n = $(actId); n.focus(); try { n.setSelectionRange(caret[0], caret[1]); } catch (e) {} }
  const vb2 = document.querySelector('.vbody'); if (vb2) vb2.scrollTop = vScroll;
}
// fine partita: chi ha offerto da bere, quante volte e a chi
function osteEnd(o) {
  if (!o) return '';
  return `<h2 class="locT">La locanda</h2><div class="roles loc">${o.rows.map(r => `<div><span>${r.owl ? '🦉' : '<img class="mug" src="img/boccale-oste.webp" alt="">'} ${esc(r.who)}<small>${r.to.length ? 'a ' + esc(r.to.join(', ')) : 'non ha offerto a nessuno'}</small></span><b>${r.n}</b></div>`).join('')}</div>${o.top.length ? `<p class="note">${o.top.length > 1 ? 'I più bevuti' : 'Il più bevuto'}: <b>${esc(o.top.join(', '))}</b>, ${o.max} ${o.max === 1 ? 'sorso' : 'sorsi'}${o.top.length > 1 ? ' a testa' : ''}</p>` : ''}`;
}
function cardLink() { return st && st.me && st.me.alive && st.me.role ? `<div class="bottom"><button class="linkbtn" id="showCard">Rivedi la mia carta</button></div>` : ''; }
function voteScreen(s, opts, mine, kind, q, note, pill, col, fg) {
  if (mine) return `${top(phaseTitle(s), pill, col, fg)}<div class="center"><h2>Hai votato ${esc((opts.find(o => o.id === mine) || {}).name)}</h2><p class="note">Aspetta gli altri. Il gufo leggerà i voti uno alla volta.</p></div>`;
  return `${top(phaseTitle(s), pill, col, fg)}<div><p class="muted" style="margin:0">Ciao ${esc(s.me.name)}</p><h1>${q}</h1><p class="note">${note}</p></div>${optList(opts)}<div class="bottom"><button class="btn" id="voteB" data-kind="${kind}" ${sel ? '' : 'disabled'}>${sel ? 'Conferma: voto ' + esc((opts.find(o => o.id === sel) || {}).name) : 'Scegli un nome'}</button></div>`;
}
function bind() {
  document.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { sel = b.dataset.sel; render(); });
  const f = $('flip'); if (f && (st.phase === 'reveal' || st.osteNew)) f.onclick = () => { const seenOk = st.me && st.me.seen && !st.osteNew; if (flipped && !seenOk) return; flipped = !flipped; render(); };
  else if (f) f.onclick = () => { peek = !peek; render(); };
  const seen = $('seen'); if (seen) seen.onclick = () => { send({ t: 'seen' }); flipped = false; };
  document.querySelectorAll('[data-wolf]').forEach(b => b.onclick = () => { wsel = b.dataset.wolf; render(); });
  const wo = $('wolfOk'); if (wo) wo.onclick = () => { send({ t: 'wolfPick', target: wsel }); };
  const sb = $('sendB'), mi = $('msg');
  if (sb) { const go = () => { const t = mi.value.trim(); if (t) { send({ t: 'chat', text: t }); chatDraft = ''; mi.value = ''; } }; sb.onclick = go; mi.onkeydown = e => { if (e.key === 'Enter') go(); }; mi.oninput = () => chatDraft = mi.value; }
  const ch = $('chat'); if (ch) ch.scrollTop = ch.scrollHeight;
  const ok = $('ok'); if (ok) ok.onclick = () => { if (!sel) return; send({ t: st.seer ? 'seerPick' : 'guardPick', target: sel }); };
  const mo = $('mitoOk'); if (mo) mo.onclick = () => { if (sel) send({ t: 'mitoPick', target: sel }); };
  const os = $('osteOk'); if (os) os.onclick = () => { if (osel.length) send({ t: 'ostePick', targets: osel }); };
  document.querySelectorAll('[data-ost]').forEach(b => b.onclick = () => { const id = b.dataset.ost, mx = st.oste.max; osel = osel.includes(id) ? osel.filter(x => x !== id) : mx === 1 ? [id] : osel.length < mx ? [...osel, id] : osel; render(); });
  const bv = $('bevuto'); if (bv) bv.onclick = () => send({ t: 'bevuto' });
  const osn = $('osteSeen'); if (osn) osn.onclick = () => { send({ t: 'osteSeen' }); flipped = false; };
  const oo = $('owlOk'); if (oo) oo.onclick = () => { if (sel) send({ t: 'owlPick', target: sel }); };
  const mok = $('mok'); if (mok) mok.onclick = () => { mok.disabled = true; mok.classList.add('green'); mok.textContent = '✓ Fatto: rimetti la benda'; send({ t: 'mediumOk' }); };
  const done = $('done'); if (done) done.onclick = () => { send({ t: 'done' }); done.disabled = true; done.textContent = 'Fatto!'; };
  const vb = $('voteB'); if (vb) vb.onclick = () => { if (sel) send({ t: vb.dataset.kind, target: sel }); };
  const bb = $('bringB'); if (bb) bb.onclick = () => { if (sel) send({ t: 'bring', target: sel }); };
  const al = $('alone'); if (al) al.onclick = () => send({ t: 'bring', target: null });
  document.querySelectorAll('[data-sus]').forEach(b => b.onclick = () => send({ t: 'suspect', target: b.dataset.sus }));
  const so = $('susOk'); if (so) so.onclick = () => { send({ t: 'vote', target: st.turn.suspect }); so.disabled = true; };
  const sn = $('susNone'); if (sn) sn.onclick = () => send({ t: 'suspect', target: null });
  const sc = $('showCard'); if (sc) sc.onclick = () => { showCard = true; render(); };
  const hc = $('hideCard'); if (hc) hc.onclick = () => { showCard = false; render(); };
  const chn = $('changeName'); if (chn) chn.onclick = () => { send({ t: 'leave' }); me = null; localStorage.removeItem(KEY); st = null; render(); };
  const nf = $('notesFab'); if (nf) fabSetup(nf);
  const cn = $('closeNotes'); if (cn) cn.onclick = () => { showNotes = false; render(); };
  document.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { saveNote(b.dataset.tag, 'tag', b.dataset.v); render(); });
  document.querySelectorAll('[data-note]').forEach(t => { t.oninput = () => { saveNote(t.dataset.note, 'text', t.value); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }; t.style.height = 'auto'; t.style.height = (t.scrollHeight || 40) + 'px'; });
  pressFx();
}
// niente zoom (né con due dita né col doppio tocco), come in un'app
['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
// ogni tasto fa vedere subito che l'hai premuto: si schiaccia, vibra un attimo e, se manda una scelta, diventa verde con la spunta
const SEND_BTNS = ['seen', 'bevuto', 'osteSeen', 'osteOk', 'wolfOk', 'ok', 'mitoOk', 'owlOk', 'done', 'voteB', 'bringB', 'alone', 'susOk', 'candY', 'candN', 'wdone', 'safeOk'];
// nuvoletta del taccuino: tocco = apre, trascini = la sposti dove vuoi (il telefono si ricorda il posto)
const FAB = { active: false, pending: false, key: 'lupus-notes-fab-pos' };
function fabPlace(nf, x, y) {
  const sz = nf.offsetWidth || 62, W = innerWidth, H = innerHeight;
  x = Math.max(4, Math.min(W - sz - 4, x)); y = Math.max(4, Math.min(H - sz - 4, y));
  nf.style.left = x + 'px'; nf.style.top = y + 'px'; nf.style.right = 'auto'; nf.style.bottom = 'auto';
}
function fabSetup(nf) {
  try { const p = JSON.parse(localStorage.getItem(FAB.key) || 'null'); if (p) fabPlace(nf, p.x * innerWidth, p.y * innerHeight); } catch (e) {}
  let st = null, moved = false;
  const end = open => {
    if (!st) return; st = null; nf.classList.remove('drag'); FAB.active = false;
    if (moved) { const r = nf.getBoundingClientRect(); try { localStorage.setItem(FAB.key, JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight })); } catch (e) {} }
    if (open && !moved) { showNotes = true; FAB.pending = false; render(); }
    else if (FAB.pending) { FAB.pending = false; render(); }
  };
  nf.addEventListener('pointerdown', e => { const r = nf.getBoundingClientRect(); st = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; moved = false; FAB.active = true; try { nf.setPointerCapture(e.pointerId); } catch (er) {} });
  nf.addEventListener('pointermove', e => {
    if (!st) return;
    if (!moved && Math.hypot(e.clientX - st.sx, e.clientY - st.sy) < 8) return;
    moved = true; nf.classList.add('drag'); fabPlace(nf, e.clientX - st.dx, e.clientY - st.dy); e.preventDefault();
  });
  nf.addEventListener('pointerup', () => end(true));
  nf.addEventListener('pointercancel', () => end(false));
}

function pressFx() {
  document.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', () => { b.classList.add('tap'); if (navigator.vibrate) navigator.vibrate(25); setTimeout(() => b.classList.remove('tap'), 180); }));
  SEND_BTNS.forEach(id => { const b = $(id); if (!b || !b.onclick) return; const f = b.onclick; b.onclick = e => { if (b.disabled) return; f.call(b, e); b.classList.add('sent'); b.disabled = true; if (!/^✓/.test(b.textContent)) b.textContent = '✓ ' + b.textContent.trim(); }; });
}
// schermo sempre acceso durante la partita
let lock = null;
async function wake() { try { if ('wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch (e) {} }
document.addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

if (DEMO) {
  // modalità dimostrazione per la spiegazione delle regole: la TV manda le schermate, il telefono non si collega a niente
  document.documentElement.style.overflow = 'hidden';
  window.addEventListener('message', e => {
    const d = e.data || {}; if (d.t !== 'demo') return;
    if (d.join) { me = null; st = null; render(); const nm = $('nm'); if (nm) nm.value = d.join; return; }
    me = { pid: d.state.me.id, name: d.state.me.name }; st = d.state;
    sel = d.sel || null; osel = d.osel || []; wsel = d.wsel || null; flipped = !!d.flipped; chatDraft = d.draft || ''; showNotes = !!d.notes; showCard = false;
    timerEnd = d.state.timerLeft == null ? null : Date.now() + d.state.timerLeft;
    render();
    document.querySelectorAll('button,input').forEach(b => b.style.pointerEvents = 'none');
  });
} else { connect(); render(); }
})();
