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
    colorBgLayout: '#f7f7f9',
    colorText: '#1f2328',
    headerBg: 'rgba(255, 255, 255, 0.85)',
    itemSelectedBg: '#eef2ff',
  },
  dark: {
    colorBgLayout: '#0f1115',
    colorText: '#e6e7eb',
    headerBg: 'rgba(15, 17, 21, 0.85)',
    itemSelectedBg: 'rgba(99, 102, 241, 0.18)',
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
      ?.setAttribute('content', mode === 'dark' ? '#0f1115' : '#ffffff');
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
      colorPrimary: '#4f46e5',
      borderRadius: 10,
      fontFamily: "'Inter', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      colorBgLayout: p.colorBgLayout,
      colorText: p.colorText,
    },
    components: {
      Layout: {
        headerBg: p.headerBg,
        bodyBg: p.colorBgLayout,
      },
      Menu: {
        itemBorderRadius: 8,
        subMenuItemBg: 'transparent',
        itemSelectedBg: p.itemSelectedBg,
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
