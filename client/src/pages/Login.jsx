import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Particle starfield background
function StarField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 600 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.2 + 0.2,
      alpha: Math.random() * 0.6 + 0.1,
      speed: Math.random() * 0.3 + 0.05,
      twinkle: Math.random() * Math.PI * 2,
    }));

    let animId;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = Date.now() / 1000;
      stars.forEach(s => {
        s.y += s.speed;
        s.twinkle += 0.02;
        if (s.y > canvas.height) { s.y = 0; s.x = Math.random() * canvas.width; }
        const alpha = s.alpha * (0.6 + 0.4 * Math.sin(s.twinkle));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 245, 255, ${alpha})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    }
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />;
}

// Hexagon grid background
function HexGrid() {
  return (
    <div style={{
      position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden',
    }}>
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id="hex" x="0" y="0" width="60" height="52" patternUnits="userSpaceOnUse">
            <polygon points="30,2 58,16 58,44 30,50 2,44 2,16" fill="none" stroke="rgba(0,245,255,0.04)" strokeWidth="1" />
          </pattern>
          <pattern id="hex2" x="30" y="26" width="60" height="52" patternUnits="userSpaceOnUse">
            <polygon points="30,2 58,16 58,44 30,50 2,44 2,16" fill="none" stroke="rgba(0,245,255,0.025)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hex)" />
        <rect width="100%" height="100%" fill="url(#hex2)" />
      </svg>
    </div>
  );
}

// (ScanBeam removed — particles handle movement)

export default function Login() {
  const [role, setRole] = useState('official');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(null);
  const [showPass, setShowPass] = useState(false);
  const [bootStep, setBootStep] = useState(0);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Boot sequence animation
  useEffect(() => {
    const steps = [0, 1, 2, 3];
    steps.forEach((_, i) => {
      setTimeout(() => setBootStep(i + 1), i * 300 + 200);
    });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password, role);
      navigate(user.role === 'official' ? '/official/dashboard' : '/public/portal');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const bootLines = [
    'SURAKSHA AI ENGINE v3.1 — ONLINE',
    'CONNECTING TO CRIME INTELLIGENCE NETWORK...',
    'ENCRYPTION LAYER: AES-256 · STATUS: ACTIVE',
    'AWAITING OPERATOR AUTHENTICATION',
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-void)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative', overflow: 'hidden' }}>
      <StarField />
      <HexGrid />

      {/* Glow orbs */}
      <div style={{ position: 'fixed', top: '-20%', right: '-10%', width: '50vw', height: '50vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,122,255,0.07) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none', zIndex: 0, animation: 'orbMoveA 15s ease-in-out infinite alternate' }} />
      <div style={{ position: 'fixed', bottom: '-20%', left: '-10%', width: '45vw', height: '45vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.06) 0%, transparent 70%)', filter: 'blur(70px)', pointerEvents: 'none', zIndex: 0, animation: 'orbMoveB 20s ease-in-out infinite alternate' }} />

      <div style={{ width: '100%', maxWidth: 460, position: 'relative', zIndex: 1, animation: 'loginReveal 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) both' }}>

        {/* ── LOGO HEADER ── */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          {/* Animated shield logo */}
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
            <div style={{
              width: 80, height: 80, borderRadius: '20px',
              background: 'linear-gradient(135deg, rgba(0,245,255,0.12), rgba(0,122,255,0.12))',
              border: '1px solid rgba(0,245,255,0.3)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.4rem',
              boxShadow: '0 0 40px rgba(0,245,255,0.2), 0 0 80px rgba(0,245,255,0.08)',
              animation: 'logoFloat 3s ease-in-out infinite',
              position: 'relative', zIndex: 1,
            }}>🛡️</div>

            {/* Rotating ring */}
            <div style={{
              position: 'absolute', inset: -6,
              border: '1px solid transparent',
              borderRadius: 26,
              borderTop: '1px solid rgba(0,245,255,0.5)',
              borderRight: '1px solid rgba(0,245,255,0.2)',
              animation: 'rotate360 3s linear infinite',
            }} />
            <div style={{
              position: 'absolute', inset: -12,
              border: '1px solid transparent',
              borderRadius: 32,
              borderBottom: '1px solid rgba(168,85,247,0.3)',
              borderLeft: '1px solid rgba(168,85,247,0.1)',
              animation: 'rotate360 5s linear infinite reverse',
            }} />
          </div>

          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '2rem',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #00f5ff, #007aff, #a855f7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '5px',
            marginBottom: 4,
            textShadow: 'none',
          }}>SURAKSHA AI</h1>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '4px', fontFamily: 'var(--font-mono)' }}>
            Crime Intelligence System
          </p>

          {/* Boot sequence */}
          <div style={{
            marginTop: 14,
            padding: '10px 14px',
            background: 'rgba(0,245,255,0.03)',
            border: '1px solid rgba(0,245,255,0.08)',
            borderRadius: 8,
            textAlign: 'left',
            minHeight: 72,
          }}>
            {bootLines.slice(0, bootStep).map((line, i) => (
              <div key={i} style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
                color: i === bootStep - 1 ? 'var(--cyan)' : 'var(--text-muted)',
                letterSpacing: '0.5px', lineHeight: 1.7,
                animation: 'fadeInUp 0.3s ease both',
              }}>
                <span style={{ color: 'var(--green)', marginRight: 6 }}>{i === bootStep - 1 ? '►' : '✓'}</span>
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* ── LOGIN CARD ── */}
        <div style={{
          background: 'rgba(5, 13, 26, 0.85)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(0,245,255,0.12)',
          borderRadius: 20,
          padding: 32,
          boxShadow: '0 0 60px rgba(0,245,255,0.06), 0 40px 80px rgba(0,0,0,0.6)',
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Card shine */}
          <div style={{
            position: 'absolute', top: 0, left: '-100%', width: '60%', height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.5), transparent)',
            animation: 'cardSweep 4s ease-in-out infinite',
          }} />

          {/* ── ROLE SELECTOR ── */}
          <div style={{
            display: 'flex',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 12,
            padding: 4,
            marginBottom: 24,
            border: '1px solid rgba(0,245,255,0.06)',
          }}>
            {['official', 'public'].map(r => (
              <button
                key={r}
                onClick={() => setRole(r)}
                style={{
                  flex: 1, padding: '10px 8px', borderRadius: 9,
                  fontSize: '0.82rem', fontWeight: 600,
                  textTransform: 'uppercase', letterSpacing: '1px',
                  border: 'none', cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  background: role === r ? (
                    r === 'official'
                      ? 'linear-gradient(135deg, rgba(0,245,255,0.15), rgba(0,122,255,0.15))'
                      : 'linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,180,90,0.15))'
                  ) : 'transparent',
                  color: role === r ? (r === 'official' ? 'var(--cyan)' : 'var(--green)') : 'var(--text-muted)',
                  boxShadow: role === r ? (
                    r === 'official'
                      ? '0 0 20px rgba(0,245,255,0.1), inset 0 0 20px rgba(0,245,255,0.05)'
                      : '0 0 20px rgba(0,255,136,0.1), inset 0 0 20px rgba(0,255,136,0.05)'
                  ) : 'none',
                  borderWidth: role === r ? '1px' : 0,
                  borderStyle: 'solid',
                  borderColor: role === r ? (r === 'official' ? 'rgba(0,245,255,0.2)' : 'rgba(0,255,136,0.2)') : 'transparent',
                }}
              >
                {r === 'official' ? '🛡️ OFFICER' : '👤 PUBLIC'}
              </button>
            ))}
          </div>

          {/* ── FORM ── */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Username */}
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '1.5px', fontFamily: 'var(--font-mono)' }}>
                {role === 'official' ? 'Officer ID' : 'Username'}
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: focused === 'user' ? 'var(--cyan)' : 'var(--text-muted)', fontSize: '1rem', transition: 'color 0.2s' }}>
                  {role === 'official' ? '🔐' : '👤'}
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  onFocus={() => setFocused('user')}
                  onBlur={() => setFocused(null)}
                  placeholder={role === 'official' ? 'officer1' : 'public1'}
                  required
                  style={{ paddingLeft: 40, background: focused === 'user' ? 'rgba(0,245,255,0.04)' : 'rgba(0,0,0,0.3)' }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '1.5px', fontFamily: 'var(--font-mono)' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: focused === 'pass' ? 'var(--cyan)' : 'var(--text-muted)', fontSize: '1rem', transition: 'color 0.2s' }}>🔑</span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocused('pass')}
                  onBlur={() => setFocused(null)}
                  placeholder="••••••••"
                  required
                  style={{ paddingLeft: 40, paddingRight: 42, background: focused === 'pass' ? 'rgba(0,245,255,0.04)' : 'rgba(0,0,0,0.3)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4, fontSize: '0.9rem', transition: 'color 0.2s' }}
                  onMouseOver={e => e.currentTarget.style.color = 'var(--cyan)'}
                  onMouseOut={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(255,34,68,0.08)',
                border: '1px solid rgba(255,34,68,0.25)',
                borderRadius: 10, padding: '10px 14px',
                fontSize: '0.82rem', color: 'var(--red)',
                display: 'flex', alignItems: 'center', gap: 8,
                animation: 'fadeInUp 0.3s ease',
                fontFamily: 'var(--font-mono)',
              }}>
                ⚠ {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '14px',
                borderRadius: 12,
                fontSize: '0.92rem', fontWeight: 700,
                letterSpacing: '2px', textTransform: 'uppercase',
                border: `1px solid ${role === 'official' ? 'rgba(0,245,255,0.3)' : 'rgba(0,255,136,0.3)'}`,
                background: role === 'official'
                  ? 'linear-gradient(135deg, rgba(0,245,255,0.12), rgba(0,122,255,0.12))'
                  : 'linear-gradient(135deg, rgba(0,255,136,0.12), rgba(0,180,90,0.12))',
                color: role === 'official' ? 'var(--cyan)' : 'var(--green)',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                transition: 'all 0.3s ease',
                boxShadow: role === 'official'
                  ? '0 0 0 rgba(0,245,255,0)'
                  : '0 0 0 rgba(0,255,136,0)',
                position: 'relative', overflow: 'hidden',
              }}
              onMouseOver={e => {
                if (!loading) {
                  e.currentTarget.style.boxShadow = role === 'official'
                    ? '0 0 30px rgba(0,245,255,0.2), 0 0 60px rgba(0,245,255,0.08)'
                    : '0 0 30px rgba(0,255,136,0.2), 0 0 60px rgba(0,255,136,0.08)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseOut={e => {
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.transform = 'none';
              }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <div style={{ width: 16, height: 16, border: '2px solid rgba(0,245,255,0.2)', borderTopColor: 'var(--cyan)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                  AUTHENTICATING...
                </span>
              ) : (
                `⚡ ${role === 'official' ? 'Access Command Center' : 'Enter Safety Portal'}`
              )}
            </button>
          </form>

          {/* Credentials hint */}
          <div style={{
            marginTop: 20, padding: '12px 14px',
            background: 'rgba(0,245,255,0.03)',
            border: '1px solid rgba(0,245,255,0.07)',
            borderRadius: 10,
          }}>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6, fontFamily: 'var(--font-mono)' }}>
              ◈ Demo Credentials
            </div>
            {role === 'official' ? (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', lineHeight: 1.9 }}>
                <span style={{ color: 'var(--cyan)' }}>officer1</span> / pass123<br />
                <span style={{ color: 'var(--cyan)' }}>admin</span> / admin123
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                <span style={{ color: 'var(--green)' }}>public1</span> / pass123
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 16, fontFamily: 'var(--font-mono)', letterSpacing: '0.5px', lineHeight: 1.8 }}>
          🔒 SECURED · AES-256 ENCRYPTED<br />
          SURAKSHA AI ENGINE v3.1 · AUTHORIZED PERSONNEL ONLY
        </p>
      </div>

      <style>{`
        @keyframes loginReveal {
          from { opacity: 0; transform: translateY(30px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes logoFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes rotate360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes orbMoveA { from { transform: translate(0,0) scale(1); } to { transform: translate(5vw,5vh) scale(1.2); } }
        @keyframes orbMoveB { from { transform: translate(0,0) scale(1); } to { transform: translate(-5vw,-5vh) scale(1.15); } }
        @keyframes cardSweep { 0%{left:-60%;opacity:0} 50%{opacity:1} 100%{left:160%;opacity:0} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
