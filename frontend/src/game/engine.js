// 遊戲機制核心：全部是純函式，依據使用者的資料夾 / 文章資料計算等級、經驗值、勳章、連續天數。
// 注意：數值在前端計算，只作為趣味回饋，不具防竄改能力。

import { stripMarkdown } from '../utils/text.js';

// ---------- 經驗值規則 ----------
export const EXP_RULES = {
  perArticle: 20,        // 建立一篇文章
  perPublish: 80,        // 文章已發布
  charsPerExp: 40,       // 每 40 字 +1 EXP
  maxCharExp: 400,       // 單篇字數 EXP 上限
  perFolder: 10,         // 每個資料夾
};

// 計算有效字數：去掉 markdown 語法與空白
export const countChars = (markdown = '') => stripMarkdown(markdown || '').replace(/\s+/g, '').length;

export const articleExp = (article) => {
  const chars = countChars(article?.content);
  return EXP_RULES.perArticle
    + (article?.isPublish ? EXP_RULES.perPublish : 0)
    + Math.min(EXP_RULES.maxCharExp, Math.floor(chars / EXP_RULES.charsPerExp));
};

// ---------- 等級 ----------
// 從 LV.n 升到 LV.n+1 需要 round(100 * n^1.5) EXP
export const expToNext = (level) => Math.round(100 * level ** 1.5);

export const levelFromExp = (exp) => {
  let level = 1;
  let floor = 0;
  while (exp >= floor + expToNext(level)) {
    floor += expToNext(level);
    level += 1;
  }
  const need = expToNext(level);
  return {
    level,
    current: exp - floor,
    need,
    percent: Math.min(100, ((exp - floor) / need) * 100),
  };
};

// ---------- 稱號 ----------
export const TITLES = [
  { level: 1, name: '見習書記' },
  { level: 3, name: '旅行文書' },
  { level: 5, name: '吟遊詩人' },
  { level: 8, name: '王國史官' },
  { level: 10, name: '大賢者' },
  { level: 15, name: '傳說編年史家' },
  { level: 20, name: '世界記錄者' },
  { level: 30, name: '神話之筆' },
];

export const titleForLevel = (level) => {
  let title = TITLES[0];
  TITLES.forEach((t) => { if (level >= t.level) title = t; });
  return title;
};

export const nextTitle = (level) => TITLES.find((t) => t.level > level) || null;

// ---------- 日期 / 連續天數 ----------
export const toDateKey = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + n));
};

export const computeStreak = (dateKeys, today = toDateKey(new Date())) => {
  const set = new Set(dateKeys.filter(Boolean));
  // 目前連續：今天有寫從今天往回數；今天還沒寫但昨天有寫，也算延續中
  let start = set.has(today) ? today : (set.has(addDays(today, -1)) ? addDays(today, -1) : null);
  let current = 0;
  while (start && set.has(start)) {
    current += 1;
    start = addDays(start, -1);
  }
  // 歷史最長
  let best = 0;
  [...set].sort().forEach((key) => {
    if (set.has(addDays(key, -1))) return; // 只從每段的第一天開始算
    let len = 0;
    let cur = key;
    while (set.has(cur)) {
      len += 1;
      cur = addDays(cur, 1);
    }
    best = Math.max(best, len);
  });
  return { current, best, wroteToday: set.has(today) };
};

// ---------- 勳章 ----------
// tier: bronze / silver / gold；emblem 用一個像素中文字當徽章圖案
export const BADGES = [
  { id: 'first-article', emblem: '始', tier: 'bronze', name: '冒險的開始', desc: '建立第一篇文章', target: 1, value: (s) => s.articles },
  { id: 'first-publish', emblem: '刊', tier: 'bronze', name: '初次登場', desc: '發布第一篇文章', target: 1, value: (s) => s.published },
  { id: 'publish-10', emblem: '著', tier: 'silver', name: '多產作家', desc: '發布 10 篇文章', target: 10, value: (s) => s.published },
  { id: 'chars-10k', emblem: '萬', tier: 'silver', name: '萬字長城', desc: '累計寫下 10,000 字', target: 10000, value: (s) => s.totalChars },
  { id: 'chars-100k', emblem: '傳', tier: 'gold', name: '十萬字傳說', desc: '累計寫下 100,000 字', target: 100000, value: (s) => s.totalChars },
  { id: 'epic', emblem: '史', tier: 'silver', name: '史詩任務', desc: '單篇文章閱讀時間達 15 分鐘', target: 15, value: (s) => s.maxMinutes },
  { id: 'code', emblem: '碼', tier: 'bronze', name: '程式碼工匠', desc: '單篇文章包含 5 段程式碼', target: 5, value: (s) => s.maxCodeBlocks },
  { id: 'images', emblem: '圖', tier: 'bronze', name: '圖文並茂', desc: '單篇文章放入 3 張圖片', target: 3, value: (s) => s.maxImages },
  { id: 'folders', emblem: '箱', tier: 'bronze', name: '收納大師', desc: '建立 5 個資料夾', target: 5, value: (s) => s.folders },
  { id: 'streak-3', emblem: '火', tier: 'silver', name: '持之以恆', desc: '連續寫作 3 天', target: 3, value: (s) => s.streak.best },
  { id: 'streak-7', emblem: '鐵', tier: 'gold', name: '鋼鐵意志', desc: '連續寫作 7 天', target: 7, value: (s) => s.streak.best },
  { id: 'night-owl', emblem: '夜', tier: 'gold', name: '夜貓子', desc: '在凌晨 0:00 – 4:00 之間更新文章', target: 1, value: (s) => s.nightEdits, secret: true },
];

const countMatches = (text, regex) => (text.match(regex) || []).length;

// ---------- 主計算 ----------
export const computeStats = (folders = [], writingLog = []) => {
  const articles = folders.flatMap((f) => f.articles || []);

  let exp = folders.length * EXP_RULES.perFolder;
  let totalChars = 0;
  let maxMinutes = 0;
  let maxCodeBlocks = 0;
  let maxImages = 0;
  let nightEdits = 0;
  const dateKeys = [...writingLog];

  articles.forEach((a) => {
    const content = a.content || '';
    const chars = countChars(content);
    exp += articleExp(a);
    totalChars += chars;
    maxMinutes = Math.max(maxMinutes, Math.ceil(chars / 400));
    maxCodeBlocks = Math.max(maxCodeBlocks, Math.floor(countMatches(content, /^```/gm) / 2));
    maxImages = Math.max(maxImages, countMatches(content, /!\[[^\]]*\]\([^)]*\)/g));
    if (a.updateTime) {
      dateKeys.push(toDateKey(a.updateTime));
      const hour = new Date(a.updateTime).getHours();
      if (hour >= 0 && hour < 4) nightEdits += 1;
    }
  });

  const stats = {
    exp,
    articles: articles.length,
    published: articles.filter((a) => a.isPublish).length,
    folders: folders.length,
    totalChars,
    maxMinutes,
    maxCodeBlocks,
    maxImages,
    nightEdits,
    streak: computeStreak(dateKeys),
  };

  const lv = levelFromExp(exp);
  stats.level = lv.level;
  stats.levelProgress = lv;
  stats.title = titleForLevel(lv.level);
  stats.nextTitle = nextTitle(lv.level);
  stats.badges = BADGES.map((b) => {
    const value = b.value(stats);
    return { ...b, value, unlocked: value >= b.target, percent: Math.min(100, (value / b.target) * 100) };
  });
  return stats;
};

// 寫作中的 COMBO 門檻（本次新增字數）
export const COMBO_STEPS = [100, 300, 500, 1000, 2000, 3000, 5000];
