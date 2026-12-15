import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeStats, toDateKey } from './engine.js';
import { getFolderSilently } from '../api/myArticle.js';
import PlayerModal from './PlayerModal.js';
import { play } from './sound.js';
import './game.css';

const GameContext = createContext(null);

// ---------- localStorage 小工具 ----------
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 無法寫入時遊戲進度只是不會被記住
  }
};

const READ_KEY = 'game_read_articles';

let toastSeq = 0;

// 同一瞬間跳出多個提示時（例如 EXP + 升級 + 勳章），只播最重要的那一個音效
const SOUND_PRIORITY = { level: 5, publish: 4, clear: 4, badge: 3, combo: 2, save: 2, exp: 1 };
let pendingSound = null;
const queueSound = (name, arg) => {
  if (!SOUND_PRIORITY[name]) return;
  if (!pendingSound) {
    setTimeout(() => {
      play(pendingSound.name, pendingSound.arg);
      pendingSound = null;
    }, 40);
  } else if (SOUND_PRIORITY[name] <= SOUND_PRIORITY[pendingSound.name]) {
    return;
  }
  pendingSound = { name, arg };
};

export function GameProvider({ children }) {
  const userName = localStorage.getItem('userName');
  const isLogin = !!localStorage.getItem('accessToken');
  const logKey = `game_log_${userName}`;
  const snapKey = `game_snapshot_${userName}`;

  const [folders, setFolders] = useState(null);
  const [writingLog, setWritingLog] = useState(() => read(logKey, []));
  const [toasts, setToasts] = useState([]);
  const [levelUp, setLevelUp] = useState(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [readSet, setReadSet] = useState(() => new Set(read(READ_KEY, [])));
  const timers = useRef([]);

  const stats = useMemo(
    () => (isLogin && folders ? computeStats(folders, writingLog) : null),
    [isLogin, folders, writingLog],
  );

  // ---------- 提示訊息 ----------
  const notify = useCallback((toast) => {
    toastSeq += 1;
    const id = toastSeq;
    setToasts((list) => [...list.slice(-4), { id, ...toast }]);
    queueSound(toast.sound || toast.type, toast.soundArg);
    const timer = setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
    }, toast.duration || 3200);
    timers.current.push(timer);
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 所有按鈕按下時的「嗶」聲
  useEffect(() => {
    const onDown = (e) => {
      if (e.button !== 0) return;
      const btn = e.target.closest('button, .ant-btn, [role="button"], .ant-dropdown-menu-item, .ant-tabs-tab');
      if (btn && !btn.disabled) play('click');
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);

  // ---------- 讀取玩家資料 ----------
  useEffect(() => {
    if (!isLogin) return;
    getFolderSilently().then((list) => {
      if (list) setFolders(list);
    });
  }, [isLogin]);

  // 讓「我的文章」頁把最新資料同步進來，避免重複呼叫 API
  const syncFolders = useCallback((list) => {
    if (Array.isArray(list)) setFolders(list);
  }, []);

  // 記錄今天有寫作（儲存 / 建立文章時呼叫）
  const logWriting = useCallback(() => {
    const today = toDateKey(new Date());
    setWritingLog((log) => {
      if (log.includes(today)) return log;
      const next = [...log, today].slice(-400);
      write(logKey, next);
      return next;
    });
  }, [logKey]);

  // ---------- 比對前後數值，觸發 EXP / 升級 / 勳章 提示 ----------
  useEffect(() => {
    if (!stats) return;
    const snap = read(snapKey, null);
    const badgeIds = stats.badges.filter((b) => b.unlocked).map((b) => b.id);

    if (snap) {
      const gained = stats.exp - snap.exp;
      if (gained > 0) {
        notify({ type: 'exp', title: `EXP +${gained}`, text: '經驗值增加了！' });
      }
      if (stats.level > snap.level) {
        setLevelUp({ level: stats.level, title: stats.title.name });
        notify({ type: 'level', title: `LEVEL UP! LV.${stats.level}`, text: `獲得稱號「${stats.title.name}」`, duration: 4500 });
      }
      stats.badges
        .filter((b) => b.unlocked && !snap.badges.includes(b.id))
        .forEach((b) => notify({
          type: 'badge',
          emblem: b.emblem,
          tier: b.tier,
          title: 'ACHIEVEMENT UNLOCKED',
          text: `解鎖勳章「${b.name}」`,
          duration: 4500,
        }));
    }
    write(snapKey, { exp: stats.exp, level: stats.level, badges: badgeIds });
  }, [stats, snapKey, notify]);

  useEffect(() => {
    if (!levelUp) return undefined;
    const timer = setTimeout(() => setLevelUp(null), 2200);
    return () => clearTimeout(timer);
  }, [levelUp]);

  // ---------- 讀者：完成閱讀 ----------
  // 回傳 true 代表這篇是第一次讀完
  const markRead = useCallback((articleId) => {
    const id = String(articleId);
    const current = new Set(read(READ_KEY, []));
    if (current.has(id)) return false;
    current.add(id);
    write(READ_KEY, [...current]);
    setReadSet(current);
    return true;
  }, []);

  const isRead = useCallback((articleId) => readSet.has(String(articleId)), [readSet]);

  const value = {
    userName,
    isLogin,
    stats,
    syncFolders,
    logWriting,
    notify,
    markRead,
    isRead,
    readCount: readSet.size,
    openPlayer: () => setPlayerOpen(true),
  };

  return (
    <GameContext.Provider value={value}>
      {children}

      <div className="game-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`game-toast game-toast-${t.type || 'info'}`}>
            {t.emblem
              ? <span className={`badge-emblem small tier-${t.tier}`}>{t.emblem}</span>
              : <span className="game-toast-icon">{t.icon || '✦'}</span>}
            <div>
              <div className="game-toast-title">{t.title}</div>
              {t.text && <div className="game-toast-text">{t.text}</div>}
            </div>
          </div>
        ))}
      </div>

      {levelUp && (
        <div className="level-up-overlay" onClick={() => setLevelUp(null)}>
          <div className="level-up-text">LEVEL UP!</div>
          <div className="level-up-sub">LV.{levelUp.level} · {levelUp.title}</div>
        </div>
      )}

      {stats && (
        <PlayerModal open={playerOpen} onClose={() => setPlayerOpen(false)} stats={stats} userName={userName} />
      )}
    </GameContext.Provider>
  );
}

export const useGame = () => useContext(GameContext);
