import { useState, useEffect } from 'react';

export default function LiveClock() {
  const [time, setTime] = useState(new Date());
  const [blink, setBlink] = useState(true);

  useEffect(() => {
    const t = setInterval(() => {
      setTime(new Date());
      setBlink(b => !b);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const h = String(time.getHours()).padStart(2, '0');
  const m = String(time.getMinutes()).padStart(2, '0');
  const s = String(time.getSeconds()).padStart(2, '0');
  const dateStr = time.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {/* Date */}
      <div style={{
        fontSize: '0.7rem',
        color: '#cbd5e1',
        fontWeight: 700,
        fontFamily: 'var(--font-mono)',
        letterSpacing: '0.5px',
        textAlign: 'right',
        lineHeight: 1.4,
      }}>
        {dateStr.toUpperCase()}
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 28, background: 'var(--border)' }} />

      {/* Clock */}
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '1.05rem',
        fontWeight: 700,
        letterSpacing: '2px',
        color: 'var(--cyan)',
        textShadow: '0 0 10px rgba(0, 245, 255, 0.5)',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        userSelect: 'none',
      }}>
        <span>{h}</span>
        <span style={{ opacity: blink ? 1 : 0.2, transition: 'opacity 0.1s', color: 'rgba(0,245,255,0.6)' }}>:</span>
        <span>{m}</span>
        <span style={{ opacity: blink ? 1 : 0.2, transition: 'opacity 0.1s', color: 'rgba(0,245,255,0.6)' }}>:</span>
        <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>{s}</span>
      </div>
    </div>
  );
}
