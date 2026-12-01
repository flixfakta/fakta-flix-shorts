// Chat-screen card for the cartoon-audio-short kit.
//
// Draws a GENERIC chat-app UI on a card's 600x1000 design canvas — never a
// branded messenger: neutral slate header, no logo, no brand name, outgoing
// bubbles in soft blue (not WhatsApp green). All drawing is done with the
// raw canvas context (p.g) and Pen shapes, so it renders inside the WebGL
// canvas like every other card (render.mjs captures only the WebGL canvas).
//
// Design coords are 600x1000 (the Card class scales them x2 onto its
// 1200x2000 canvas). Text is drawn with plain canvas fillText; wrapping is
// done here by hand so long Indonesian sentences never clip or mirror.
//
// Usage (story.js):
//   import { drawChat, chatState, chatKey } from './chat.js';
//   actorsAt: place the card in front of the camera (see chatCard() below)
//   and draw with: draw: (p) => drawChat(p, { ...CHAT, frame: f })
//
// Messages: { id, from, color, side: 'in'|'out', text, time, start }
//   start = first frame of the typing indicator; the message pops in 15
//   frames later. Visible set = last 6 appeared messages (older scroll off).

const TYPING_FRAMES = 15;
const POP_FRAMES = 6;
const MAX_VISIBLE = 6;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const back = (t) => { t = clamp(t); const s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };

// Rounded-rect point list (rrect is module-local in toon.ts, so we roll our own).
const rrectPts = (x0, y0, x1, y1, r, n = 6) => {
  const pts = [];
  const corners = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of corners)
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (90 * i) / n) * Math.PI / 180;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return pts;
};

// Word-wrap a string to maxW (design px) with the font already set on g.
const wrap = (g, text, maxW) => {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width <= maxW || !line) line = t;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
};

/** Pure reveal state for frame f: which messages are visible, what's typing, pop progress. */
export const chatState = (messages, f) => {
  const appeared = messages.filter((m) => f >= m.start + TYPING_FRAMES);
  const visible = appeared.slice(-MAX_VISIBLE);
  const next = messages.find((m) => f >= m.start && f < m.start + TYPING_FRAMES);
  const newest = visible[visible.length - 1];
  // pop: 0.85 -> 1.0 with a small overshoot (back easing), never 0.
  const pop = newest ? 0.85 + 0.15 * back((f - (newest.start + TYPING_FRAMES)) / POP_FRAMES) : 1;
  return { visible, typing: next || null, pop: newest ? pop : 1, newestId: newest ? newest.id : null };
};

const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
/** Card key: changes only when the visible set, typing state or pop scale visibly changes. */
export const chatKey = (messages, f) => {
  const s = chatState(messages, f);
  const typingPhase = s.typing ? Math.floor(((f - s.typing.start) / TYPING_FRAMES) * 7) : -1;
  return `chat-${s.visible.map((m) => m.id).join(',')}-${s.typing ? s.typing.id : ''}-${q(s.pop)}-${typingPhase}`;
};

// Layout a visible message list into bubble boxes (design coords).
const layout = (g, visible, frame) => {
  const items = [];
  let y = 112;
  for (const m of visible) {
    const isOut = m.side === 'out';
    // measure text lines first (font must be set before measuring)
    g.font = '29px Arial, sans-serif';
    const lines = wrap(g, m.text, 408);
    const textW = Math.max(...lines.map((l) => g.measureText(l).width));
    const w = Math.min(440, textW + 32);
    const nameH = isOut ? 0 : 28;
    const h = 14 + nameH + lines.length * 39 + 26 + 14;
    // SAFE INSET: the card is height-fit, so ~30 design px are cropped on
    // each side (card aspect 0.60 vs frame 0.5625). Content lives x 40..560.
    const x = isOut ? 560 - w : 40;
    const appearF = m.start + TYPING_FRAMES;
    const pop = frame - appearF < POP_FRAMES ? 0.85 + 0.15 * back((frame - appearF) / POP_FRAMES) : 1;
    items.push({ m, lines, x, y, w, h, pop, cx: x + w / 2, cy: y + h / 2 });
    y += h + 14;
  }
  return items;
};

const drawTicks = (g, x, y, color) => {
  g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const dx of [0, 9]) {
    g.beginPath();
    g.moveTo(x + dx, y); g.lineTo(x + dx + 4, y + 5); g.lineTo(x + dx + 11, y - 5);
    g.stroke();
  }
};

export const drawChat = (p, opts) => {
  const { title, subtitle, messages, frame: f } = opts;
  const g = p.g;
  const st = chatState(messages, f);

  // ---- background (full card, opaque so the world never shows through) ----
  g.save();
  g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, 600, 1000);
  // faint dot texture on the chat background
  g.fillStyle = 'rgba(0,0,0,0.045)';
  for (let yy = 130; yy < 900; yy += 46) for (let xx = 24; xx < 600; xx += 46) { g.beginPath(); g.arc(xx, yy, 2.5, 0, Math.PI * 2); g.fill(); }

  // ---- header (neutral slate, generic — no brand colour, no logo) ----
  g.fillStyle = '#334155'; g.fillRect(0, 0, 600, 96);
  // avatar cluster: three overlapping circles (kept inside the safe inset)
  const avatars = [['#e07a5f', 62], ['#81b29a', 86], ['#f2cc8f', 110]];
  for (const [col, ax] of avatars) {
    p.ell(ax, 48, 21, 21, '#ffffff', 0);
    p.ell(ax, 48, 17, 17, col, 0);
  }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff'; g.font = '700 32px Arial, sans-serif';
  g.fillText(title, 140, 42);
  g.fillStyle = '#cbd5e1'; g.font = '23px Arial, sans-serif';
  g.fillText(subtitle, 140, 76);
  // generic "more" mark (plain text, no brand icon)
  g.fillStyle = '#cbd5e1'; g.font = '700 34px Arial, sans-serif';
  g.fillText('⋮', 536, 62);

  // ---- message bubbles ----
  // Fit check: drop the oldest messages until the newest ones (plus a
  // typing bubble, if any) fit above the input bar (y < 916). With 6
  // messages stacked this is what scrolls the twist into view.
  let items = layout(g, st.visible, f);
  const fits = (it) => {
    if (!it.length) return true;
    const last = it[it.length - 1];
    return last.y + last.h + (st.typing ? 70 : 0) <= 916;
  };
  for (let k = 1; k < st.visible.length && !fits(items); k++) items = layout(g, st.visible.slice(k), f);
  for (const it of items) {
    const { m, lines, x, y, w, h, pop } = it;
    const isOut = m.side === 'out';
    g.save();
    g.translate(it.cx, it.cy); g.scale(pop, pop); g.translate(-it.cx, -it.cy);
    // bubble body
    p.poly(rrectPts(x, y, x + w, y + h, 18), isOut ? '#bcd9f2' : '#ffffff', 0);
    // tail (small triangle on the message side)
    const ty = y + 22;
    p.poly(isOut ? [[x + w - 2, ty], [x + w + 12, ty + 8], [x + w - 2, ty + 18]] : [[x + 2, ty], [x - 10, ty + 8], [x + 2, ty + 18]], isOut ? '#bcd9f2' : '#ffffff', 0);
    let ly = y + 14;
    if (!isOut) {
      g.fillStyle = m.color || '#333333'; g.font = '700 22px Arial, sans-serif'; g.textAlign = 'left';
      g.fillText(m.from, x + 16, ly + 20);
      ly += 28;
    }
    g.fillStyle = '#1f2937'; g.font = '29px Arial, sans-serif'; g.textAlign = 'left';
    for (const line of lines) { g.fillText(line, x + 16, ly + 28); ly += 39; }
    // time + ticks, right-aligned inside the bubble
    const timeY = y + h - 12;
    g.fillStyle = '#7a7a7a'; g.font = '20px Arial, sans-serif'; g.textAlign = 'right';
    const timeW = g.measureText(m.time).width;
    g.fillText(m.time, x + w - 16 - (isOut ? 26 : 0), timeY);
    if (isOut) drawTicks(g, x + w - 16 - 24, timeY - 4, '#5b8dc9');
    g.restore();
  }

  // ---- typing indicator (three bouncing dots in an incoming bubble) ----
  if (st.typing) {
    const ty = 112 + items.reduce((a, it) => a + it.h + 14, 0);
    const bx = 40, by = Math.min(ty, 848), bw = 118, bh = 56;
    p.poly(rrectPts(bx, by, bx + bw, by + bh, 18), '#ffffff', 0);
    for (let i = 0; i < 3; i++) {
      const ph = ((f - st.typing.start) * 0.35 + i * 1.15) % (Math.PI * 2);
      const dy = -5 * Math.abs(Math.sin(ph));
      g.fillStyle = '#8a8a8a';
      g.beginPath(); g.arc(bx + 30 + i * 26, by + 32 + dy, 7, 0, Math.PI * 2); g.fill();
    }
  }

  // ---- input bar (generic, no brand) ----
  g.fillStyle = '#f5f3ee'; g.fillRect(0, 916, 600, 84);
  p.poly(rrectPts(40, 928, 500, 988, 28), '#ffffff', 0);
  g.fillStyle = '#9a9a9a'; g.font = '26px Arial, sans-serif'; g.textAlign = 'left';
  g.fillText('Ketik pesan...', 60, 968);
  // send button: plain blue circle + white triangle (no logo)
  p.ell(534, 958, 24, 24, '#7aa8d8', 0);
  p.poly([[526, 947], [526, 969], [546, 958]], '#ffffff', 0);
  g.restore();
};

/** Place a full-screen chat card in front of the camera.
 *  Geometry: the card is 1.35m x 2.25m (aspect 0.60) vs the frame's 0.5625,
 *  so it cannot fill both axes exactly. We fit HEIGHT: at fov 40 the card
 *  (scale 1.05, height 2.36m) exactly fills the visible height at d = 3.25m,
 *  and ~30 design px are cropped on each side — invisible, because the
 *  chat background is uniform there. Content therefore lives in the safe
 *  inset x 40..560 (see layout()). Fitting width instead would leave world
 *  strips at top and bottom. blob/shadow off, high renderOrder, sharp DOF
 *  handled by dofAt (cinf 0). */
export const chatCard = (cam, chat, f) => {
  const dx = cam.look[0] - cam.pos[0], dy = cam.look[1] - cam.pos[1], dz = cam.look[2] - cam.pos[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const fx = dx / len, fy = dy / len, fz = dz / len;
  const d = 3.25, s = 1.05;
  return {
    key: chatKey(chat.messages, f),
    draw: (p) => drawChat(p, { ...chat, frame: f }),
    x: cam.pos[0] + fx * d,
    y: cam.look[1] - 1.07 * s,
    z: cam.pos[2] + fz * d,
    s, blob: false, shadow: false, order: 10, tint: '#ffffff',
  };
};
