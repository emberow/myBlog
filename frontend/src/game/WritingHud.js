import React, { useEffect, useRef } from 'react';
import { articleExp, countChars, COMBO_STEPS } from './engine.js';
import TypingSparks from './TypingSparks.js';

const stepIndex = (chars) => COMBO_STEPS.filter((s) => chars >= s).length;

// 編輯器底部的狀態列：本次字數、預估 EXP、MP 條（距離下一個 COMBO 的進度）
export default function WritingHud({ article, value, notify }) {
  const baseChars = countChars(article?.content);
  const nowChars = countChars(value);
  const sessionChars = nowChars - baseChars;
  const expGain = articleExp({ ...article, content: value }) - articleExp(article);

  // 進入編輯時已達成的門檻不重複提示（例如還原草稿）
  const reached = useRef(stepIndex(Math.max(0, sessionChars)));

  useEffect(() => {
    const idx = stepIndex(Math.max(0, sessionChars));
    if (idx > reached.current) {
      reached.current = idx;
      notify({
        type: 'combo',
        soundArg: idx,
        icon: '✸',
        title: `COMBO ×${idx}`,
        text: `這次已經寫了 ${COMBO_STEPS[idx - 1].toLocaleString()} 字！`,
      });
    }
  }, [sessionChars, notify]);

  const idx = stepIndex(Math.max(0, sessionChars));
  const prev = idx === 0 ? 0 : COMBO_STEPS[idx - 1];
  const next = COMBO_STEPS[idx];
  const mpPercent = next ? ((Math.max(0, sessionChars) - prev) / (next - prev)) * 100 : 100;

  return (
    <div className="writing-hud" aria-label="寫作狀態">
      <TypingSparks level={idx} />
      <span className="writing-hud-item">
        <span className="writing-hud-label">THIS RUN</span>
        {sessionChars >= 0 ? '+' : ''}{sessionChars.toLocaleString()} 字
      </span>
      <span className="writing-hud-item writing-hud-exp">
        <span className="writing-hud-label">EXP</span>
        {expGain >= 0 ? '+' : ''}{expGain}
      </span>
      <span className="writing-hud-item">
        <span className="writing-hud-label">TOTAL</span>
        {nowChars.toLocaleString()} 字
      </span>
      <span className="writing-hud-mp" title={next ? `下一個 COMBO：本次寫滿 ${next.toLocaleString()} 字` : '已達最高 COMBO'}>
        <span className="writing-hud-label">MP</span>
        <span className="writing-hud-mp-track">
          <span className="writing-hud-mp-fill" style={{ display: 'block', width: `${Math.max(0, Math.min(100, mpPercent))}%` }} />
        </span>
        <span>{idx > 0 ? `×${idx}` : ''}</span>
      </span>
    </div>
  );
}
