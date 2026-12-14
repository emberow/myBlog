import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './pixel-antd.css';
import LoginPage from './components/Login.js';
import Blog from './components/Blog.js';
import reportWebVitals from './reportWebVitals.js';
import { ThemeProvider } from './theme.js';
import { BrowserRouter, Redirect, Route, Switch } from "react-router-dom";

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ThemeProvider>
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
  </ThemeProvider>
);

reportWebVitals();
