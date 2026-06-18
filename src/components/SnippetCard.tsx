import type { Snippet } from '../types';
import { getLanguageInfo } from '../constants';
import { useMemo } from 'react';

interface SnippetCardProps {
  snippet: Snippet;
  isActive: boolean;
  searchQuery: string;
  isSelected: boolean;
  selectMode: boolean;
  onClick: () => void;
  onToggleFavorite: () => void;
  onDelete: () => void;
  onToggleSelect: () => void;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;

  const regex = useMemo(() => {
    try {
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(${escaped})`, 'gi');
    } catch {
      return null;
    }
  }, [query]);

  if (!regex) return <>{text}</>;

  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} style={{ backgroundColor: '#fef08a', color: 'inherit', padding: '0 1px', borderRadius: '2px' }}>
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function SnippetCard({
  snippet,
  isActive,
  searchQuery,
  isSelected,
  selectMode,
  onClick,
  onToggleFavorite,
  onDelete,
  onToggleSelect,
}: SnippetCardProps) {
  const langInfo = getLanguageInfo(snippet.language);
  const date = new Date(snippet.createdAt).toLocaleDateString('zh-CN');

  const handleCardClick = (e: React.MouseEvent) => {
    if (selectMode) {
      e.stopPropagation();
      onToggleSelect();
    } else {
      onClick();
    }
  };

  return (
    <div
      onClick={handleCardClick}
      style={{
        padding: '14px',
        borderRadius: '8px',
        border: isSelected ? '2px solid #10b981' : isActive ? '2px solid #3b82f6' : '1px solid #e5e7eb',
        backgroundColor: isSelected ? '#ecfdf5' : isActive ? '#eff6ff' : '#fff',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        marginBottom: '10px',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!isActive && !isSelected) {
          e.currentTarget.style.borderColor = '#93c5fd';
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive && !isSelected) {
          e.currentTarget.style.borderColor = '#e5e7eb';
          e.currentTarget.style.boxShadow = 'none';
        }
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '8px' }}>
        {selectMode && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '18px',
              height: '18px',
              cursor: 'pointer',
              marginRight: '8px',
              accentColor: '#10b981',
            }}
          />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              backgroundColor: langInfo.color + '20',
              color: langInfo.color,
              fontSize: '11px',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {langInfo.icon}
          </span>
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: '14px',
                fontWeight: 600,
                color: '#111827',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {snippet.favorite && <span style={{ marginRight: '4px' }}>⭐</span>}
              <HighlightText text={snippet.title} query={searchQuery} />
            </h3>
            <p
              style={{
                margin: '2px 0 0 0',
                fontSize: '12px',
                color: '#6b7280',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <HighlightText text={snippet.description || '无描述'} query={searchQuery} />
            </p>
          </div>
        </div>
      </div>

      {snippet.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '8px' }}>
          {snippet.tags.slice(0, 3).map((tag, idx) => (
            <span
              key={idx}
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                backgroundColor: '#f3f4f6',
                color: '#4b5563',
                borderRadius: '4px',
              }}
            >
              <HighlightText text={tag} query={searchQuery} />
            </span>
          ))}
          {snippet.tags.length > 3 && (
            <span style={{ fontSize: '11px', color: '#9ca3af' }}>+{snippet.tags.length - 3}</span>
          )}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '11px', color: '#9ca3af' }}>{date}</span>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            style={{
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
            title={snippet.favorite ? '取消收藏' : '添加收藏'}
          >
            {snippet.favorite ? '⭐' : '☆'}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            style={{
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              padding: '2px 6px',
              borderRadius: '4px',
              color: '#ef4444',
            }}
            title="删除"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  );
}
