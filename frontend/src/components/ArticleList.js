import React, { useEffect, useState } from "react";
import { Pagination } from "antd";
import { UserOutlined, CalendarOutlined, ClockCircleOutlined, CloseOutlined } from "./PixelIcons.js";
import { useHistory, useLocation } from "react-router-dom";
import { getArticleList } from "../api/articles.js";
import { stripMarkdown, readingMinutes, highlight } from "../utils/text.js";
import { PixelLoading } from "./PixelUI.js";
import { useGame } from "../game/GameContext.js";
import './articleList.css';

const PAGE_SIZE = 6;

// 搜尋時讓摘要從關鍵字附近開始，避免關鍵字被截掉
const makeExcerpt = (markdown, keyword) => {
  const text = stripMarkdown(markdown);
  if (!keyword) return text;
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase());
  return idx > 40 ? `…${text.slice(idx - 30)}` : text;
};

// 後端回傳 { 0: {...}, 1: {...}, maximumPages }，轉成陣列
const toArray = (result) => Object.keys(result || {})
  .filter((key) => /^\d+$/.test(key))
  .sort((a, b) => Number(a) - Number(b))
  .map((key) => result[key])
  .filter(Boolean);

// 依閱讀時間給任務難度：1 顆星 ~ 5 顆星
const difficulty = (minutes) => Math.min(5, Math.max(1, Math.ceil(minutes / 3)));

export default function ArticleList() {
  const history = useHistory();
  const location = useLocation();
  const search = new URLSearchParams(location.search).get('search');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const { isRead, readCount } = useGame();

  // 搜尋條件改變時回到第一頁
  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getArticleList(page, search)
      .then((result) => {
        if (cancelled) return;
        setArticles(toArray(result));
        setTotal(Number(result?.maximumPages) || 0);
      })
      .catch(() => {
        if (!cancelled) setArticles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page, search]);

  const onPageChange = (newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const open = (id) => history.push(`/article/${id}`);

  return (
    <div className="page-container">
      <div className="list-heading px-dialog">
        {search ? (
          <>
            <div className="list-heading-label">SEARCH RESULT</div>
            <h1>搜尋結果</h1>
            <p>
              關鍵字
              <button type="button" className="search-chip" onClick={() => history.push('/articleList')}>
                {search} <CloseOutlined />
              </button>
              共找到 {total} 個任務
            </p>
          </>
        ) : (
          <>
            <div className="list-heading-label">QUEST LOG</div>
            <h1>任務日誌</h1>
            <p>
              記錄想法、筆記與學習的冒險旅程<span className="px-blink">▌</span>
              {readCount > 0 && <span className="list-heading-clears">✔ 已完成 {readCount} 個任務</span>}
            </p>
          </>
        )}
      </div>

      {loading ? (
        <PixelLoading />
      ) : articles.length === 0 ? (
        <div className="article-empty px-panel">
          <div className="article-empty-icon">?</div>
          <p>{search ? '這附近沒有找到相關任務…' : '任務板上空空如也…'}</p>
        </div>
      ) : (
        <div className="article-grid">
          {articles.map((article, index) => {
            const minutes = readingMinutes(article.content);
            const stars = difficulty(minutes);
            return (
              <article
                key={article.id}
                className="article-card px-panel"
                tabIndex={0}
                onClick={() => open(article.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') open(article.id); }}
              >
                <span className="article-card-cursor" aria-hidden="true">▶</span>
                <div className="article-card-top">
                  <span className="article-card-no">
                    QUEST {String((page - 1) * PAGE_SIZE + index + 1).padStart(2, '0')}
                  </span>
                  {isRead(article.id) && <span className="clear-stamp">CLEAR</span>}
                  <span className="article-card-stars" title={`難度 ${stars} / 5`}>
                    {'★'.repeat(stars)}<span className="dim">{'★'.repeat(5 - stars)}</span>
                  </span>
                </div>
                <h2 className="article-card-title">{highlight(article.name, search, React)}</h2>
                <p className="article-card-excerpt">
                  {highlight(makeExcerpt(article.content, search), search, React) || '（沒有內容）'}
                </p>
                <div className="article-meta">
                  {article?.articleFolder?.userName && (
                    <span className="px-chip"><UserOutlined /> {article.articleFolder.userName}</span>
                  )}
                  {article?.updateTime && (
                    <span className="px-chip"><CalendarOutlined /> {article.updateTime.substr(0, 10)}</span>
                  )}
                  <span className="px-chip"><ClockCircleOutlined /> {minutes} MIN</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="article-pagination">
          <Pagination
            current={page}
            pageSize={PAGE_SIZE}
            total={total}
            onChange={onPageChange}
            showSizeChanger={false}
          />
        </div>
      )}
    </div>
  );
}
