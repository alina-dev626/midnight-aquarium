'use strict';
/* Midnight Aquarium: Forgery Files — game state, tools, modes, scoring. */
const $ = id => document.getElementById(id);
const cvA = $('cvA'), cvB = $('cvB');
const ctxA = cvA.getContext('2d'), ctxB = cvB.getContext('2d');
const TOTAL_CASES = 24, SLIPS_PER_TANK = 14;
const state = {
  mode: 'cases', caseIndex: 0, endlessSeed: 5000,
  tank: null, score: 0, combo: 1, bestCombo: 1,
  timeLeft: 240, playing: false, cleared: new Set(), stars: {},
  uvUntil: 0, flickerUntil: 0, ping: null, wrong: 0, hintsUsed: 0,
  lastTick: 0, startedAt: 0
};
function dailyCaseIndex(){
  const d = new Date();
  const key = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
  return key % TOTAL_CASES;
}
function loadTank(caseIndex){
  state.caseIndex = ((caseIndex % TOTAL_CASES) + TOTAL_CASES) % TOTAL_CASES;
  const seed = state.mode === 'endless' ? state.endlessSeed : null;
  state.tank = buildTank(state.caseIndex, seed);
  markExtras(state.tank);
  state.combo = 1; state.wrong = 0; state.hintsUsed = 0;
  state.timeLeft = state.mode === 'flicker' ? 150 : 240;
  state.playing = true; state.startedAt = performance.now();
  state.uvUntil = 0; state.flickerUntil = 0; state.ping = null;
  $('caseTitle').textContent =
    'Case ' + (state.caseIndex + 1) + ' — ' + state.tank.name +
    ' · suspect: ' + state.tank.suspect.name;
  say(state.tank.suspect.face,
    '“' + state.tank.suspect.excuse + '” — ' + state.tank.suspect.name +
    '. Fourteen slips hide in Exhibit B, inspector.');
  $('casePick').value = String(state.caseIndex);
  renderLedger(); renderGrid(); updateHud(); draw();
}
function say(face, line){
  $('suspectFace').textContent = face;
  $('suspectLine').textContent = line;
}
function remaining(){ return state.tank.slips.filter(s => !s.found).length; }
function updateHud(){
  $('score').textContent = state.score;
  $('combo').textContent = '×' + state.combo;
  $('remain').textContent = remaining();
  const t = Math.max(0, Math.ceil(state.timeLeft));
  $('timer').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  $('timer').className = t <= 30 && state.playing ? 'low' : '';
  const st = state.stars[state.caseIndex] || 0;
  $('progressLine').textContent =
    'Tank ' + (state.caseIndex + 1) + ' of 24 · cleared ' + state.cleared.size +
    '/24 · stars ' + '★'.repeat(st) + '☆'.repeat(3 - st) +
    ' · found ' + (SLIPS_PER_TANK - remaining()) + '/' + SLIPS_PER_TANK;
}
function renderLedger(){
  const ul = $('ledger'); ul.innerHTML = '';
  for (const slip of state.tank.slips){
    const kind = SLIP_KINDS.find(k => k.id === slip.kind);
    const li = document.createElement('li');
    li.textContent = (slip.found ? '✓ ' : '· ') + kind.label;
    if (slip.found) li.className = 'found';
    ul.appendChild(li);
  }
}
function renderGrid(){
  const grid = $('tankGrid'); grid.innerHTML = '';
  for (let i = 0; i < TOTAL_CASES; i++){
    const b = document.createElement('button');
    b.textContent = i + 1;
    if (state.cleared.has(i)) b.className = 'cleared';
    if (i === state.caseIndex) b.classList.add('current');
    b.title = CASE_NAMES[i];
    b.onclick = () => { setMode('cases'); loadTank(i); };
    grid.appendChild(b);
  }
}
function draw(now){
  const t = now || performance.now();
  const uv = t < state.uvUntil;
  const flickering = t < state.flickerUntil || state.mode === 'flicker';
  if (flickering && state.playing){
    const showB = Math.floor(t / 420) % 2 === 1;
    drawTank(ctxA, state.tank, showB ? 'B' : 'A', {uv, flickerSide: showB ? 'B' : 'A', ping: state.ping});
    drawTank(ctxB, state.tank, 'B', {uv, ping: state.ping});
  } else {
    drawTank(ctxA, state.tank, 'A', {uv, ping: state.ping});
    drawTank(ctxB, state.tank, 'B', {uv, ping: state.ping});
  }
  $('toolUv').classList.toggle('on', uv);
  $('toolFlicker').classList.toggle('on', t < state.flickerUntil);
}
function loop(now){
  if (state.playing){
    const dt = Math.min(0.1, (now - state.lastTick) / 1000 || 0);
    state.timeLeft -= dt;
    if (state.ping) state.ping.t += dt * 1.4;
    if (state.ping && state.ping.t > 3) state.ping = null;
    if (state.timeLeft <= 0){ state.timeLeft = 0; loseCase(); }
    updateHud();
  }
  state.lastTick = now;
  draw(now);
  requestAnimationFrame(loop);
}
function canvasPoint(ev, canvas){
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * TANK_W / r.width,
    y: (ev.clientY - r.top) * TANK_H / r.height
  };
}
function onTankClick(ev){
  if (!state.playing) return;
  const p = canvasPoint(ev, ev.currentTarget);
  let best = null, bestD = 46;
  for (const slip of state.tank.slips){
    if (slip.found) continue;
    const d = Math.hypot(slip.x - p.x, slip.y - p.y);
    if (d < bestD){ bestD = d; best = slip; }
  }
  if (best) findSlip(best);
  else wrongClick(p);
}
function findSlip(slip){
  slip.found = true;
  const gained = 100 * state.combo;
  state.score += gained;
  state.combo = Math.min(8, state.combo + 1);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const kind = SLIP_KINDS.find(k => k.id === slip.kind);
  say(state.tank.suspect.face,
    '“' + kind.line + '”  (+' + gained + ' · ' + remaining() + ' slips left)');
  beep(660 + state.combo * 60, 0.09);
  renderLedger(); updateHud(); draw();
  if (remaining() === 0) winCase();
}
function wrongClick(p){
  state.wrong++;
  state.combo = 1;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.ping = {x: p.x, y: p.y, t: 0};
  say('🔎', 'Nothing forged there, inspector. −5s oxygen. The forger thanks you for the distraction.');
  beep(160, 0.14);
  updateHud(); draw();
  if (state.timeLeft <= 0) loseCase();
}
function winCase(){
  state.playing = false;
  const timeBonus = Math.ceil(state.timeLeft) * 2;
  state.score += timeBonus;
  const stars = state.wrong === 0 && state.hintsUsed === 0 ? 3
    : (state.wrong <= 3 ? 2 : 1);
  if (state.mode !== 'endless'){
    state.cleared.add(state.caseIndex);
    state.stars[state.caseIndex] = Math.max(state.stars[state.caseIndex] || 0, stars);
  }
  showOverlay('Case closed — ' + '★'.repeat(stars) + '☆'.repeat(3 - stars),
    state.tank.suspect.name + ' confesses: “Fine. The crown was my idea.”\n' +
    'All 14 slips found · time bonus +' + timeBonus +
    ' · wrong clicks ' + state.wrong + ' · best combo ×' + state.bestCombo +
    '\nCleared ' + state.cleared.size + '/24 tanks · score ' + state.score);
  renderGrid(); updateHud();
}
function loseCase(){
  if (!state.playing) return;
  state.playing = false;
  showOverlay('Out of oxygen',
    remaining() + ' slips are still hiding in ' + state.tank.name + '.\n' +
    state.tank.suspect.name + ' slips away into the kelp… this time.\n' +
    'Tip: the UV lamp makes forged paint glow, and the flicker comparator blinks the forgery into view.');
}
function showOverlay(title, body){
  $('ovTitle').textContent = title;
  $('ovBody').textContent = body;
  $('overlay').hidden = false;
}
function hideOverlay(){ $('overlay').hidden = true; }
let audioCtx = null;
function beep(freq, dur){
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}
function spendTool(cost, msg){
  if (!state.playing) return false;
  state.score = Math.max(0, state.score - cost);
  state.hintsUsed++;
  $('toolMsg').textContent = msg;
  updateHud();
  return true;
}
function setMode(mode){
  state.mode = mode;
  document.querySelectorAll('.mode').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === mode));
}
function init(){
  const pick = $('casePick');
  CASE_NAMES.forEach((name, i) => {
    const opt = document.createElement('option');
    opt.value = i; opt.textContent = (i + 1) + '. ' + name;
    pick.appendChild(opt);
  });
  pick.onchange = () => { setMode('cases'); loadTank(Number(pick.value)); };
  document.querySelectorAll('.mode').forEach(b => {
    b.onclick = () => {
      setMode(b.dataset.mode);
      hideOverlay();
      if (b.dataset.mode === 'daily') loadTank(dailyCaseIndex());
      else if (b.dataset.mode === 'endless'){
        state.endlessSeed = Math.floor(Math.random() * 1e9);
        loadTank(Math.floor(Math.random() * TOTAL_CASES));
      } else loadTank(state.caseIndex);
    };
  });
  $('prevCase').onclick = () => { hideOverlay(); loadTank(state.caseIndex - 1); };
  $('nextCase').onclick = () => { hideOverlay(); loadTank(state.caseIndex + 1); };
  $('ovNext').onclick = () => {
    hideOverlay();
    if (state.mode === 'endless'){
      state.endlessSeed = Math.floor(Math.random() * 1e9);
      loadTank(Math.floor(Math.random() * TOTAL_CASES));
    } else loadTank(state.caseIndex + 1);
  };
  $('ovReplay').onclick = () => { hideOverlay(); loadTank(state.caseIndex); };
  $('toolUv').onclick = () => {
    if (performance.now() < state.uvUntil){
      $('toolMsg').textContent = 'UV lamp already on — no extra charge.'; return;
    }
    if (spendTool(30, 'UV lamp on (−30): forged paint glows violet for 8 seconds. Click the glowing slips.'))
      state.uvUntil = performance.now() + 8000;
  };
  $('toolFlicker').onclick = () => {
    if (performance.now() < state.flickerUntil){
      $('toolMsg').textContent = 'Flicker comparator already running — no extra charge.'; return;
    }
    if (spendTool(30, 'Flicker comparator (−30): Exhibit A blinks into B for 6 seconds. Anything that jumps is a slip.'))
      state.flickerUntil = performance.now() + 6000;
  };
  $('toolSonar').onclick = () => {
    const left = state.tank.slips.filter(s => !s.found);
    if (!left.length || !state.playing) return;
    if (spendTool(80, 'Sonar ping sent. Follow the golden rings.')){
      const s = left[Math.floor(Math.random() * left.length)];
      state.ping = {x: s.x, y: s.y, t: 0};
    }
  };
  $('toolLedger').onclick = () => {
    $('ledgerCard').scrollIntoView({behavior: 'smooth', block: 'nearest'});
    $('toolMsg').textContent = 'Evidence ledger: ' + remaining() +
      ' kinds still hiding — ' +
      state.tank.slips.filter(s => !s.found)
        .map(s => SLIP_KINDS.find(k => k.id === s.kind).label).join(', ') + '.';
  };
  cvA.addEventListener('click', onTankClick);
  cvB.addEventListener('click', onTankClick);
  document.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowRight'){ hideOverlay(); loadTank(state.caseIndex + 1); }
    if (ev.key === 'ArrowLeft'){ hideOverlay(); loadTank(state.caseIndex - 1); }
    if (ev.key === 'u' || ev.key === 'U') $('toolUv').click();
    if (ev.key === 'f' || ev.key === 'F') $('toolFlicker').click();
    if (ev.key === 'h' || ev.key === 'H') $('toolSonar').click();
  });
  loadTank(0);
  requestAnimationFrame(loop);
}
init();
