import React, { useEffect, useState } from "react";
import { useParams, useHistory } from 'react-router-dom';
import { Button, Skeleton, Result } from "antd";
import { ArrowLeftOutlined, UserOutlined, CalendarOutlined } from "@ant-design/icons";
import MDEditor from '@uiw/react-md-editor';
import { getArticle } from "../api/articles.js";
import './articleList.css';

export default function Article() {
  const history = useHistory();
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getArticle(id)
      .then(setArticle)
      .catch(() => setArticle(null))
      .finally(() => setLoading(false));
    window.scrollTo(0, 0);
  }, [id]);

  const goBack = () => {
    if (window.history.length > 1) {
      history.goBack();
    } else {
      history.push('/articleList');
    }
  };

  return (
    <div className="page-container article-page">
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
        <>
          <header className="article-header">
            <h1 className="article-title">{article.name}</h1>
            <div className="article-meta">
              {article?.articleFolder?.userName && (
                <span><UserOutlined /> {article.articleFolder.userName}</span>
              )}
              {article?.updateTime && (
                <span><CalendarOutlined /> {article.updateTime.substr(0, 10)}</span>
              )}
            </div>
          </header>
          <div className="article-body" data-color-mode="light">
            <MDEditor.Markdown source={article.content || ''} />
          </div>
        </>
      )}
    </div>
  );
}
