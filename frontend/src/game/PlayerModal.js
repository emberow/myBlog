import React from 'react';
import { Modal, Tooltip } from 'antd';
import { EXP_RULES } from './engine.js';

const fmt = (n) => Number(n || 0).toLocaleString('en-US');

// EXP 條（玩家卡、Modal 共用）
export const ExpBar = ({ progress, compact = false }) => (
  <div className={`player-exp ${compact ? 'compact' : ''}`}>
    <div className="player-exp-track">
      <div className="player-exp-fill" style={{ width: `${progress.percent}%` }} />
    </div>
    {!compact && (
      <div className="player-exp-text">
        EXP {fmt(progress.current)} / {fmt(progress.need)}
      </div>
    )}
  </div>
);

const Badge = ({ badge }) => {
  const hidden = badge.secret && !badge.unlocked;
  const tip = (
    <div className="badge-tip">
      <div className="badge-tip-name">{hidden ? '???' : badge.name}</div>
      <div>{hidden ? '隱藏成就，繼續冒險就會發現' : badge.desc}</div>
      {!badge.unlocked && !hidden && (
        <div className="badge-tip-progress">
          進度 {fmt(Math.min(badge.value, badge.target))} / {fmt(badge.target)}
        </div>
      )}
    </div>
  );
  return (
    <Tooltip title={tip}>
      <div className={`badge-cell ${badge.unlocked ? 'unlocked' : 'locked'}`} tabIndex={0}>
        <span className={`badge-emblem tier-${badge.tier}`}>{hidden ? '?' : badge.emblem}</span>
        <span className="badge-name">{badge.unlocked ? badge.name : '???'}</span>
        {!badge.unlocked && !hidden && (
          <span className="badge-progress"><span style={{ width: `${badge.percent}%` }} /></span>
        )}
      </div>
    </Tooltip>
  );
};

export default function PlayerModal({ open, onClose, stats, userName }) {
  const unlocked = stats.badges.filter((b) => b.unlocked).length;

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={620} title="冒險者檔案" className="player-modal">
      <div className="player-head">
        <span className="player-avatar">{userName?.[0]?.toUpperCase()}</span>
        <div className="player-head-info">
          <div className="player-name">{userName}</div>
          <div className="player-title">「{stats.title.name}」</div>
          <div className="player-level-row">
            <span className="player-level">LV.{stats.level}</span>
            <ExpBar progress={stats.levelProgress} />
          </div>
          {stats.nextTitle && (
            <div className="player-next">LV.{stats.nextTitle.level} 解鎖稱號「{stats.nextTitle.name}」</div>
          )}
        </div>
      </div>

      <div className="player-stats">
        <div><span>{fmt(stats.articles)}</span>文章</div>
        <div><span>{fmt(stats.published)}</span>已發布</div>
        <div><span>{fmt(stats.totalChars)}</span>總字數</div>
        <div>
          <span className={stats.streak.current > 0 ? 'fire' : ''}>
            {stats.streak.current > 0 ? '🔥' : ''}{stats.streak.current}
          </span>
          連續天數
        </div>
      </div>

      <div className="player-section-title">
        <span>勳章牆</span>
        <span className="player-section-count">{unlocked} / {stats.badges.length}</span>
      </div>
      <div className="badge-grid">
        {stats.badges.map((b) => <Badge key={b.id} badge={b} />)}
      </div>

      <details className="player-rules">
        <summary>經驗值怎麼算？</summary>
        <ul>
          <li>建立一篇文章 +{EXP_RULES.perArticle}</li>
          <li>文章發布 +{EXP_RULES.perPublish}</li>
          <li>每 {EXP_RULES.charsPerExp} 字 +1（單篇最多 +{EXP_RULES.maxCharExp}）</li>
          <li>每個資料夾 +{EXP_RULES.perFolder}</li>
          <li>最長連續寫作：{stats.streak.best} 天</li>
        </ul>
      </details>
    </Modal>
  );
}
