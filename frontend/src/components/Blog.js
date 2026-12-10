import React, { useState } from "react";
import { Input, Layout, Dropdown, Avatar, Button } from "antd";
import {
  UserOutlined,
  LoginOutlined,
  LogoutOutlined,
  ReadOutlined,
  EditOutlined,
  SearchOutlined,
  CloseOutlined,
  DownOutlined,
} from "@ant-design/icons";
import { Route, Switch, Redirect, useHistory, useLocation } from "react-router-dom";
import MyArticles from './MyArticles.js';
import Article from './Article.js';
import ArticleList from "./ArticleList.js";
import './Blog.css';

const { Header, Content } = Layout;

export default function Blog() {
  const history = useHistory();
  const location = useLocation();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const userName = localStorage.getItem('userName');
  const isLogin = !!localStorage.getItem('accessToken');
  const currentSearch = new URLSearchParams(location.search).get('search') || '';

  const onSearch = (value) => {
    const keyword = value?.trim();
    history.push(keyword ? `/articleList?search=${encodeURIComponent(keyword)}` : '/articleList');
    setMobileSearchOpen(false);
  };

  const logOut = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userName");
    window.location.href = "/articleList";
  };

  const menuItems = [
    {
      key: 'articleList',
      icon: <ReadOutlined />,
      label: '文章列表',
      onClick: () => history.push('/articleList'),
    },
    ...(isLogin ? [{
      key: 'myarticles',
      icon: <EditOutlined />,
      label: '我的文章',
      onClick: () => history.push('/myarticles'),
    }] : []),
    { type: 'divider' },
    isLogin
      ? { key: 'logout', icon: <LogoutOutlined />, label: '登出', danger: true, onClick: logOut }
      : { key: 'login', icon: <LoginOutlined />, label: '登入', onClick: () => history.push('/login') },
  ];

  const searchInput = (
    <Input.Search
      key={currentSearch}
      defaultValue={currentSearch}
      placeholder="搜尋文章..."
      onSearch={onSearch}
      allowClear
      size="large"
      className="blog-search"
    />
  );

  return (
    <Layout className="blog-layout">
      <Header className="blog-header">
        <div className="blog-header-inner">
          <div className="blog-logo" onClick={() => history.push('/articleList')}>
            <span className="blog-logo-mark">B</span>
            <span className="blog-logo-text">Blog</span>
          </div>

          <div className="blog-search-desktop">{searchInput}</div>

          <div className="blog-header-actions">
            <Button
              type="text"
              shape="circle"
              className="blog-search-toggle"
              icon={mobileSearchOpen ? <CloseOutlined /> : <SearchOutlined />}
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              aria-label="搜尋"
            />
            <Dropdown menu={{ items: menuItems }} placement="bottomRight" trigger={['click']}>
              <button className="blog-user" type="button">
                <Avatar
                  size={32}
                  icon={!userName && <UserOutlined />}
                  style={{ backgroundColor: userName ? 'var(--color-primary)' : '#d1d5db' }}
                >
                  {userName?.[0]?.toUpperCase()}
                </Avatar>
                <span className="blog-user-name">{userName || 'Guest'}</span>
                <DownOutlined className="blog-user-arrow" />
              </button>
            </Dropdown>
          </div>
        </div>
        {mobileSearchOpen && <div className="blog-search-mobile">{searchInput}</div>}
      </Header>

      <Content className="blog-content">
        <Switch>
          <Route path="/articleList" component={ArticleList} />
          <Route path="/myarticles" component={MyArticles} />
          <Route path="/article/:id" component={Article} />
          <Route exact path="/">
            <Redirect to="/articleList" />
          </Route>
        </Switch>
      </Content>
    </Layout>
  );
}
