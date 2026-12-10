import React, { useEffect, useState } from "react";
import { Pagination, Skeleton, Empty, Tag } from "antd";
import { UserOutlined, CalendarOutlined, ArrowRightOutlined, ClockCircleOutlined } from "@ant-design/icons";
import { useHistory, useLocation } from "react-router-dom";
import { getArticleList } from "../api/articles.js";
import { stripMarkdown, readingMinutes, highlight } from "../utils/text.js";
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

export default function ArticleList() {
  const history = useHistory();
  const location = useLocation();
  const search = new URLSearchParams(location.search).get('search');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);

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

  return (
    <div className="page-container">
      <div className="list-heading">
        {search ? (
          <>
            <h1>搜尋結果</h1>
            <p>
              關鍵字 <Tag color="purple" closable onClose={() => history.push('/articleList')}>{search}</Tag>
              共 {total} 篇
            </p>
          </>
        ) : (
          <>
            <h1>最新文章</h1>
            <p>記錄想法、筆記與學習</p>
          </>
        )}
      </div>

      {loading ? (
        <div className="article-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="article-card" key={i}>
              <Skeleton active paragraph={{ rows: 3 }} />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="article-empty">
          <Empty description={search ? '找不到相關文章' : '目前還沒有文章'} />
        </div>
      ) : (
        <div className="article-grid">
          {articles.map((article) => (
            <article
              key={article.id}
              className="article-card"
              tabIndex={0}
              onClick={() => history.push(`/article/${article.id}`)}
              onKeyDown={(e) => { if (e.key === 'Enter') history.push(`/article/${article.id}`); }}
            >
              <h2 className="article-card-title">{highlight(article.name, search, React)}</h2>
              <p className="article-card-excerpt">
                {highlight(makeExcerpt(article.content, search), search, React) || '（沒有內容）'}
              </p>
              <div className="article-card-footer">
                <div className="article-meta">
                  {article?.articleFolder?.userName && (
                    <span><UserOutlined /> {article.articleFolder.userName}</span>
                  )}
                  {article?.updateTime && (
                    <span><CalendarOutlined /> {article.updateTime.substr(0, 10)}</span>
                  )}
                  <span><ClockCircleOutlined /> {readingMinutes(article.content)} 分鐘</span>
                </div>
                <ArrowRightOutlined className="article-card-arrow" />
              </div>
            </article>
          ))}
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
