// Audio del gioco: voce del gufo, effetti e musica.
// La voce per ora usa quella del browser; in futuro si collegherà ElevenLabs (vedi speak()).
// Effetti e musica sono sintetizzati dal browser: nessun file, nessun costo.
window.AUDIO = (() => {
  let ctx = null, master, musicGain, sfxGain, music = null, muted = false, musicVol = 0.18;
  // NOTTE FORTE: musica più alta + fuoco e vento, per coprire il rumore di chi si toglie la benda
  let coverGain = null, cover = null, night = false, dipUntil = 0;
  let nightVol = (() => { try { const v = parseFloat(localStorage.getItem('lupus-night-vol')); return isNaN(v) ? 0.8 : Math.max(0, Math.min(1, v)); } catch (e) { return 0.8; } })();
  let speakingCount = 0, paused = false;
  const queue = [];

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = musicVol; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.8; sfxGain.connect(master);
    coverGain = ctx.createGain(); coverGain.gain.value = 0; coverGain.connect(master);
    if (night) startCover();
  }

  function duck(on) {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    const dip = Date.now() < dipUntil;
    const base = night ? Math.max(musicVol, 0.18 + nightVol * 0.5) : musicVol;
    musicGain.gain.setTargetAtTime(dip ? 0.02 : on ? (night ? base * 0.08 : musicVol * 0.25) : base, t, on ? 0.12 : 0.5);
    if (coverGain) { coverGain.gain.cancelScheduledValues(t); coverGain.gain.setTargetAtTime(!night || dip ? 0 : (on ? nightVol * 0.04 : nightVol), t, on ? 0.12 : 0.6); }
  }
  // fuoco che scoppietta + vento: rumore "pieno", copre bene fruscii e passi
  function startCover() {
    if (!ctx || cover) return;
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // rumore "marrone"
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    const wind = ctx.createGain(); wind.gain.value = 0.7;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.09; lfoG.gain.value = 0.3; lfo.connect(lfoG); lfoG.connect(wind.gain);
    src.connect(lp); lp.connect(wind); wind.connect(coverGain); src.start(); lfo.start();
    const white = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate), wd = white.getChannelData(0); for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
    const crackle = setInterval(() => { // scoppiettii del falò
      if (paused || Math.random() > 0.45) return;
      const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
      s.buffer = white; hp.type = 'highpass'; hp.frequency.value = 1200 + Math.random() * 2500;
      g.gain.setValueAtTime(0.25 + Math.random() * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.05);
      s.connect(hp); hp.connect(g); g.connect(coverGain); s.start(t); s.stop(t + 0.1);
    }, 110);
    cover = { src, lfo, crackle };
  }
  function stopCover() { if (!cover) return; try { cover.src.stop(); cover.lfo.stop(); } catch (e) {} clearInterval(cover.crackle); cover = null; }
  function setNight(on) { night = !!on; if (on) startCover(); duck(speakingCount > 0); if (!on) setTimeout(() => { if (!night) stopCover(); }, 1500); }
  function nightDip(ms) { dipUntil = Date.now() + ms; duck(speakingCount > 0); setTimeout(() => duck(speakingCount > 0), ms + 50); }
  function setNightVol(v) { nightVol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('lupus-night-vol', String(nightVol)); } catch (e) {} duck(speakingCount > 0); }
  function getNightVol() { return nightVol; }
  let voiceIn = null;
  function boost(a) { // passa la voce del gufo da un amplificatore con compressore: più forte, senza gracchiare
    if (!ctx || ctx.state !== 'running') return; // se l'audio del gioco non è ancora partito, la voce esce normale
    try {
      if (!voiceIn) {
        voiceIn = ctx.createGain(); voiceIn.gain.value = 2.2;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
        const out = ctx.createGain(); out.gain.value = 1.1;
        voiceIn.connect(comp); comp.connect(out); out.connect(master);
      }
      ctx.createMediaElementSource(a).connect(voiceIn);
    } catch (e) {}
  }
  function setMusicQuiet(q) { musicVol = q ? 0.05 : 0.18; duck(speakingCount > 0); }

  // ---------- VOCE ----------
  let voice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('it'));
    voice = vs.find(v => /google/i.test(v.name)) || vs.find(v => /luca|cosimo|diego|male|uomo/i.test(v.name)) || vs[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  // Chrome a volte "perde" la voce: l'utterance va tenuta in memoria e il motore va tenuto sveglio.
  const live = new Set(); let keepAlive = null;
  function speakBrowser(text, onEnd) {
    if (!('speechSynthesis' in window) || muted) { setTimeout(() => onEnd && onEnd(), Math.min(6000, 60 * text.length)); return; }
    try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT'; if (voice) u.voice = voice;
    u.rate = 0.95; u.pitch = 0.8;
    live.add(u);
    speakingCount++; duck(true);
    let done = false, started = false;
    const fin = () => { if (done) return; done = true; live.delete(u); clearTimeout(t1); clearTimeout(t2); speakingCount = Math.max(0, speakingCount - 1); if (!speakingCount) { duck(false); clearInterval(keepAlive); keepAlive = null; } onEnd && onEnd(); };
    u.onstart = () => { started = true; };
    u.onend = fin; u.onerror = fin;
    // se la voce non parte entro 2 s, riprova una volta; in ogni caso non si blocca mai il gioco
    const t1 = setTimeout(() => { if (!started && !done) { try { speechSynthesis.cancel(); speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) {} } }, 2000);
    const t2 = setTimeout(fin, 6000 + 95 * text.length);
    if (!keepAlive) keepAlive = setInterval(() => { try { if (speechSynthesis.speaking && !paused) { speechSynthesis.pause(); speechSynthesis.resume(); } } catch (e) {} }, 9000);
    speechSynthesis.speak(u);
  }
  // ---------- voce vera del gufo (ElevenLabs) ----------
  // La chiave resta solo su questo computer (localStorage), non va mai online né ai telefoni.
  const EL_KEY = 'lupus-el-key', EL_VOICE = 'lupus-el-voice', EL_WORKER = 'lupus-el-worker', CACHE = 'gufo-voce-v1';
  // indirizzo della "cassaforte" su Cloudflare: la chiave sta lì, nascosta, e funziona da qualsiasi computer
  const DEFAULT_WORKER = '';
  const el = {
    get key() { try { return localStorage.getItem(EL_KEY) || ''; } catch (e) { return ''; } },
    get voice() { try { return localStorage.getItem(EL_VOICE) || ''; } catch (e) { return ''; } },
    get worker() { try { return (localStorage.getItem(EL_WORKER) || DEFAULT_WORKER).replace(/\/+$/, ''); } catch (e) { return DEFAULT_WORKER; } },
    setWorker(u) { try { u ? localStorage.setItem(EL_WORKER, u) : localStorage.removeItem(EL_WORKER); } catch (e) {} },
    get on() { return !!(this.worker || this.key); },
    set(key, voice) { try { key ? localStorage.setItem(EL_KEY, key) : localStorage.removeItem(EL_KEY); voice ? localStorage.setItem(EL_VOICE, voice) : localStorage.removeItem(EL_VOICE); } catch (e) {} },
    failed: false
  };
  let current = null; // audio che sta suonando
  async function resolveVoice() {
    let v = el.voice.trim();
    if (/^[A-Za-z0-9]{18,}$/.test(v)) return v;           // è già un ID
    const want = (v || 'Gufo').toLowerCase();               // altrimenti cerco per nome
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': el.key } });
    if (!r.ok) throw new Error('voci ' + r.status);
    const list = (await r.json()).voices || [];
    const found = list.find(x => (x.name || '').toLowerCase() === want) || list.find(x => (x.name || '').toLowerCase().includes(want));
    if (!found) throw new Error('voce non trovata');
    try { localStorage.setItem(EL_VOICE, found.voice_id); } catch (e) {}
    return found.voice_id;
  }
  async function ttsBlob(text) {
    if (el.worker) {
      const id = 'https://gufo.local/w/' + encodeURIComponent(text);
      let cache = null;
      try { cache = await caches.open(CACHE); const hit = await cache.match(id); if (hit) return await hit.blob(); } catch (e) {}
      const r = await fetch(el.worker, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (!r.ok) throw new Error('cassaforte ' + r.status + ' ' + (await r.text()).slice(0, 120));
      const blob = await r.blob();
      try { if (cache) await cache.put(id, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (e) {}
      return blob;
    }
    const voice = await resolveVoice();
    const id = 'https://gufo.local/' + voice + '/' + encodeURIComponent(text);
    let cache = null;
    try { cache = await caches.open(CACHE); const hit = await cache.match(id); if (hit) return await hit.blob(); } catch (e) {}
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': el.key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.55, similarity_boost: 0.8 } })
    });
    if (!r.ok) throw new Error('tts ' + r.status);
    const blob = await r.blob();
    try { if (cache) await cache.put(id, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (e) {}
    return blob;
  }
  // prepara una frase in anticipo (es. il nome di chi entra), senza farla sentire
  function prepare(text) { if (el.on && !el.failed) ttsBlob(text).catch(() => {}); }
  async function speakEleven(text, onEnd) {
    speakingCount++; duck(true);
    let done = false;
    const fin = () => { if (done) return; done = true; if (current && current.a === a) current = null; speakingCount = Math.max(0, speakingCount - 1); if (!speakingCount) duck(false); onEnd && onEnd(); };
    const a = new Audio(); boost(a);
    current = { a, fin };
    try {
      const blob = await ttsBlob(text);
      if (done) return;
      a.src = URL.createObjectURL(blob);
      a.volume = 1;
      a.onended = () => { URL.revokeObjectURL(a.src); fin(); };
      a.onerror = fin;
      await a.play();
    } catch (e) {
      console.warn('voce ElevenLabs non disponibile, uso quella del browser', e);
      if (String(e).match(/401|403|voce non trovata|voci 4/)) el.failed = true;
      if (!done) { done = true; current = null; speakingCount = Math.max(0, speakingCount - 1); speakBrowser(text, onEnd); }
    }
  }
  function speak(text, onEnd) {
    if (muted) { setTimeout(() => onEnd && onEnd(), Math.min(6000, 60 * text.length)); return; }
    if (el.on && !el.failed) return speakEleven(text, onEnd);
    speakBrowser(text, onEnd);
  }
  async function testVoice() {
    el.failed = false;
    const b = await ttsBlob('Buonasera, miei cari amici. Il villaggio vi aspetta.');
    const a = new Audio(URL.createObjectURL(b)); boost(a); await a.play(); return true;
  }
  function stopSpeech() { if ('speechSynthesis' in window) speechSynthesis.cancel(); if (current) { try { current.a.pause(); } catch (e) {} current.fin(); } }
  function pauseSpeech(p) { paused = p; if (p) stopSpeech(); }

  // ---------- EFFETTI ----------
  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, glideTo = null) {
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.2, when = 0, filterFreq = 1200, type = 'bandpass') {
    const t = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t);
  }
  const SFX = {
    gufo() { tone(420, 0.35, 'sine', 0.25, 0, 360); tone(400, 0.6, 'sine', 0.25, 0.45, 330); },
    ululato() {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1400;
      o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(520, t + 0.7); o.frequency.linearRampToValueAtTime(500, t + 2.2); o.frequency.linearRampToValueAtTime(300, t + 3.0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.5); g.gain.linearRampToValueAtTime(0.15, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = 8; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 3.2);
      o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 3.2);
    },
    campana() { [0, 1.4].forEach(w => { tone(196, 2.6, 'sine', 0.3, w); tone(392, 2.0, 'sine', 0.12, w); tone(588, 1.4, 'sine', 0.06, w); }); },
    fuoco() { for (let i = 0; i < 40; i++) noise(0.05 + Math.random() * 0.08, 0.15 + Math.random() * 0.2, Math.random() * 3, 800 + Math.random() * 3000); noise(3, 0.08, 0, 400, 'lowpass'); },
    tamburo() { tone(90, 0.5, 'sine', 0.6, 0, 45); noise(0.15, 0.25, 0, 200, 'lowpass'); },
    gong() { tone(110, 3.5, 'sine', 0.35); tone(220, 3, 'triangle', 0.1); tone(330, 2, 'sine', 0.06); noise(0.3, 0.1, 0, 300, 'lowpass'); },
    tick() { tone(1200, 0.06, 'square', 0.08); },
    via() { tone(880, 0.25, 'sine', 0.2); },
    festa() { [0, .5, 1, 1.5, 2].forEach((w, i) => { tone(523 + i * 60, 1.2, 'sine', 0.15, w); tone(784, 1.0, 'sine', 0.07, w); }); noise(2.5, 0.08, 0.2, 2500); },
    lupiVincono() { SFX.ululato(); setTimeout(() => SFX.ululato(), 700); setTimeout(() => SFX.ululato(), 1300); }
  };
  function sfx(name) { if (!ctx || muted || paused) return; try { SFX[name] && SFX[name](); } catch (e) {} }

  // ---------- MUSICA ----------
  function startMusic(kind) {
    if (!ctx) return;
    if (music && music.kind === kind) return;
    stopMusic();
    const m = { kind, nodes: [], timer: null };
    if (kind === 'notte') {
      [55, 82.4].forEach(f => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0.25;
        o.connect(g); g.connect(musicGain); o.start(); m.nodes.push(o);
      });
      const notes = [220, 261.6, 293.7, 329.6, 392, 440];
      m.timer = setInterval(() => { if (paused) return; const f = notes[Math.floor(Math.random() * notes.length)]; note(f, 2.5, 'triangle', 0.12); if (Math.random() < 0.3) note(f / 2, 3, 'sine', 0.1); }, 2200);
    } else {
      const scale = [293.7, 329.6, 392, 440, 493.9, 587.3];
      let step = 0;
      m.timer = setInterval(() => { if (paused) return; const f = scale[(step * 3 + (step % 2)) % scale.length]; note(f, 0.6, 'triangle', 0.14); if (step % 4 === 0) note(146.8, 1.6, 'sine', 0.12); step++; }, 420);
    }
    music = m;
  }
  function note(f, dur, type, vol) {
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function stopMusic() { if (!music) return; clearInterval(music.timer); music.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); music = null; }
  function setPaused(p) { paused = p; pauseSpeech(p); if (ctx) p ? ctx.suspend() : ctx.resume(); }
  function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.9; if (muted) stopSpeech(); return muted; }

  return { init, speak, prepare, testVoice, voiceSettings: el, stopSpeech, sfx, startMusic, stopMusic, setPaused, toggleMute, setMusicQuiet, setNight, nightDip, setNightVol, getNightVol };
})();
