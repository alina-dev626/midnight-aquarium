'use strict';
/* Procedural tank scenes: 24 seeded cases, 14 forged slips each (336 total).
   Every object is drawn from data, so a slip is a data mutation the player
   can genuinely see and click. */
const TANK_W = 640, TANK_H = 480;
const CASE_NAMES = [
  'The Coral Gallery','Jellyfish Rotunda','The Sunken Vault','Kelp Forest Wing',
  'Octopus Reading Room','The Pearl Exchange','Seahorse Stables','Turtle Observatory',
  'The Ink Library','Anemone Ballroom','The Tide Clock','Crab Counting House',
  'The Lantern Reef','Moray Eel Tunnels','The Glass Cathedral','Starfish Archive',
  'The Bubble Mint','Shark Fin Atrium','The Plankton Observatory','Wreck of the Aurelia',
  'The Moonpool','Pufferfish Pantry','The Deep Trench Exhibit','The Forger’s Own Tank'
];
const SUSPECTS = [
  {face:'🦑', name:'Inkwell the squid', excuse:'I only borrowed the tank key to write poetry.'},
  {face:'🦀', name:'Countess Claw', excuse:'A lady never swaps exhibits. She merely rearranges them.'},
  {face:'🐙', name:'Professor Eight', excuse:'Eight arms, inspector. Which one do you accuse?'},
  {face:'🦈', name:'Mr. Grin', excuse:'I was smiling at the gift shop all night. Ask anyone.'},
  {face:'🐡', name:'Madame Puff', excuse:'I inflate under pressure, not under questioning.'},
  {face:'🦐', name:'Tiny the shrimp', excuse:'I am three centimetres tall. How would I move a coral?'}
];
const SLIP_KINDS = [
  {id:'missing', label:'something vanished', line:'Gone. The forger pocketed it — I never liked that piece anyway.'},
  {id:'extra', label:'something appeared', line:'That was NOT in my tank. Someone planted evidence!'},
  {id:'recolor', label:'wrong colour', line:'Fresh paint. I can smell it from here, and I have no nose.'},
  {id:'resize', label:'wrong size', line:'It shrank? It grew? Either way, not my exhibit.'},
  {id:'flip', label:'facing the wrong way', line:'Turned around like it is hiding something. Suspicious.'},
  {id:'shift', label:'moved from its spot', line:'Nobody touches my arrangement. Nobody.'},
  {id:'stripes', label:'stripe count changed', line:'Count the stripes, inspector. The forger cannot.'},
  {id:'glow', label:'glow switched', line:'The lights, inspector. Always check the lights.'},
  {id:'tilt', label:'tilted askew', line:'Crooked. I keep everything level. Everything.'},
  {id:'eyes', label:'eyes changed', line:'It is looking at you now. It never looked at anyone.'},
  {id:'pattern', label:'pattern swapped', line:'Dots for stripes? Amateur hour.'},
  {id:'crown', label:'crown added or stolen', line:'A crown?! In MY tank? …Actually it suits him.'}
];
const PALETTES = [
  ['#ff8c42','#ffd166','#ef476f','#06d6a0','#118ab2','#f78c6b'],
  ['#f72585','#b5179e','#7209b7','#4361ee','#4cc9f0','#ffd60a'],
  ['#2ec4b6','#e71d36','#ff9f1c','#fdfffc','#011627','#8ac926'],
  ['#ff6b6b','#feca57','#48dbfb','#1dd1a1','#f368e0','#ff9ff3']
];
function mulberry(seed){
  let a = seed >>> 0;
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const OBJECT_TYPES = ['fish','fish','fish','jelly','seahorse','turtle','crab','star','shell','coral','plant','rock','chest','lantern','anemone','bubbleCol'];
function buildTank(caseIndex, endlessSeed){
  const seed = endlessSeed != null ? endlessSeed : 1000 + caseIndex * 7919;
  const rnd = mulberry(seed);
  const palette = PALETTES[caseIndex % PALETTES.length];
  const hueShift = (caseIndex * 23) % 70 - 35;
  const objects = [];
  const cols = 8, rows = 6;
  for (let i = 0; i < cols * rows; i++){
    const gx = i % cols, gy = Math.floor(i / cols);
    const type = OBJECT_TYPES[Math.floor(rnd() * OBJECT_TYPES.length)];
    objects.push({
      id: i, type,
      x: 48 + gx * 78 + (rnd() * 34 - 17),
      y: 52 + gy * 72 + (rnd() * 30 - 15),
      s: 0.75 + rnd() * 0.7,
      color: palette[Math.floor(rnd() * palette.length)],
      color2: palette[Math.floor(rnd() * palette.length)],
      flip: rnd() < 0.5 ? 1 : -1,
      tilt: (rnd() * 0.24 - 0.12),
      stripes: 1 + Math.floor(rnd() * 4),
      glow: rnd() < 0.3,
      eyes: rnd() < 0.5 ? 'open' : 'sleepy',
      pattern: rnd() < 0.5 ? 'stripes' : 'dots',
      crown: false, present: true
    });
  }
  /* choose 14 slips, kinds cycle so all 12 kinds appear across a case */
  const order = objects.map(o => o.id);
  for (let i = order.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const kindOrder = SLIP_KINDS.map(k => k.id);
  for (let i = kindOrder.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1));
    [kindOrder[i], kindOrder[j]] = [kindOrder[j], kindOrder[i]];
  }
  const forged = objects.map(o => ({...o}));
  const slips = [];
  for (let n = 0; n < 14; n++){
    const obj = forged[order[n]];
    const kind = kindOrder[n % kindOrder.length];
    applySlip(obj, kind, palette, rnd);
    slips.push({objectId: obj.id, kind, x: obj.x, y: obj.y, found: false});
  }
  return {
    caseIndex, seed, hueShift, palette,
    name: CASE_NAMES[caseIndex % CASE_NAMES.length],
    suspect: SUSPECTS[caseIndex % SUSPECTS.length],
    real: objects, forged, slips,
    decorSeed: seed * 31 + 7
  };
}
function applySlip(obj, kind, palette, rnd){
  switch (kind){
    case 'missing': obj.present = false; break;
    case 'extra': obj.present = true; obj.extraOnly = true; obj.s *= 1.25; break;
    case 'recolor': {
      let c = palette[Math.floor(rnd() * palette.length)];
      if (c === obj.color) c = palette[(palette.indexOf(c) + 2) % palette.length];
      obj.color = c; break;
    }
    case 'resize': obj.s *= (rnd() < 0.5 ? 0.55 : 1.6); break;
    case 'flip': obj.flip *= -1; break;
    case 'shift': obj.x += (rnd() < 0.5 ? -34 : 34); obj.y += (rnd() < 0.5 ? -22 : 22); break;
    case 'stripes': obj.stripes = obj.stripes >= 4 ? 1 : obj.stripes + 2; break;
    case 'glow': obj.glow = !obj.glow; break;
    case 'tilt': obj.tilt += 0.55; break;
    case 'eyes': obj.eyes = obj.eyes === 'open' ? 'sleepy' : 'open'; break;
    case 'pattern': obj.pattern = obj.pattern === 'stripes' ? 'dots' : 'stripes'; break;
    case 'crown': obj.crown = true; break;
  }
}
/* For 'extra' slips the real tank must NOT show the object. */
function markExtras(tank){
  for (const slip of tank.slips){
    if (slip.kind === 'extra'){
      const real = tank.real.find(o => o.id === slip.objectId);
      if (real) real.present = false;
    }
  }
}
