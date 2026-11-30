// "Pesan dari Nomorku Sendiri" — Fakta Flix horror chat story.
// Hero: Blender-modelled Dimas v2 (dimas.glb, posed by worldAt -> hero3d
// in main.js). Chat shots use the GENERIC chat module (never WhatsApp
// branding). One shot per sentence, 13 shots.
//
// TIMING IS MEASURED (voiceover voice.mp3, 50.52 s, 1516 frames):
// python3 timing.py voice.mp3 script.txt --out work (silence-align,
// cost 1.60). Shot boundaries sit mid-gap in the 11-18 f silences
// between sentences, so no sentence is cut mid-word.
export const FPS = 30, TOTAL = 1516, DECK = 6;
export const SHOTS = [
  { id: 's1',  a: 0,    b: 83,   light: 'night', set: 'bed',    expr: 'neutral' },
  { id: 's2',  a: 84,   b: 228,  light: 'night', set: 'chat',   expr: null },
  { id: 's3',  a: 229,  b: 393,  light: 'day',   set: 'street', expr: 'grin' },
  { id: 's4',  a: 394,  b: 491,  light: 'night', set: 'bed',    expr: 'neutral' },
  { id: 's5',  a: 492,  b: 619,  light: 'night', set: 'chat',   expr: null },
  { id: 's6',  a: 620,  b: 748,  light: 'day',   set: 'lift',   expr: 'neutral' },
  { id: 's7',  a: 749,  b: 854,  light: 'night', set: 'bed',    expr: 'worried' },
  { id: 's8',  a: 855,  b: 949,  light: 'night', set: 'bed',    expr: 'neutral' },
  { id: 's9',  a: 950,  b: 1076, light: 'night', set: 'chat',   expr: null },
  { id: 's10', a: 1077, b: 1188, light: 'night', set: 'bed',    expr: 'nervous' },
  { id: 's11', a: 1189, b: 1277, light: 'night', set: 'bed',    expr: 'shock' },
  { id: 's12', a: 1278, b: 1426, light: 'night', set: 'bed',    expr: 'neutral' },
  { id: 's13', a: 1427, b: 1515, light: 'night', set: 'bed',    expr: 'nervous' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18 },
  // night preset from leak-bali (story.js), plus water colours (main.js
  // applyLight always sets the water uniforms, so they must exist).
  // Round-2 fix: az 140 still left the hero in the bedroom west wall's
  // shadow (sun from the west, wall top y=9.6). az 90 puts the sun due
  // south, straight onto the hero's front, shadows falling north away
  // from him; lighter hemi colours lift the night floor overall.
  night: { az: 90, el: 40, sky: '#4a5878', ground: '#3a3a52', hemi: 1.1, sun: '#a8c0ff', sunI: 1.8, fog: '#1c2440', fogNear: 60, fogFar: 700,
    skyTop: '#0d1430', skyHor: '#2c3a5e', sunDisc: '#e8eeff', sunSize: 0.004, sat: 1.05, vig: 0.35, shadowExt: 18,
    waterDeep: '#0e2a44', waterShal: '#1d4a66', glint: '#cfe4ff' },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- chat ----------
// Three incoming messages from Dimas's own number. `start` = first frame
// of the 15-frame typing indicator; the bubble pops in 15 frames later.
import { chatCard } from './chat.js';
export const CHAT = {
  title: 'Nomorku Sendiri',
  subtitle: 'online',
  messages: [
    { id: 'm1', from: 'Nomorku Sendiri', color: '#7c3aed', side: 'in', text: 'Jangan naik motor besok pagi, remnya blong.', time: '22.14', start: 84 },
    { id: 'm2', from: 'Nomorku Sendiri', color: '#7c3aed', side: 'in', text: 'Jangan naik lift kantor, kabelnya putus jam sembilan.', time: '21.47', start: 492 },
    { id: 'm3', from: 'Nomorku Sendiri', color: '#7c3aed', side: 'in', text: 'Besok giliranmu yang mengirim pesan ini ke dirimu kemarin.', time: '23.00', start: 950 },
  ],
};

// Hero position per set (shared by camera + worldAt so the camera tracks him).
// Bed: (-40, 16) west bank south, facing +z (toward the camera).
// Street: (-70, -18) far west bank north, facing +z. Lift: (30, -18) east
// bank north, facing +z. All staged clear of the bridge deck, houses and road.
const heroPos = (f) => {
  const S = shotAt(f);
  if (S.set === 'street') return { x: -70, z: -18, yaw: 0 };
  if (S.set === 'lift') return { x: 52, z: 18, yaw: 0 }; // moved twice: a world bush sat inside the lift at (31,-15), then the temple hill (surface y~7.3 at (44,-18)) cut through it. (52,18) is clear of the hill (z -44..4), houses and bushes.
  return { x: -40, z: 16, yaw: 0 }; // bed (and chat camera base)
};

export const camAt = (f) => {
  const S = shotAt(f), H = heroPos(f), t = smooth((f - S.a) / (S.b - S.a));
  if (S.set === 'chat') {
    // Static camera with a slow creep only (SKILL.md §4.5a); the chat card
    // sits 3.25 m in front of it and fills the frame.
    // Round-3 fix: look y 7.40 (not 7.25) centres the card vertically —
    // the card's centre sits 0.057 m above the look height, so a level ray
    // left a ~60 px black strip at the top and cropped the input bar.
    return { pos: [-40, 7.55, 21.2 - t * 0.15], look: [-40, 7.40, 16], fov: 40, roll: 0, flash: 0, shadowAt: [-40, 7, 16] };
  }
  if (S.set === 'street') {
    // Wider than the other mediums (d 7.0) so the motorbike prop at the
    // hero's left reads whole instead of being cut by the frame edge.
    const d = 7.0 - t * 0.3;
    return { pos: [H.x, 7.55, H.z + d], look: [H.x + 0.3, 7.25, H.z], fov: 40, roll: 0, flash: 0, shadowAt: [H.x, 7, H.z] };
  }
  if (S.set === 'lift') {
    const d = 3.8 - t * 0.2;
    return { pos: [H.x, 7.55, H.z + d], look: [H.x, 7.25, H.z], fov: 40, roll: 0, flash: 0, shadowAt: [H.x, 7, H.z] };
  }
  // bed
  if (S.id === 's10') { // close-up: staring at the phone, nervous.
    // Motion fix: tighter than the old d 3.9 — head + phone + chest in
    // frame, legs cropped. look +0.2 keeps the face whole (the old +0.55
    // cropped half the face off the left edge).
    return { pos: [H.x + 0.2, 7.5, H.z + 3.4 - t * 0.15], look: [H.x + 0.2, 7.45, H.z], fov: 40, roll: 0, flash: 0, shadowAt: [H.x, 7, H.z] };
  }
  if (S.id === 's11') { // realisation: push-in + slight roll
    const d = 5.2 - t * 0.8;
    return { pos: [H.x, 7.55, H.z + d], look: [H.x, 7.25, H.z], fov: 40, roll: 2 * t, flash: 0, shadowAt: [H.x, 7, H.z] };
  }
  if (S.id === 's13') { // typing the message: closer, phone + face in frame
    const d = 3.6 - t * 0.2;
    return { pos: [H.x + 0.25, 7.5, H.z + d], look: [H.x + 0.25, 7.4, H.z], fov: 40, roll: 0, flash: 0, shadowAt: [H.x, 7, H.z] };
  }
  const d = 5.2 - t * 0.3;
  return { pos: [H.x, 7.55, H.z + d], look: [H.x, 7.25, H.z], fov: 40, roll: 0, flash: 0, shadowAt: [H.x, 7, H.z] };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f);
  if (S.set === 'chat') return { focus: 3.25, cinf: 0, near: 1 }; // SKILL.md §4.5a
  const C = camAt(f), H = heroPos(f);
  return { focus: dist(C.pos, [H.x, 7.25, H.z]), cinf: 6, near: 1 };
};

export const worldAt = (f) => {
  const S = shotAt(f), H = heroPos(f);
  let expr = S.expr || 'neutral';
  if (S.id === 's13' && f >= 1475) expr = 'neutral'; // nervous -> determined
  // Reaction beats (motion fix): the hero holds his phone in every bedroom
  // shot and looks AT it, not at the camera. headPitch + = down toward the
  // phone, headYaw + = toward the phone (left hand, screen right).
  // phoneLow 0..1 lowers the held phone; tremble shakes hand + head.
  const hero3d = { x: H.x, z: H.z, yaw: H.yaw, walk: 0, walking: false, wave: false, expr,
    headYaw: 0, headPitch: 0, phone: S.set === 'bed', lean: 0, tremble: 0, phoneLow: 0, laugh: false };
  const reading = { headPitch: 0.24, headYaw: 0.28 }; // looking down at the phone
  if (S.id === 's1' || S.id === 's4' || S.id === 's8') Object.assign(hero3d, reading);
  if (S.id === 's3') { // laughs at the warning: head up, laughing shake
    hero3d.laugh = true; hero3d.headPitch = -0.05; hero3d.headYaw = 0.15 * Math.sin(f * 0.12);
  }
  if (S.id === 's6') hero3d.headYaw = 0.3 * Math.sin(f * 0.03); // looking around the lift
  if (S.id === 's7') { // pulls back from the phone, worried
    hero3d.headPitch = 0.10; hero3d.lean = -0.03; hero3d.phoneLow = 0.4;
  }
  if (S.id === 's10') { // staring at the screen, finger trembling
    hero3d.headPitch = 0.30; hero3d.headYaw = 0.30; hero3d.tremble = 0.012;
  }
  if (S.id === 's11') { // realisation: head SNAPS up from the phone
    const t = smooth((f - S.a) / 14);
    hero3d.headPitch = lerp(0.30, -0.14, t);
    hero3d.headYaw = lerp(0.30, 0, t);
    hero3d.lean = lerp(0, 0.04, t);
    hero3d.phoneLow = t;
  }
  if (S.id === 's12') { // phone lowered, head up, determined
    hero3d.headPitch = 0.02; hero3d.lean = 0.02; hero3d.phoneLow = 1;
  }
  if (S.id === 's13') { // typing the message, then resolves
    hero3d.headPitch = 0.28; hero3d.headYaw = 0.28; hero3d.tremble = 0.012;
    if (f >= 1475) {
      const t = smooth((f - 1475) / 15);
      hero3d.headPitch = lerp(0.28, 0.05, t);
      hero3d.headYaw = lerp(0.28, 0, t);
      hero3d.tremble = 0.012 * (1 - t);
    }
  }
  return { collapse: 0, banner: 'gone', bannerFall: 0, old: false, braceFall: 0, helmet: null, hero3d };
};

// Chat shots are full-screen chat cards; every other shot is the 3D hero
// alone in the world (no 2D cards in this story).
export const actorsAt = (f, T) => {
  const S = shotAt(f);
  if (S.set === 'chat') return [chatCard(camAt(f), CHAT, f)];
  return [];
};
export const fxAt = (f, T) => [];
