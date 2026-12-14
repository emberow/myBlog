import React, { createContext, useContext, useEffect, useState } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';

const STORAGE_KEY = 'theme';
const ThemeContext = createContext({ mode: 'light', toggle: () => {} });

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const systemPrefersDark = () =>
  window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

const palette = {
  light: {
    colorPrimary: '#3f6fd8',
    colorBgLayout: 'transparent',
    colorBgContainer: '#fffaf0',
    colorBgElevated: '#fffaf0',
    colorText: '#2b2135',
    colorBorder: '#2b2135',
    themeColor: '#f3ead3',
  },
  dark: {
    colorPrimary: '#6b95ff',
    colorBgLayout: 'transparent',
    colorBgContainer: '#232741',
    colorBgElevated: '#232741',
    colorText: '#f1ecdf',
    colorBorder: '#07080f',
    themeColor: '#151726',
  },
};

export function ThemeProvider({ children }) {
  // 使用者沒手動選過時跟隨系統
  const [userMode, setUserMode] = useState(readStored);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const mode = userMode || (systemDark ? 'dark' : 'light');

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    // @uiw/react-md-editor 依據這個屬性切換配色
    root.setAttribute('data-color-mode', mode);
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', palette[mode].themeColor);
  }, [mode]);

  const toggle = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    setUserMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 無法寫入時只影響記憶，不影響切換
    }
  };

  const p = palette[mode];
  const config = {
    algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: p.colorPrimary,
      colorError: '#d94f4f',
      colorSuccess: '#3fa66b',
      colorWarning: '#f2b134',
      borderRadius: 0,
      borderRadiusLG: 0,
      borderRadiusSM: 0,
      borderRadiusXS: 0,
      fontFamily: "'Cubic 11', 'Noto Sans TC', monospace",
      fontSize: 15,
      controlHeight: 38,
      colorBgLayout: p.colorBgLayout,
      colorBgContainer: p.colorBgContainer,
      colorBgElevated: p.colorBgElevated,
      colorText: p.colorText,
      colorBorder: p.colorBorder,
      motionDurationMid: '0.1s',
      motionDurationSlow: '0.15s',
    },
    components: {
      Layout: {
        headerBg: p.colorBgContainer,
        bodyBg: 'transparent',
      },
    },
  };

  return (
    <ThemeContext.Provider value={{ mode, toggle }}>
      <ConfigProvider theme={config}>{children}</ConfigProvider>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
