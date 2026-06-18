import { useState, useMemo, useRef, useEffect } from 'react';
import type { Snippet, LanguageType } from './types';
import { LANGUAGES, getLanguageInfo } from './constants';
import {
  loadSnippets,
  saveSnippets,
  copyToClipboard,
  exportSnippets,
  importSnippets,
} from './utils/storage';
import SnippetCard from './components/SnippetCard';
import CodeHighlight from './components/CodeHighlight';
import AddSnippetModal from './components/AddSnippetModal';
import Toast from './components/Toast';

const initialSnippets = loadSnippets();

function App() {
  const [snippets, setSnippets] = useState<Snippet[]>(initialSnippets);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSnippets.length > 0 ? initialSnippets[0].id : null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<LanguageType | 'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editSnippet, setEditSnippet] = useState<Snippet | null>(null);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [isEditing, setIsEditing] = useState(false);
  const [editCode, setEditCode] = useState('');
  const [editingSnippetId, setEditingSnippetId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const deletedRef = useRef<
    Array<{ id: string; snippet: Snippet; timer: ReturnType<typeof setTimeout> }>
  >([]);
  const deletedIdCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ visible: true, message, type });
  };

  const updateSnippets = (newSnippets: Snippet[]) => {
    setSnippets(newSnippets);
    saveSnippets(newSnippets);
  };

  const handleTabKey = (e: React.KeyboardEvent<HTMLTextAreaElement>, value: string, onChange: (val: string) => void) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = '  ';
      const newValue = value.substring(0, start) + indent + value.substring(end);
      onChange(newValue);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      }, 0);
    }
  };

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredSnippets.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSnippets.map((s) => s.id)));
    }
  };

  const handleToggleSelectMode = () => {
    setSelectMode(!selectMode);
    setSelectedIds(new Set());
  };

  const handleExportAll = () => {
    exportSnippets(snippets);
    showToast(`已导出 ${snippets.length} 个片段`);
    setShowExportMenu(false);
  };

  const handleExportSelected = () => {
    const selected = snippets.filter((s) => selectedIds.has(s.id));
    if (selected.length === 0) {
      showToast('请先选择要导出的片段', 'error');
      return;
    }
    exportSnippets(selected, `selected-snippets-${new Date().toISOString().slice(0, 10)}.json`);
    showToast(`已导出选中的 ${selected.length} 个片段`);
    setShowExportMenu(false);
  };

  const handleExportFavorites = () => {
    const favorites = snippets.filter((s) => s.favorite);
    if (favorites.length === 0) {
      showToast('没有收藏的片段', 'error');
      return;
    }
    exportSnippets(favorites, `favorite-snippets-${new Date().toISOString().slice(0, 10)}.json`);
    showToast(`已导出收藏的 ${favorites.length} 个片段`);
    setShowExportMenu(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length === 0) return;
    const jsonFiles = Array.from(files).filter((f) => f.name.endsWith('.json'));
    if (jsonFiles.length === 0) {
      showToast('请拖拽 .json 格式的文件', 'error');
      return;
    }
    let totalNew = 0;
    for (const file of jsonFiles) {
      try {
        const imported = await importSnippets(file);
        const existingIds = new Set(snippets.map((s) => s.id));
        const newItems = imported.filter((s) => !existingIds.has(s.id));
        if (newItems.length > 0) {
          const merged = [...newItems, ...snippets];
          updateSnippets(merged);
          totalNew += newItems.length;
        }
      } catch {
        showToast(`导入文件 ${file.name} 失败`, 'error');
      }
    }
    if (totalNew > 0) {
      showToast(`导入成功，新增 ${totalNew} 个片段`);
    } else {
      showToast('没有新的片段被导入', 'info');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showExportMenu]);

  const filteredSnippets = useMemo(() => {
    let result = [...snippets];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.title.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.tags.some((t) => t.toLowerCase().includes(query)) ||
          s.code.toLowerCase().includes(query)
      );
    }

    if (languageFilter !== 'all') {
      result = result.filter((s) => s.language === languageFilter);
    }

    result.sort((a, b) => {
      if (a.favorite !== b.favorite) {
        return b.favorite ? 1 : -1;
      }
      return b.createdAt - a.createdAt;
    });

    return result;
  }, [snippets, searchQuery, languageFilter]);

  const selectedSnippet = snippets.find((s) => s.id === selectedId) || null;

  const handleSaveSnippet = (snippet: Snippet) => {
    if (editSnippet) {
      const updated = snippets.map((s) => (s.id === snippet.id ? snippet : s));
      updateSnippets(updated);
      showToast('修改成功');
    } else {
      const updated = [snippet, ...snippets];
      updateSnippets(updated);
      setSelectedId(snippet.id);
      showToast('添加成功');
    }
    setEditSnippet(null);
  };

  const handleToggleFavorite = (id: string) => {
    const updated = snippets.map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s));
    updateSnippets(updated);
    const target = updated.find((s) => s.id === id);
    showToast(target?.favorite ? '已加入收藏' : '已取消收藏');
  };

  const handleDelete = (id: string) => {
    const snippet = snippets.find((s) => s.id === id);
    if (!snippet) return;
    const updated = snippets.filter((s) => s.id !== id);
    updateSnippets(updated);
    if (selectedId === id) {
      setSelectedId(updated.length > 0 ? updated[0].id : null);
    }
    if (editingSnippetId === id) {
      setIsEditing(false);
      setEditingSnippetId(null);
      setEditCode('');
    }
    deletedIdCounter.current += 1;
    const deletedId = `del-${deletedIdCounter.current}`;
    const timer = setTimeout(() => {
      deletedRef.current = deletedRef.current.filter((d) => d.id !== deletedId);
    }, 5000);
    deletedRef.current.push({ id: deletedId, snippet, timer });
    const count = deletedRef.current.length;
    showToast(`已删除${count > 1 ? `（共${count}条）` : ''}`, 'info');
  };

  const handleUndoDelete = () => {
    if (deletedRef.current.length === 0) return;
    const restoredSnippets: Snippet[] = [];
    for (const item of deletedRef.current) {
      clearTimeout(item.timer);
      restoredSnippets.push(item.snippet);
    }
    deletedRef.current = [];
    const restoredMap = new Map(restoredSnippets.map((s) => [s.id, s]));
    const filteredExisting = snippets.filter((s) => !restoredMap.has(s.id));
    const updated = [...restoredSnippets, ...filteredExisting];
    updateSnippets(updated);
    if (restoredSnippets.length > 0) {
      setSelectedId(restoredSnippets[0].id);
    }
    setToast({ visible: false, message: '', type: 'success' });
  };

  const handleCopy = async () => {
    if (!selectedSnippet) return;
    const success = await copyToClipboard(selectedSnippet.code);
    showToast(success ? '已复制到剪贴板' : '复制失败', success ? 'success' : 'error');
  };

  const handleEdit = () => {
    if (!selectedSnippet) return;
    setEditCode(selectedSnippet.code);
    setEditingSnippetId(selectedSnippet.id);
    setIsEditing(true);
  };

  const handleSaveInlineEdit = () => {
    if (!editingSnippetId) return;
    const target = snippets.find((s) => s.id === editingSnippetId);
    if (!target) {
      showToast('该片段已被删除，保存取消', 'error');
      setIsEditing(false);
      setEditingSnippetId(null);
      setEditCode('');
      return;
    }
    const updated = snippets.map((s) =>
      s.id === editingSnippetId ? { ...s, code: editCode } : s
    );
    updateSnippets(updated);
    setIsEditing(false);
    setEditingSnippetId(null);
    showToast('保存成功');
  };

  const handleCancelInlineEdit = () => {
    setIsEditing(false);
    setEditingSnippetId(null);
    setEditCode('');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const imported = await importSnippets(file);
      const existingIds = new Set(snippets.map((s) => s.id));
      const newItems = imported.filter((s) => !existingIds.has(s.id));
      const merged = [...newItems, ...snippets];
      updateSnippets(merged);
      showToast(`导入成功，新增 ${newItems.length} 个片段`);
    } catch {
      showToast('导入失败，请检查文件格式', 'error');
    }

    e.target.value = '';
  };

  const handleOpenAddModal = () => {
    setEditSnippet(null);
    setShowModal(true);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#f5f7fa' }}>
      <header
        style={{
          padding: '14px 24px',
          backgroundColor: '#fff',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '24px' }}>📋</span>
          <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#111827' }}>
            代码片段管理器
          </h1>
          <span
            style={{
              fontSize: '12px',
              color: '#6b7280',
              backgroundColor: '#f3f4f6',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            共 {snippets.length} 个片段
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleToggleSelectMode}
            style={{
              padding: '8px 14px',
              border: selectMode ? '1px solid #10b981' : '1px solid #d1d5db',
              borderRadius: '6px',
              backgroundColor: selectMode ? '#ecfdf5' : '#fff',
              color: selectMode ? '#065f46' : '#374151',
              fontSize: '13px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            {selectMode ? '✓ 退出多选' : '☑️ 多选'}
          </button>
          <button
            onClick={handleImportClick}
            style={{
              padding: '8px 14px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              backgroundColor: '#fff',
              color: '#374151',
              fontSize: '13px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            📥 导入
          </button>
          <div ref={exportMenuRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              style={{
                padding: '8px 14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                backgroundColor: '#fff',
                color: '#374151',
                fontSize: '13px',
                cursor: 'pointer',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              📤 导出 <span style={{ fontSize: '10px' }}>▼</span>
            </button>
            {showExportMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: '0',
                  marginTop: '4px',
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  zIndex: 100,
                  minWidth: '140px',
                  overflow: 'hidden',
                }}
              >
                <button
                  onClick={handleExportAll}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '13px',
                    color: '#374151',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  📦 导出全部
                </button>
                <button
                  onClick={handleExportSelected}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '13px',
                    color: selectedIds.size > 0 ? '#374151' : '#9ca3af',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  disabled={selectedIds.size === 0}
                >
                  ✅ 导出选中 {selectedIds.size > 0 && `(${selectedIds.size})`}
                </button>
                <button
                  onClick={handleExportFavorites}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '13px',
                    color: snippets.some((s) => s.favorite) ? '#374151' : '#9ca3af',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  disabled={!snippets.some((s) => s.favorite)}
                >
                  ⭐ 导出收藏
                </button>
              </div>
            )}
          </div>
          <button
            onClick={handleOpenAddModal}
            style={{
              padding: '8px 18px',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: '#3b82f6',
              color: '#fff',
              fontSize: '13px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            + 新建片段
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportFile}
            style={{ display: 'none' }}
          />
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <aside
          style={{
            width: '360px',
            borderRight: '1px solid #e5e7eb',
            backgroundColor: '#fafafa',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
          }}
        >
          <div style={{ padding: '16px', borderBottom: '1px solid #e5e7eb', backgroundColor: '#fff' }}>
            <div style={{ position: 'relative', marginBottom: '12px' }}>
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#9ca3af',
                  fontSize: '14px',
                }}
              >
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索标题、描述、标签或代码内容..."
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#3b82f6')}
                onBlur={(e) => (e.target.style.borderColor = '#d1d5db')}
              />
            </div>
            {selectMode && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', padding: '8px 12px', backgroundColor: '#ecfdf5', borderRadius: '6px' }}>
                <span style={{ fontSize: '13px', color: '#065f46', fontWeight: 500 }}>
                  已选择 {selectedIds.size} 项
                </span>
                <button
                  onClick={handleSelectAll}
                  style={{
                    padding: '4px 12px',
                    border: '1px solid #10b981',
                    borderRadius: '4px',
                    backgroundColor: '#fff',
                    color: '#065f46',
                    fontSize: '12px',
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  {selectedIds.size === filteredSnippets.length ? '取消全选' : '全选'}
                </button>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                onClick={() => setLanguageFilter('all')}
                style={{
                  padding: '5px 12px',
                  border: languageFilter === 'all' ? '1px solid #3b82f6' : '1px solid #d1d5db',
                  borderRadius: '16px',
                  backgroundColor: languageFilter === 'all' ? '#eff6ff' : '#fff',
                  color: languageFilter === 'all' ? '#2563eb' : '#6b7280',
                  fontSize: '12px',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                全部
              </button>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.value}
                  onClick={() => setLanguageFilter(lang.value)}
                  style={{
                    padding: '5px 12px',
                    border: languageFilter === lang.value ? `1px solid ${lang.color}` : '1px solid #d1d5db',
                    borderRadius: '16px',
                    backgroundColor: languageFilter === lang.value ? lang.color + '15' : '#fff',
                    color: languageFilter === lang.value ? lang.color : '#6b7280',
                    fontSize: '12px',
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
            {filteredSnippets.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
                <p style={{ margin: 0, fontSize: '14px' }}>
                  {searchQuery || languageFilter !== 'all' ? '没有找到匹配的片段' : '暂无代码片段'}
                </p>
                {!searchQuery && languageFilter === 'all' && (
                  <button
                    onClick={handleOpenAddModal}
                    style={{
                      marginTop: '12px',
                      padding: '8px 16px',
                      border: 'none',
                      borderRadius: '6px',
                      backgroundColor: '#3b82f6',
                      color: '#fff',
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    添加第一个片段
                  </button>
                )}
              </div>
            ) : (
              filteredSnippets.map((snippet) => (
                <SnippetCard
                  key={snippet.id}
                  snippet={snippet}
                  isActive={snippet.id === selectedId}
                  searchQuery={searchQuery}
                  isSelected={selectedIds.has(snippet.id)}
                  selectMode={selectMode}
                  onClick={() => setSelectedId(snippet.id)}
                  onToggleFavorite={() => handleToggleFavorite(snippet.id)}
                  onDelete={() => handleDelete(snippet.id)}
                  onToggleSelect={() => handleToggleSelect(snippet.id)}
                />
              ))
            )}
          </div>
        </aside>

        <main
          style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          {isDragging && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                border: '3px dashed #3b82f6',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                margin: '8px',
              }}
            >
              <div style={{ textAlign: 'center', color: '#3b82f6' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📁</div>
                <div style={{ fontSize: '18px', fontWeight: 600 }}>释放以导入 .json 文件</div>
              </div>
            </div>
          )}
          {selectedSnippet ? (
            <>
              <div
                style={{
                  padding: '16px 24px',
                  backgroundColor: '#fff',
                  borderBottom: '1px solid #e5e7eb',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    {(() => {
                      const langInfo = getLanguageInfo(selectedSnippet.language);
                      return (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '40px',
                            height: '40px',
                            borderRadius: '8px',
                            backgroundColor: langInfo.color + '20',
                            color: langInfo.color,
                            fontSize: '13px',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {langInfo.icon}
                        </span>
                      );
                    })()}
                    <div style={{ minWidth: 0 }}>
                      <h2
                        style={{
                          margin: 0,
                          fontSize: '18px',
                          fontWeight: 600,
                          color: '#111827',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        {selectedSnippet.favorite && <span>⭐</span>}
                        {selectedSnippet.title}
                      </h2>
                      {selectedSnippet.description && (
                        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
                          {selectedSnippet.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={handleCopy}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        backgroundColor: '#fff',
                        color: '#374151',
                        fontSize: '13px',
                        cursor: 'pointer',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      📋 复制代码
                    </button>
                    <button
                      onClick={handleEdit}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        backgroundColor: '#fff',
                        color: '#374151',
                        fontSize: '13px',
                        cursor: 'pointer',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      ✏️ 编辑
                    </button>
                    <button
                      onClick={() => handleToggleFavorite(selectedSnippet.id)}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        backgroundColor: selectedSnippet.favorite ? '#fef3c7' : '#fff',
                        color: selectedSnippet.favorite ? '#92400e' : '#374151',
                        fontSize: '13px',
                        cursor: 'pointer',
                        fontWeight: 500,
                      }}
                    >
                      {selectedSnippet.favorite ? '⭐ 已收藏' : '☆ 收藏'}
                    </button>
                  </div>
                </div>

                {selectedSnippet.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' }}>
                    {selectedSnippet.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: '12px',
                          padding: '4px 10px',
                          backgroundColor: '#e0e7ff',
                          color: '#4338ca',
                          borderRadius: '4px',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: '12px', fontSize: '12px', color: '#9ca3af' }}>
                  创建于 {new Date(selectedSnippet.createdAt).toLocaleString('zh-CN')}
                </div>
              </div>

              <div style={{ flex: 1, overflow: 'auto', padding: '20px', backgroundColor: '#282c34' }}>
                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexShrink: 0 }}>
                      <button
                        onClick={handleSaveInlineEdit}
                        style={{
                          padding: '6px 16px',
                          border: 'none',
                          borderRadius: '6px',
                          backgroundColor: '#10b981',
                          color: '#fff',
                          fontSize: '13px',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        💾 保存
                      </button>
                      <button
                        onClick={handleCancelInlineEdit}
                        style={{
                          padding: '6px 16px',
                          border: '1px solid #6b7280',
                          borderRadius: '6px',
                          backgroundColor: 'transparent',
                          color: '#d1d5db',
                          fontSize: '13px',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        取消
                      </button>
                    </div>
                    <textarea
                      value={editCode}
                      onChange={(e) => setEditCode(e.target.value)}
                      onKeyDown={(e) => handleTabKey(e, editCode, setEditCode)}
                      style={{
                        flex: 1,
                        width: '100%',
                        padding: '16px',
                        border: '1px solid #4b5563',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontFamily: '"Fira Code", "Consolas", monospace',
                        lineHeight: '1.6',
                        outline: 'none',
                        resize: 'none',
                        backgroundColor: '#1e2127',
                        color: '#abb2bf',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                ) : (
                  <CodeHighlight code={selectedSnippet.code} language={selectedSnippet.language} searchQuery={searchQuery} />
                )}
              </div>
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                color: '#9ca3af',
              }}
            >
              <div style={{ fontSize: '80px', marginBottom: '16px' }}>💻</div>
              <p style={{ fontSize: '16px', margin: '0 0 8px 0' }}>选择一个代码片段查看详情</p>
              <p style={{ fontSize: '13px', margin: '0 0 8px 0' }}>或者点击右上角「新建片段」添加你的第一个代码</p>
              <p style={{ fontSize: '12px', margin: 0, color: '#3b82f6' }}>💡 也可以拖拽 .json 文件到此处导入</p>
            </div>
          )}
        </main>
      </div>

      <AddSnippetModal
        visible={showModal}
        onClose={() => {
          setShowModal(false);
          setEditSnippet(null);
        }}
        onSave={handleSaveSnippet}
        editSnippet={editSnippet}
      />

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, visible: false }))}
        onUndo={deletedRef.current.length > 0 ? handleUndoDelete : undefined}
      />
    </div>
  );
}

export default App;
