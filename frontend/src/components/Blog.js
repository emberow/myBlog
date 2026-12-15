import React, { useState } from "react";
import { Input, Layout, Dropdown, Button, FloatButton, Tooltip } from "antd";
import {
  LoginOutlined,
  LogoutOutlined,
  UserOutlined,
  ReadOutlined,
  EditOutlined,
  SearchOutlined,
  CloseOutlined,
  DownOutlined,
  SunOutlined,
  MoonOutlined,
  SoundOutlined,
  MutedOutlined,
} from "./PixelIcons.js";
import { Route, Switch, Redirect, useHistory, useLocation } from "react-router-dom";
import MyArticles from './MyArticles.js';
import Article from './Article.js';
import ArticleList from "./ArticleList.js";
import { useTheme } from '../theme.js';
import { useGame } from '../game/GameContext.js';
import { ExpBar } from '../game/PlayerModal.js';
import { useSoundSetting } from '../game/sound.js';
import './Blog.css';

const { Header, Content } = Layout;

export default function Blog() {
  const history = useHistory();
  const location = useLocation();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const { mode, toggle } = useTheme();
  const [soundOn, setSoundOn] = useSoundSetting();
  const { stats, openPlayer } = useGame();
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
      label: '任務日誌',
      onClick: () => history.push('/articleList'),
    },
    ...(isLogin ? [{
      key: 'player',
      icon: <UserOutlined />,
      label: stats ? `冒險者檔案（LV.${stats.level}）` : '冒險者檔案',
      onClick: openPlayer,
      disabled: !stats,
    }, {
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
      placeholder="搜尋任務..."
      onSearch={onSearch}
      allowClear
      size="large"
      enterButton={<SearchOutlined />}
      className="blog-search"
    />
  );

  return (
    <Layout className="blog-layout">
      <Header className="blog-header">
        <div className="blog-header-inner">
          <div className="blog-logo" onClick={() => history.push('/articleList')}>
            <span className="blog-logo-mark">B</span>
            <span className="blog-logo-text">BLOG</span>
          </div>

          <div className="blog-search-desktop">{searchInput}</div>

          <div className="blog-header-actions">
            <Button
              type="text"
              className="blog-icon-btn blog-search-toggle"
              icon={mobileSearchOpen ? <CloseOutlined /> : <SearchOutlined />}
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              aria-label="搜尋"
            />
            <Tooltip title={soundOn ? '音效：開（點擊關閉）' : '音效：關（點擊開啟）'}>
              <Button
                type="text"
                className={`blog-icon-btn ${soundOn ? '' : 'is-muted'}`}
                icon={soundOn ? <SoundOutlined /> : <MutedOutlined />}
                onClick={() => setSoundOn(!soundOn)}
                aria-label={soundOn ? '關閉音效' : '開啟音效'}
                aria-pressed={soundOn}
              />
            </Tooltip>
            <Tooltip title={mode === 'dark' ? '切換到白天' : '切換到夜晚'}>
              <Button
                type="text"
                className="blog-icon-btn"
                icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
                onClick={toggle}
                aria-label="切換主題"
              />
            </Tooltip>
            <Dropdown menu={{ items: menuItems }} placement="bottomRight" trigger={['click']}>
              <button className="blog-user" type="button">
                <span className={`blog-user-avatar ${userName ? '' : 'guest'}`}>
                  {userName ? userName[0].toUpperCase() : '?'}
                </span>
                <span className="blog-user-info">
                  <span className="blog-user-tag">
                    {stats ? <span className="blog-user-level">LV.{stats.level}</span> : (userName ? 'P1' : 'GUEST')}
                    {stats && <> · {stats.title.name}</>}
                  </span>
                  <span className="blog-user-name">{userName || '旅人'}</span>
                  {stats && (
                    <span className="blog-user-exp"><ExpBar progress={stats.levelProgress} compact /></span>
                  )}
                </span>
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
      <FloatButton.BackTop visibilityHeight={600} tooltip="回到頂端" />
    </Layout>
  );
}
