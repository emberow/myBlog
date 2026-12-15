// 8-bit 音效：用 Web Audio API 即時合成方波 / 三角波，不需要任何音檔。
// 預設關閉，設定存在 localStorage。
import { useEffect, useState } from 'react';

const KEY = 'game_sound';
const listeners = new Set();

let enabled = (() => {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
})();

let ctx = null;
let master = null;

const getCtx = () => {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  // 瀏覽器要求使用者互動後才能出聲，第一次點擊時恢復
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

export const isSoundOn = () => enabled;

export const setSoundOn = (on) => {
  enabled = !!on;
  try {
    localStorage.setItem(KEY, enabled ? 'on' : 'off');
  } catch {
    // 無法寫入時只是不會被記住
  }
  listeners.forEach((fn) => fn(enabled));
  if (enabled) play('toggle');
};

export const useSoundSetting = () => {
  const [on, setOn] = useState(enabled);
  useEffect(() => {
    listeners.add(setOn);
    return () => listeners.delete(setOn);
  }, []);
  return [on, setSoundOn];
};

// ---------- 合成 ----------
const NOTE = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI 編號轉頻率

function tone(ac, { note, freq, at = 0, dur = 0.1, type = 'square', vol = 0.12, slide }) {
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq || NOTE(note), t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// 依序播放一串音符：[midi, 長度(秒)]
const seq = (ac, notes, opts = {}) => {
  let at = 0;
  notes.forEach(([note, dur]) => {
    if (note) tone(ac, { note, at, dur: dur * (opts.legato || 0.95), ...opts });
    at += dur;
  });
};

const SFX = {
  click: (ac) => tone(ac, { freq: 1200, dur: 0.035, vol: 0.05, slide: 700 }),
  toggle: (ac) => seq(ac, [[72, 0.06], [79, 0.1]], { vol: 0.08 }),
  exp: (ac) => seq(ac, [[83, 0.07], [88, 0.22]], { vol: 0.09 }),
  save: (ac) => seq(ac, [[72, 0.06], [76, 0.06], [79, 0.06], [84, 0.18]], { type: 'triangle', vol: 0.2 }),
  publish: (ac) => {
    seq(ac, [[67, 0.08], [72, 0.08], [76, 0.08], [79, 0.3]], { vol: 0.09 });
    seq(ac, [[55, 0.24], [60, 0.3]], { type: 'triangle', vol: 0.18 });
  },
  level: (ac) => {
    seq(ac, [[72, 0.09], [76, 0.09], [79, 0.09], [84, 0.09], [0, 0.05], [79, 0.09], [84, 0.45]], { vol: 0.09 });
    seq(ac, [[48, 0.36], [0, 0.05], [55, 0.09], [60, 0.45]], { type: 'triangle', vol: 0.22 });
  },
  badge: (ac) => seq(ac, [[79, 0.07], [84, 0.07], [88, 0.07], [91, 0.07], [96, 0.25]], { type: 'square', vol: 0.07 }),
  clear: (ac) => {
    seq(ac, [[76, 0.1], [79, 0.1], [88, 0.1], [84, 0.1], [86, 0.1], [91, 0.35]], { vol: 0.08 });
    seq(ac, [[52, 0.3], [57, 0.3], [55, 0.35]], { type: 'triangle', vol: 0.2 });
  },
  combo: (ac, level = 1) => {
    // COMBO 越高，音調越高
    const base = 64 + level * 2;
    seq(ac, [[base, 0.05], [base + 4, 0.05], [base + 7, 0.05], [base + 12, 0.14]], { vol: 0.08 });
  },
};

export function play(name, arg) {
  if (!enabled || !SFX[name]) return;
  const ac = getCtx();
  if (!ac || !master) return;
  try {
    SFX[name](ac, arg);
  } catch {
    // 音效失敗不影響操作
  }
}
