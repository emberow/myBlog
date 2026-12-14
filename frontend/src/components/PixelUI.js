import React from 'react';
import { Button } from 'antd';

// 載入中：NOW LOADING + 跳動方塊
export const PixelLoading = ({ text = 'NOW LOADING' }) => (
  <div className="px-loading" role="status" aria-live="polite">
    <span>{text}<span className="px-blink">...</span></span>
    <div className="px-loading-bar">
      <span /><span /><span /><span /><span />
    </div>
  </div>
);

// 找不到內容：GAME OVER 畫面
export const GameOver = ({ title = 'GAME OVER', subtitle, actionText = '回到任務日誌', onAction }) => (
  <div className="game-over px-dialog">
    <div className="game-over-title">{title}</div>
    {subtitle && <p className="game-over-sub">{subtitle}</p>}
    {onAction && (
      <div className="game-over-continue">
        <span>CONTINUE?</span>
        <Button type="primary" size="large" onClick={onAction}>
          <span className="px-blink">▶</span> {actionText}
        </Button>
      </div>
    )}
  </div>
);
