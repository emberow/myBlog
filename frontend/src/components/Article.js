import React, { useEffect, useRef, useState } from "react";
import { useParams, useHistory } from 'react-router-dom';
import { Button, Skeleton, Result, Collapse } from "antd";
import {
  ArrowLeftOutlined,
  UserOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import MDEditor from '@uiw/react-md-editor';
import { getArticle } from "../api/articles.js";
import { readingMinutes } from "../utils/text.js";
import './articleList.css';

const HEADER_OFFSET = 88;

// 閱讀進度條
const ReadingProgress = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return <div className="reading-progress" style={{ width: `${progress}%` }} />;
};

// 目錄清單
const TocList = ({ headings, activeId, onJump }) => {
  const minLevel = Math.min(...headings.map((h) => h.level));
  return (
    <ul className="toc-list">
      {headings.map((h) => (
        <li key={h.id} style={{ paddingLeft: (h.level - minLevel) * 12 }}>
          <a
            href={`#${h.id}`}
            className={activeId === h.id ? 'active' : ''}
            onClick={(e) => { e.preventDefault(); onJump(h.id); }}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
};

export default function Article() {
  const history = useHistory();
  const { id } = useParams();
  const bodyRef = useRef(null);
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [headings, setHeadings] = useState([]);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    setLoading(true);
    getArticle(id)
      .then(setArticle)
      .catch(() => setArticle(null))
      .finally(() => setLoading(false));
    window.scrollTo(0, 0);
  }, [id]);

  // 從渲染後的 markdown 擷取 h1~h3 作為目錄
  useEffect(() => {
    if (!article || !bodyRef.current) {
      setHeadings([]);
      return;
    }
    const nodes = bodyRef.current.querySelectorAll('h1[id], h2[id], h3[id]');
    setHeadings(Array.from(nodes).map((node) => ({
      id: node.id,
      text: node.textContent.trim(),
      level: Number(node.tagName[1]),
    })).filter((h) => h.text));
  }, [article]);

  // 捲動時標示目前段落
  useEffect(() => {
    if (headings.length === 0) return undefined;
    const onScroll = () => {
      let current = headings[0].id;
      headings.forEach((h) => {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= HEADER_OFFSET + 8) current = h.id;
      });
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [headings]);

  const jumpTo = (headingId) => {
    const el = document.getElementById(headingId);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET, behavior: 'smooth' });
    window.history.replaceState(null, '', `#${headingId}`);
  };

  const goBack = () => {
    if (window.history.length > 1) {
      history.goBack();
    } else {
      history.push('/articleList');
    }
  };

  const hasToc = headings.length >= 2;

  return (
    <>
      {article && <ReadingProgress />}
      <div className={`page-container article-page ${hasToc ? 'with-toc' : ''}`}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={goBack} className="article-back">
          返回
        </Button>

        {loading ? (
          <Skeleton active title={{ width: '60%' }} paragraph={{ rows: 8 }} />
        ) : !article ? (
          <Result
            status="404"
            title="找不到文章"
            subTitle="這篇文章可能已被刪除或尚未發布"
            extra={<Button type="primary" onClick={() => history.push('/articleList')}>回到文章列表</Button>}
          />
        ) : (
          <div className="article-layout">
            <div className="article-main">
              <header className="article-header">
                <h1 className="article-title">{article.name}</h1>
                <div className="article-meta">
                  {article?.articleFolder?.userName && (
                    <span><UserOutlined /> {article.articleFolder.userName}</span>
                  )}
                  {article?.updateTime && (
                    <span><CalendarOutlined /> {article.updateTime.substr(0, 10)}</span>
                  )}
                  <span><ClockCircleOutlined /> 約 {readingMinutes(article.content)} 分鐘</span>
                </div>
              </header>

              {hasToc && (
                <Collapse
                  className="toc-mobile"
                  size="small"
                  items={[{
                    key: 'toc',
                    label: <span><UnorderedListOutlined /> 目錄</span>,
                    children: <TocList headings={headings} activeId={activeId} onJump={jumpTo} />,
                  }]}
                />
              )}

              <div className="article-body" ref={bodyRef}>
                <MDEditor.Markdown source={article.content || ''} />
              </div>
            </div>

            {hasToc && (
              <aside className="toc-desktop">
                <div className="toc-title">目錄</div>
                <TocList headings={headings} activeId={activeId} onJump={jumpTo} />
              </aside>
            )}
          </div>
        )}
      </div>
    </>
  );
}
