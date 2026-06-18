import { useState, useEffect } from 'react';
import type { KeyboardEvent } from 'react';
import type { Snippet, LanguageType } from '../types';
import { LANGUAGES } from '../constants';
import { generateId } from '../utils/storage';

interface AddSnippetModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (snippet: Snippet) => void;
  editSnippet?: Snippet | null;
}

export default function AddSnippetModal({ visible, onClose, onSave, editSnippet }: AddSnippetModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<LanguageType>('javascript');
  const [code, setCode] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [favorite, setFavorite] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setIsSubmitting(false);
      if (editSnippet) {
        setTitle(editSnippet.title);
        setDescription(editSnippet.description);
        setLanguage(editSnippet.language);
        setCode(editSnippet.code);
        setTags(editSnippet.tags);
        setFavorite(editSnippet.favorite);
      } else {
        setTitle('');
        setDescription('');
        setLanguage('javascript');
        setCode('');
        setTags([]);
        setFavorite(false);
      }
      setTagInput('');
    }
  }, [editSnippet, visible]);

  if (!visible) return null;

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  };

  const removeTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (!title.trim()) {
      alert('请输入标题');
      return;
    }
    if (!code.trim()) {
      alert('请输入代码内容');
      return;
    }

    setIsSubmitting(true);

    const snippet: Snippet = {
      id: editSnippet?.id || generateId(),
      title: title.trim(),
      description: description.trim(),
      language,
      code,
      tags,
      favorite,
      createdAt: editSnippet?.createdAt || Date.now(),
    };

    onSave(snippet);
    onClose();
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleTabKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = '  ';
      const newValue = code.substring(0, start) + indent + code.substring(end);
      setCode(newValue);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      }, 0);
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          width: '640px',
          maxWidth: '90vw',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '24px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#111827' }}>
            {editSnippet ? '编辑代码片段' : '添加代码片段'}
          </h2>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6b7280',
              padding: '0 8px',
            }}
          >
            ×
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              标题 <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给这个代码片段起个名字"
              style={{
                width: '100%',
                padding: '10px 12px',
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

          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              描述
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简单描述一下这个代码片段的用途"
              style={{
                width: '100%',
                padding: '10px 12px',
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

          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              语言类型
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageType)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px',
                outline: 'none',
                backgroundColor: '#fff',
                boxSizing: 'border-box',
              }}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              标签
            </label>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                minHeight: '42px',
                alignItems: 'center',
              }}
            >
              {tags.map((tag, index) => (
                <span
                  key={index}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    backgroundColor: '#e0e7ff',
                    color: '#4338ca',
                    borderRadius: '4px',
                    fontSize: '13px',
                  }}
                >
                  {tag}
                  <button
                    onClick={() => removeTag(index)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#4338ca', fontSize: '14px' }}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={handleAddTag}
                placeholder="输入标签后按回车添加"
                style={{
                  flex: 1,
                  minWidth: '120px',
                  border: 'none',
                  outline: 'none',
                  fontSize: '14px',
                  padding: '2px 0',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              代码内容 <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleTabKey}
              placeholder="粘贴你的代码...（按 Tab 插入缩进）"
              rows={10}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '13px',
                fontFamily: '"Fira Code", "Consolas", monospace',
                lineHeight: '1.6',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box',
                backgroundColor: '#f9fafb',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#3b82f6')}
              onBlur={(e) => (e.target.style.borderColor = '#d1d5db')}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              id="favorite"
              checked={favorite}
              onChange={(e) => setFavorite(e.target.checked)}
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="favorite" style={{ fontSize: '14px', color: '#374151', cursor: 'pointer' }}>
              标记为收藏（置顶显示）
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              backgroundColor: '#fff',
              color: '#374151',
              fontSize: '14px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{
              padding: '10px 24px',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: isSubmitting ? '#93c5fd' : '#3b82f6',
              color: '#fff',
              fontSize: '14px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              fontWeight: 500,
            }}
          >
            {editSnippet ? '保存修改' : '添加'}
          </button>
        </div>
      </div>
    </div>
  );
}
