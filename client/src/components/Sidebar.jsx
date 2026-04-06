import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navItems = [
  { path: '/official/dashboard',    label: 'Command Center',  icon: '⬡', sub: 'Overview & Live Feed' },
  { path: '/official/analytics',    label: 'Analytics',       icon: '◈', sub: 'Crime Trends & Stats' },
  { path: '/official/risk-analysis',label: 'Risk Analysis',   icon: '◉', sub: 'Threat Assessment' },
  { path: '/official/alerts',       label: 'Alerts',          icon: '▲', sub: 'Live Incident Alerts' },
  { path: '/official/firs',         label: 'FIR Records',     icon: '▣', sub: 'Case Management' },
  { path: '/official/patrol-router',label: 'Patrol Router',   icon: '◎', sub: 'Route Optimization' },
  { path: '/official/ai-insights',  label: 'AI Insights',     icon: '◆', sub: 'Intelligence Engine' },
];

// Animated particle canvas for sidebar background
function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const particles = Array.from({ length: 220 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.5 + 0.3,
      alpha: Math.random() * 0.5 + 0.1,
    }));

    let animId;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 245, 255, ${p.alpha})`;
        ctx.fill();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 80) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0, 245, 255, ${0.08 * (1 - dist / 80)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.6 }}
    />
  );
}

// Animated counter
function AnimatedNumber({ value, color }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const end = parseInt(value) || 0;
    if (start === end) { setDisplay(end); return; }
    const step = Math.ceil(end / 20);
    const timer = setInterval(() => {
      start = Math.min(start + step, end);
      setDisplay(start);
      if (start >= end) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 700, color }}>
      {display}
    </span>
  );
}

function StatMini({ label, value, change, color, icon }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 12px', borderRadius: '10px',
      background: 'rgba(0, 245, 255, 0.03)',
      border: '1px solid rgba(0, 245, 255, 0.06)',
      transition: 'all 0.3s ease',
      cursor: 'default',
    }}
    onMouseOver={e => e.currentTarget.style.borderColor = 'rgba(0,245,255,0.2)'}
    onMouseOut={e => e.currentTarget.style.borderColor = 'rgba(0,245,255,0.06)'}
    >
      <div>
        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 2 }}>{label}</div>
        {change !== undefined && (
          <div style={{ fontSize: '0.62rem', color: change > 0 ? 'var(--red)' : 'var(--green)', marginTop: 2 }}>
            {change > 0 ? '▲' : '▼'} {Math.abs(change)}%
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <AnimatedNumber value={value} color={color} />
      </div>
    </div>
  );
}

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout, apiFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState({ fir_count: 0, fir_change: 0, risk_zones: 0, alert_count: 0 });
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  async function fetchStats() {
    try {
      const res = await apiFetch('/api/official/sidebar-stats');
      if (res.ok) setStats(await res.json());
    } catch {}
  }

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  const timeStr = currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const dateStr = currentTime.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 99, backdropFilter: 'blur(4px)' }}
        />
      )}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} style={{
        width: 'var(--sidebar-width)',
        height: '100vh',
        position: 'fixed',
        top: 0, left: 0,
        background: 'linear-gradient(180deg, #02060e 0%, #030c1a 60%, #020508 100%)',
        borderRight: '1px solid rgba(0, 245, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100,
        overflow: 'hidden',
        transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      }}>
        <ParticleCanvas />

        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

          {/* ── LOGO SECTION ── */}
          <div style={{ padding: '20px 18px 14px', borderBottom: '1px solid rgba(0,245,255,0.06)' }}>
            {/* Logo mark */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{
                width: 44, height: 44, borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(0,245,255,0.15), rgba(0,122,255,0.15))',
                border: '1px solid rgba(0,245,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.3rem', position: 'relative',
                boxShadow: '0 0 20px rgba(0,245,255,0.2)',
                animation: 'logoGlow 3s ease-in-out infinite',
                flexShrink: 0,
              }}>
                🛡️
                <div style={{
                  position: 'absolute', inset: -1,
                  borderRadius: 13,
                  background: 'conic-gradient(from 0deg, transparent, rgba(0,245,255,0.4), transparent)',
                  animation: 'rotate360 4s linear infinite',
                  zIndex: -1,
                }} />
              </div>
              <div>
                <div style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: '#00f5ff',
                  letterSpacing: '3px',
                  textShadow: '0 0 20px rgba(0,245,255,0.5)',
                }}>
                  SURAKSHA
                </div>
                <div style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.65rem',
                  color: 'rgba(0,245,255,0.5)',
                  letterSpacing: '4px',
                }}>AI · v3.1</div>
              </div>
            </div>

            {/* Live Clock */}
            <div style={{
              background: 'rgba(0,245,255,0.04)',
              border: '1px solid rgba(0,245,255,0.08)',
              borderRadius: 10,
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: '#00f5ff', letterSpacing: 2, textShadow: '0 0 10px rgba(0,245,255,0.5)' }}>
                {timeStr}
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                {dateStr}<br />
                <span style={{ color: 'var(--green)', fontSize: '0.6rem' }}>● LIVE</span>
              </span>
            </div>
          </div>

          {/* ── LIVE STATS ── */}
          <div style={{ padding: '14px 14px 8px' }}>
            <div style={{
              fontSize: '0.62rem', color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '2px',
              marginBottom: 10, fontFamily: 'var(--font-mono)',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ color: 'var(--green)', fontSize: '0.5rem' }}>●</span>
              System Status
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <StatMini label="Active FIRs" value={stats.fir_count} change={stats.fir_change} color="var(--cyan)" />
              <StatMini label="High-Risk Zones" value={stats.risk_zones} color="var(--red)" />
              <StatMini label="Active Alerts" value={stats.alert_count} color="var(--orange)" />
            </div>
          </div>

          {/* Priority alert removed — shown on right panel of dashboard */}

          {/* ── NAVIGATION ── */}
          <nav style={{ flex: 1, overflow: 'auto', padding: '6px 10px' }}>
            <div style={{
              fontSize: '0.6rem', color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '2px',
              padding: '6px 8px 8px', fontFamily: 'var(--font-mono)',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span>──</span> Navigation <span>──</span>
            </div>
            {navItems.map((item, idx) => {
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    marginBottom: 3,
                    textDecoration: 'none',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    background: isActive ? 'rgba(0,245,255,0.07)' : 'transparent',
                    border: `1px solid ${isActive ? 'rgba(0,245,255,0.2)' : 'transparent'}`,
                    animation: `slideInLeft 0.4s ease ${idx * 0.05}s both`,
                  }}
                  onMouseOver={e => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'rgba(0,245,255,0.04)';
                      e.currentTarget.style.borderColor = 'rgba(0,245,255,0.1)';
                    }
                  }}
                  onMouseOut={e => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'transparent';
                    }
                  }}
                >
                  {/* Active indicator */}
                  {isActive && (
                    <div style={{
                      position: 'absolute', left: 0, top: '15%', bottom: '15%',
                      width: 3, borderRadius: '0 2px 2px 0',
                      background: 'var(--cyan)',
                      boxShadow: '0 0 10px rgba(0,245,255,0.6)',
                    }} />
                  )}

                  {/* Icon */}
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1rem',
                    background: isActive ? 'rgba(0,245,255,0.12)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isActive ? 'rgba(0,245,255,0.3)' : 'rgba(255,255,255,0.05)'}`,
                    color: isActive ? 'var(--cyan)' : 'var(--text-muted)',
                    transition: 'all 0.25s ease',
                    flexShrink: 0,
                    fontFamily: 'var(--font-mono)',
                    textShadow: isActive ? '0 0 10px rgba(0,245,255,0.8)' : 'none',
                  }}>
                    {item.icon}
                  </div>

                  {/* Labels */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.88rem',
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? 'var(--cyan)' : 'var(--text-secondary)',
                      transition: 'color 0.2s ease',
                      letterSpacing: '0.3px',
                    }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.3px' }}>
                      {item.sub}
                    </div>
                  </div>

                  {/* Alert badge */}
                  {item.label === 'Alerts' && stats.alert_count > 0 && (
                    <div style={{
                      background: 'var(--red)', color: '#fff',
                      fontSize: '0.62rem', fontWeight: 700,
                      padding: '2px 6px', borderRadius: 10,
                      minWidth: 20, textAlign: 'center',
                      boxShadow: '0 0 10px rgba(255,34,68,0.5)',
                      animation: 'badgePulseRed 2s ease-in-out infinite',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {stats.alert_count}
                    </div>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* ── USER FOOTER ── */}
          <div style={{
            borderTop: '1px solid rgba(0,245,255,0.06)',
            padding: '12px 14px',
            background: 'rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              {/* Avatar */}
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: 'linear-gradient(135deg, rgba(0,245,255,0.2), rgba(0,122,255,0.2))',
                border: '1px solid rgba(0,245,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.9rem', fontWeight: 700, color: 'var(--cyan)',
                boxShadow: '0 0 15px rgba(0,245,255,0.15)',
                flexShrink: 0,
                fontFamily: 'var(--font-mono)',
              }}>
                {user?.full_name?.[0]?.toUpperCase() || 'O'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-bright)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.full_name || 'Officer'}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {user?.badge_number || 'TN-POLICE'}
                </div>
              </div>
              <button
                onClick={logout}
                title="Logout"
                style={{
                  background: 'rgba(255,34,68,0.08)', border: '1px solid rgba(255,34,68,0.2)',
                  borderRadius: 8, padding: '6px 10px', color: 'var(--red)',
                  fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s ease',
                  flexShrink: 0,
                }}
                onMouseOver={e => { e.currentTarget.style.background = 'rgba(255,34,68,0.2)'; e.currentTarget.style.boxShadow = '0 0 10px rgba(255,34,68,0.2)'; }}
                onMouseOut={e => { e.currentTarget.style.background = 'rgba(255,34,68,0.08)'; e.currentTarget.style.boxShadow = 'none'; }}
              >⏻</button>
            </div>

            {/* System info */}
            <div style={{
              background: 'rgba(0,245,255,0.03)',
              border: '1px solid rgba(0,245,255,0.06)',
              borderRadius: 8, padding: '6px 10px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
                SURAKSHA AI ENGINE v3.1
              </span>
              <span className="live-indicator" style={{ fontSize: '0.6rem' }}>ONLINE</span>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes logoGlow {
            0%, 100% { box-shadow: 0 0 20px rgba(0,245,255,0.2); }
            50% { box-shadow: 0 0 30px rgba(0,245,255,0.4), 0 0 50px rgba(0,245,255,0.15); }
          }
          @keyframes rotate360 {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes slideInLeft {
            from { opacity: 0; transform: translateX(-20px); }
            to { opacity: 1; transform: translateX(0); }
          }
          @keyframes scanLine {
            0% { transform: scaleX(0); opacity: 0; }
            50% { transform: scaleX(1); opacity: 1; }
            100% { transform: scaleX(0); opacity: 0; }
          }
          @keyframes badgePulseRed {
            0%, 100% { box-shadow: 0 0 8px rgba(255,34,68,0.4); }
            50% { box-shadow: 0 0 16px rgba(255,34,68,0.7); }
          }
          .live-indicator {
            display: inline-flex; align-items: center; gap: 4px;
            color: var(--green); font-family: var(--font-mono);
            text-transform: uppercase; letter-spacing: 1px;
          }
          .live-indicator::before {
            content: ''; width: 5px; height: 5px; border-radius: 50%;
            background: var(--green);
            animation: pulseDotGreen 1.5s ease-in-out infinite;
          }
          @keyframes pulseDotGreen {
            0%, 100% { box-shadow: 0 0 0 0 rgba(0, 255, 136, 0.5); }
            50% { box-shadow: 0 0 0 5px rgba(0, 255, 136, 0); }
          }
        `}</style>
      </aside>
    </>
  );
}
