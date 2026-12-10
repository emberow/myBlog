// 將 markdown 轉成純文字
export const stripMarkdown = (markdown = '') => markdown
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/[#>*_`~|-]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

// 估算閱讀時間（分鐘）：中日韓文字約 400 字/分，英文約 200 詞/分
export const readingMinutes = (markdown = '') => {
  const text = markdown || '';
  const cjk = (text.match(/[぀-ヿ㐀-䶿一-鿿가-힯]/g) || []).length;
  const words = (text.replace(/[぀-ヿ㐀-䶿一-鿿가-힯]/g, ' ')
    .match(/[A-Za-z0-9]+/g) || []).length;
  return Math.max(1, Math.ceil(cjk / 400 + words / 200));
};

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 把文字中的關鍵字包成 <mark>，回傳 React 可渲染的陣列
export const highlight = (text, keyword, React) => {
  if (!keyword || !text) return text;
  const parts = String(text).split(new RegExp(`(${escapeRegExp(keyword)})`, 'gi'));
  const lower = keyword.toLowerCase();
  return parts.map((part, i) => (
    part.toLowerCase() === lower
      ? React.createElement('mark', { key: i, className: 'search-hit' }, part)
      : part
  ));
};
