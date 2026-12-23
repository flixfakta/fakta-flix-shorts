// Episode 8 animasi penuh: shot still full dihidupkan per timing VO.
// Caption 2.5D (2-5 kata tengah ~70%, kuning punchline), TANPA inset bulat.
// Framing subjek + eskalasi close-up shot 05-07 (dari stills).
import * as THREE from 'three';
import { createEpisode8Stills } from './episode8-stills.js';
import { EP8_TIMING } from './timing-ep8.js';

export function createEpisode8Anim(refs) {
  const { galih, karto, dimas, painem, camera } = refs;
  const chars = [galih, karto, dimas, painem];
  const stills = createEpisode8Stills(refs);
  const shots = EP8_TIMING.shots.map((s, i) => ({
    ...s, start: i === 0 ? 0 : Math.max(0, s.s - 0.12),
  }));
  // caption overlay
  const cap = document.createElement('div');
  cap.style.cssText = 'position:absolute;left:0;right:0;top:68.5%;text-align:center;' +
    'font-family:"Noto Sans","DejaVu Sans",sans-serif;font-weight:800;line-height:1.2;' +
    'pointer-events:none;z-index:5;';
  document.body.appendChild(cap);
  const fade = document.createElement('div');
  fade.style.cssText = 'position:absolute;inset:0;background:#1a1208;opacity:0;' +
    'pointer-events:none;z-index:4;';
  document.body.appendChild(fade);
  let capKey = '';
  function setCaption(lines, yellowIdx, pop) {
    const key = lines.join('|') + yellowIdx;
    if (key !== capKey) {
      capKey = key;
      const longest = Math.max(...lines.map(l => l.length));
      const size = longest > 19 ? 62 : longest > 15 ? 72 : 84;
      cap.innerHTML = lines.map((l, i) =>
        `<div style="font-size:${size}px;color:${i === yellowIdx ? '#ffc400' : '#fff'};` +
        `text-shadow:4px 5px 0 #000,-3px -3px 0 #0f0c08,3px -3px 0 #0f0c08,` +
        `-3px 3px 0 #0f0c08,3px 3px 0 #0f0c08,0 0 18px rgba(0,0,0,.55)">${l}</div>`).join('');
    }
    cap.style.transform = `scale(${pop})`;
  }
  const dir = new THREE.Vector3();
  function apply(frame) {
    const t = frame / 30;
    let idx = shots.length - 1;
    for (let i = 0; i < shots.length; i++) {
      if (t < (shots[i + 1]?.start ?? 1e9)) { idx = i; break; }
    }
    const shot = shots[idx];
    const next = shots[idx + 1];
    const end = next ? next.start : EP8_TIMING.duration;
    const prog = Math.min(1, Math.max(0, (t - shot.start) / Math.max(0.1, end - shot.start)));
    const name = 's' + String(shot.shot).padStart(2, '0');
    stills.apply(name, frame);
    // kamera: push-in halus + napas mikro (deterministik dari frame)
    camera.getWorldDirection(dir);
    const push = 0.55 * (1 - Math.pow(1 - prog, 2));
    camera.position.addScaledVector(dir, push);
    camera.position.x += Math.sin(t * 0.9) * 0.03;
    camera.position.y += Math.sin(t * 1.3 + 1) * 0.02;
    // tokoh hidup: bob napas; shot jalan bob lebih besar
    const walkShots = [8, 15, 19, 22];
    chars.forEach((ch, i) => {
      if (!ch.visible) return;
      const amp = walkShots.includes(shot.shot) ? 0.045 : 0.018;
      ch.position.y += Math.abs(Math.sin(t * (walkShots.includes(shot.shot) ? 5.2 : 1.8) + i * 1.7)) * amp;
      const c = ch.userData.card;
      c.rotation.y = Math.atan2(camera.position.x - ch.position.x,
        camera.position.z - ch.position.z);
    });
    // caption: pop 3 frame di awal shot; shot 6 kata hitung per timing kata
    const pop = 1 + 0.07 * Math.max(0, 1 - (t - shot.start) / 0.1);
    if (shot.shot === 6) {
      const w = EP8_TIMING.sentences[5].wordTimes;
      const stage = t < w[1].s ? 0 : t < w[2].s ? 1 : 2;
      const lines = [['TIGA...', ''], ['TIGA... DUA...', ''], ['TIGA... DUA...', 'SATU.']][stage];
      setCaption(lines.filter(Boolean), stage === 2 ? 1 : 0, pop);
    } else if (shot.shot === 22 && t > 104.0) {
      setCaption(shot.caption.slice(0, 2), shot.caption[2], pop);
    } else {
      setCaption(shot.caption.slice(0, 2), shot.caption[2], pop);
    }
    // dissolve pendek 5 frame di batas shot (fade hangat tipis)
    const dtNext = next ? next.start - t : 9;
    const dtPrev = t - shot.start;
    fade.style.opacity = String(
      dtNext < 0.09 ? (0.09 - dtNext) / 0.09 * 0.45 :
      dtPrev < 0.09 && idx > 0 ? (0.09 - dtPrev) / 0.09 * 0.45 : 0);
    return { shot: shot.shot, t };
  }
  return { apply };
}
