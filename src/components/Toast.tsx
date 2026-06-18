import { useEffect } from 'react';

interface ToastProps {
  message: string;
  visible: boolean;
  onClose: () => void;
  type?: 'success' | 'error' | 'info';
  onUndo?: () => void;
}

export default function Toast({ message, visible, onClose, type = 'success', onUndo }: ToastProps) {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(onClose, onUndo ? 5000 : 2000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose, onUndo]);

  if (!visible) return null;

  const bgColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';

  return (
    <div
      style={{
        position: 'fixed',
        top: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: bgColor,
        color: '#fff',
        padding: '10px 20px',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: 9999,
        fontSize: '14px',
        fontWeight: 500,
        animation: 'slideDown 0.3s ease-out',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <span>{message}</span>
      {onUndo && (
        <button
          onClick={() => {
            onUndo();
          }}
          style={{
            background: 'rgba(255,255,255,0.25)',
            border: '1px solid rgba(255,255,255,0.5)',
            color: '#fff',
            padding: '4px 12px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          撤销
        </button>
      )}
    </div>
  );
}
