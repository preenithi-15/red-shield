import { useToast } from '../context/ToastContext.jsx';

const toastIcons = {
  success: '✅',
  error: '⛔',
  warning: '⚠️',
  info: 'ℹ️',
};

const toastColors = {
  success: { border: 'rgba(0,255,136,0.3)', accent: '#00ff88', bg: 'rgba(0,255,136,0.06)' },
  error:   { border: 'rgba(255,34,68,0.35)',  accent: '#ff2244', bg: 'rgba(255,34,68,0.07)' },
  warning: { border: 'rgba(255,140,0,0.35)',  accent: '#ff8c00', bg: 'rgba(255,140,0,0.07)' },
  info:    { border: 'rgba(0,245,255,0.3)',   accent: '#00f5ff', bg: 'rgba(0,245,255,0.06)' },
};

export default function ToastContainer() {
  const { toasts } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 20, right: 20,
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      pointerEvents: 'none',
    }}>
      {toasts.map(t => {
        const colors = toastColors[t.type] || toastColors.info;
        return (
          <div
            key={t.id}
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '13px 16px',
              borderRadius: 12,
              background: `rgba(5, 13, 26, 0.92)`,
              border: `1px solid ${colors.border}`,
              backdropFilter: 'blur(20px)',
              boxShadow: `0 0 30px ${colors.bg}, 0 8px 32px rgba(0,0,0,0.5)`,
              minWidth: 280,
              maxWidth: 380,
              animation: 'toastSlideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Progress bar */}
            <div style={{
              position: 'absolute',
              bottom: 0, left: 0,
              height: 2,
              background: colors.accent,
              animation: 'toastTimer 4s linear forwards',
              boxShadow: `0 0 6px ${colors.accent}`,
              borderRadius: '0 0 12px 0',
            }} />

            {/* Left accent line */}
            <div style={{
              position: 'absolute',
              left: 0, top: '15%', bottom: '15%',
              width: 2,
              background: colors.accent,
              borderRadius: '0 2px 2px 0',
              boxShadow: `0 0 8px ${colors.accent}`,
            }} />

            {/* Icon */}
            <span style={{ fontSize: '1rem', flexShrink: 0, marginTop: 1, paddingLeft: 8 }}>{toastIcons[t.type]}</span>

            {/* Content */}
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: '0.78rem',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: colors.accent,
                fontFamily: 'var(--font-mono)',
                marginBottom: 2,
                fontWeight: 700,
              }}>
                {t.type}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                {t.message}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
