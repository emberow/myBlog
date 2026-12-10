import React, { useCallback, useEffect, useState } from "react";
import { Input, Modal, Button, message, Drawer, Tag, Tooltip, Empty, Grid } from "antd";
import {
  FolderOutlined,
  FolderOpenOutlined,
  FileTextOutlined,
  PlusOutlined,
  DeleteOutlined,
  RightOutlined,
  MenuOutlined,
  EditOutlined,
  EyeOutlined,
  SaveOutlined,
  CloseOutlined,
  SendOutlined,
  StopOutlined,
  CalendarOutlined,
  UserOutlined,
  FileAddOutlined,
} from "@ant-design/icons";
import MDEditor, { commands } from '@uiw/react-md-editor';
import * as myArticle from "../api/myArticle.js";
import GameOfLife from './LifeGame.js';
import "./MyArticleStyle.css";

const { useBreakpoint } = Grid;

// 名稱輸入 Modal（新增資料夾 / 新增文章共用）
const NameModal = ({ open, title, placeholder, onOk, onCancel }) => {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setName('');
  }, [open]);

  const handleOk = async () => {
    if (!name.trim()) {
      message.error('名稱不可為空', 2);
      return;
    }
    setSaving(true);
    try {
      await onOk(name.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      onCancel={onCancel}
      onOk={handleOk}
      okText="建立"
      cancelText="取消"
      confirmLoading={saving}
      destroyOnClose
    >
      <Input
        autoFocus
        value={name}
        placeholder={placeholder}
        onChange={(e) => setName(e.target.value)}
        onPressEnter={handleOk}
        style={{ marginTop: 8 }}
      />
    </Modal>
  );
};

// 資料夾 / 文章樹
const FolderTree = ({ folders, activeId, openKeys, toggleFolder, onSelectArticle, onAddFolder, onAddArticle, onDelFolder, onDelArticle }) => (
  <div className="folder-tree">
    <div className="folder-tree-header">
      <span>我的資料夾</span>
      <Tooltip title="新增資料夾">
        <Button type="text" size="small" icon={<PlusOutlined />} onClick={onAddFolder} />
      </Tooltip>
    </div>

    {folders.length === 0 && (
      <div className="folder-tree-empty">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="還沒有資料夾" />
        <Button type="primary" icon={<PlusOutlined />} onClick={onAddFolder}>新增資料夾</Button>
      </div>
    )}

    {folders.map((folder) => {
      const isOpen = openKeys.includes(folder.id);
      return (
        <div key={folder.id} className="folder-item">
          <div className="folder-row" onClick={() => toggleFolder(folder.id)}>
            <RightOutlined className={`folder-caret ${isOpen ? 'open' : ''}`} />
            {isOpen ? <FolderOpenOutlined /> : <FolderOutlined />}
            <span className="tree-label">{folder.name}</span>
            <span className="tree-actions">
              <Tooltip title="新增文章">
                <Button
                  type="text"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={(e) => { e.stopPropagation(); onAddArticle(folder.id); }}
                />
              </Tooltip>
              <Tooltip title="刪除資料夾">
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={(e) => { e.stopPropagation(); onDelFolder(folder.id); }}
                />
              </Tooltip>
            </span>
          </div>

          {isOpen && (
            <div className="article-items">
              {(folder.articles || []).length === 0 && (
                <div className="article-items-empty">沒有文章</div>
              )}
              {(folder.articles || []).map((article) => (
                <div
                  key={article.id}
                  className={`article-row ${activeId === article.id ? 'active' : ''}`}
                  onClick={() => onSelectArticle(article.id)}
                >
                  <FileTextOutlined />
                  <span className="tree-label">{article.name}</span>
                  <span className="tree-actions">
                    <Tooltip title="刪除文章">
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={(e) => { e.stopPropagation(); onDelArticle(article.id); }}
                      />
                    </Tooltip>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    })}
  </div>
);

export default function MyArticles() {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [folders, setFolders] = useState([]);
  const [openKeys, setOpenKeys] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [article, setArticle] = useState(null);
  const [value, setValue] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addFolderOpen, setAddFolderOpen] = useState(false);
  const [addArticleFolderId, setAddArticleFolderId] = useState(null);

  const isDirty = isEditMode && value !== (article?.content ?? '');

  const loadFolders = useCallback(async () => {
    const folderList = await myArticle.getFolder();
    setFolders(folderList || []);
    return folderList || [];
  }, []);

  useEffect(() => {
    loadFolders().then((list) => {
      if (list.length) setOpenKeys([list[0].id]);
    });
  }, [loadFolders]);

  // 離開頁面前提醒未儲存
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isDirty) {
        const msg = 'Changes you made may not be saved.';
        event.returnValue = msg;
        return msg;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const confirmDiscard = (onOk) => {
    if (!isDirty) {
      onOk();
      return;
    }
    Modal.confirm({
      title: '尚未儲存的變更',
      content: '目前的修改還沒儲存，確定要放棄嗎？',
      okText: '放棄修改',
      okButtonProps: { danger: true },
      cancelText: '繼續編輯',
      onOk,
    });
  };

  const openArticle = async (id) => {
    const tempArticle = await myArticle.getArticle(id);
    if (!tempArticle) return;
    setIsEditMode(false);
    setIsPreview(false);
    setArticle(tempArticle);
    setValue(tempArticle?.content || '');
    setDrawerOpen(false);
  };

  const selectArticle = (id) => confirmDiscard(() => openArticle(id));

  const toggleFolder = (id) => {
    setOpenKeys((keys) => (keys.includes(id) ? keys.filter((k) => k !== id) : [...keys, id]));
  };

  const handleAddFolder = async (name) => {
    await myArticle.addFolder(name);
    setAddFolderOpen(false);
    message.success('已建立資料夾', 1);
    const list = await loadFolders();
    const created = list[list.length - 1];
    if (created) setOpenKeys((keys) => [...keys, created.id]);
  };

  const handleAddArticle = async (name) => {
    const folderId = addArticleFolderId;
    await myArticle.addArticle(folderId, name);
    setAddArticleFolderId(null);
    message.success('已建立文章', 1);
    setOpenKeys((keys) => (keys.includes(folderId) ? keys : [...keys, folderId]));
    await loadFolders();
  };

  const handleDelFolder = (id) => {
    Modal.confirm({
      title: '刪除資料夾',
      content: '確定要刪除這個資料夾嗎？',
      okText: '刪除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        await myArticle.delFolder(id);
        if (article?.articleFolder?.id === id) setArticle(null);
        message.success('已刪除資料夾', 1);
        await loadFolders();
      },
    });
  };

  const handleDelArticle = (id) => {
    Modal.confirm({
      title: '刪除文章',
      content: '確定要刪除這篇文章嗎？',
      okText: '刪除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        await myArticle.delArticle(id);
        if (article?.id === id) {
          setArticle(null);
          setIsEditMode(false);
        }
        message.success('已刪除文章', 1);
        await loadFolders();
      },
    });
  };

  const startEdit = () => {
    setIsEditMode(true);
    setIsPreview(false);
    setValue(article?.content || '');
  };

  const cancelEdit = () => {
    confirmDiscard(async () => {
      setIsEditMode(false);
      setIsPreview(false);
      const tempArticle = await myArticle.getArticle(article.id);
      if (tempArticle) {
        setArticle(tempArticle);
        setValue(tempArticle?.content || '');
      }
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await myArticle.patchArticle({ id: article.id, content: value });
      setArticle({ ...article, content: value });
      setIsEditMode(false);
      setIsPreview(false);
      message.success('已儲存', 1);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async () => {
    const next = !article.isPublish;
    try {
      await myArticle.patchArticle({ id: article.id, isPublish: next });
      setArticle({ ...article, isPublish: next });
      message.success(next ? '已發布' : '已取消發布', 1);
    } catch (error) {
      message.error(next ? '發布失敗' : '取消發布失敗', 1);
    }
  };

  const tree = (
    <FolderTree
      folders={folders}
      activeId={article?.id}
      openKeys={openKeys}
      toggleFolder={toggleFolder}
      onSelectArticle={selectArticle}
      onAddFolder={() => setAddFolderOpen(true)}
      onAddArticle={(folderId) => setAddArticleFolderId(folderId)}
      onDelFolder={handleDelFolder}
      onDelArticle={handleDelArticle}
    />
  );

  // 手機版不顯示並排預覽
  const editorPreview = isPreview ? 'preview' : (isMobile ? 'edit' : 'live');

  return (
    <div className="my-articles">
      {!isMobile && <aside className="my-articles-sider">{tree}</aside>}

      <Drawer
        placement="left"
        open={isMobile && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={300}
        title="我的文章"
        styles={{ body: { padding: 8 } }}
      >
        {tree}
      </Drawer>

      <main className="my-articles-main">
        {isMobile && (
          <div className="mobile-toolbar">
            <Button icon={<MenuOutlined />} onClick={() => setDrawerOpen(true)}>
              資料夾
            </Button>
            {article && <span className="mobile-toolbar-title">{article.name}</span>}
          </div>
        )}

        {!article ? (
          <div className="editor-empty">
            <GameOfLife />
            <div className="editor-empty-hint">
              <FileAddOutlined />
              <h3>選擇或建立一篇文章</h3>
              <p>{isMobile ? '點擊上方「資料夾」開始' : '從左側資料夾選擇文章開始編輯'}</p>
            </div>
          </div>
        ) : (
          <div className="editor-panel">
            <div className="editor-header">
              <div className="editor-info">
                <div className="editor-title-row">
                  <h2 className="editor-title">{article.name}</h2>
                  {article.isPublish
                    ? <Tag color="success" bordered={false}>已發布</Tag>
                    : <Tag bordered={false}>草稿</Tag>}
                  {isDirty && <Tag color="warning" bordered={false}>未儲存</Tag>}
                </div>
                <div className="article-meta">
                  {article?.articleFolder?.userName && (
                    <span><UserOutlined /> {article.articleFolder.userName}</span>
                  )}
                  {article?.updateTime && (
                    <span><CalendarOutlined /> {article.updateTime.substr(0, 10)}</span>
                  )}
                </div>
              </div>

              <div className="editor-actions">
                {isEditMode ? (
                  <>
                    <Button
                      icon={isPreview ? <EditOutlined /> : <EyeOutlined />}
                      onClick={() => setIsPreview(!isPreview)}
                    >
                      {isPreview ? '編輯' : '預覽'}
                    </Button>
                    <Button icon={<CloseOutlined />} onClick={cancelEdit}>取消</Button>
                    <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={save}>
                      儲存
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      icon={article.isPublish ? <StopOutlined /> : <SendOutlined />}
                      onClick={togglePublish}
                    >
                      {article.isPublish ? '取消發布' : '發布'}
                    </Button>
                    <Button type="primary" icon={<EditOutlined />} onClick={startEdit}>
                      編輯
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="editor-body" data-color-mode="light">
              {isEditMode ? (
                <MDEditor
                  value={value}
                  onChange={(val) => setValue(val ?? '')}
                  preview={editorPreview}
                  height="100%"
                  visibleDragbar={false}
                  commands={[...commands.getCommands()]}
                  extraCommands={[]}
                />
              ) : (
                <div className="editor-readonly">
                  {article.content
                    ? <MDEditor.Markdown source={article.content} />
                    : <Empty description="這篇文章還沒有內容">
                        <Button type="primary" icon={<EditOutlined />} onClick={startEdit}>開始撰寫</Button>
                      </Empty>}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <NameModal
        open={addFolderOpen}
        title="新增資料夾"
        placeholder="資料夾名稱"
        onOk={handleAddFolder}
        onCancel={() => setAddFolderOpen(false)}
      />
      <NameModal
        open={addArticleFolderId !== null}
        title="新增文章"
        placeholder="文章標題"
        onOk={handleAddArticle}
        onCancel={() => setAddArticleFolderId(null)}
      />
    </div>
  );
}
