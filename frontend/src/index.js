import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import './index.css';
import LoginPage from './components/Login.js';
import Blog from './components/Blog.js';
import reportWebVitals from './reportWebVitals.js';
import { BrowserRouter, Redirect, Route, Switch } from "react-router-dom";

const theme = {
  token: {
    colorPrimary: '#4f46e5',
    borderRadius: 10,
    fontFamily: "'Inter', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    colorBgLayout: '#f7f7f9',
    colorText: '#1f2328',
  },
  components: {
    Layout: {
      headerBg: 'rgba(255, 255, 255, 0.8)',
      bodyBg: '#f7f7f9',
      siderBg: '#ffffff',
    },
    Menu: {
      itemBorderRadius: 8,
      subMenuItemBg: 'transparent',
      itemSelectedBg: '#eef2ff',
    },
  },
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ConfigProvider theme={theme}>
    <BrowserRouter>
      <Switch>
        <Route
          path="/login"
          render={() => (
            localStorage.getItem('accessToken')
              ? <Redirect to="/articleList" />
              : <LoginPage />
          )}
        />
        <Route path="/" render={() => <Blog />} />
      </Switch>
    </BrowserRouter>
  </ConfigProvider>
);

reportWebVitals();
