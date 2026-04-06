import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useState, useEffect } from 'react';
import Login from './pages/Login.jsx';
import Sidebar from './components/Sidebar.jsx';
import LiveClock from './components/LiveClock.jsx';
import Dashboard from './pages/official/Dashboard.jsx';
import Analytics from './pages/official/Analytics.jsx';
import RiskAnalysis from './pages/official/RiskAnalysis.jsx';
import Alerts from './pages/official/Alerts.jsx';
import PatrolRouter from './pages/official/PatrolRouter.jsx';
import AIInsights from './pages/official/AIInsights.jsx';
import FIRDashboard from './pages/official/FIRDashboard.jsx';
import PublicPortal from './pages/public/PublicPortal.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import GlobalParticles from './components/GlobalParticles.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

// Page title mapping
const pageTitles = {
  '/official/dashboard':     { title: 'Command Center', subtitle: 'Real-time Crime Intelligence Overview', icon: '⬡' },
  '/official/analytics':     { title: 'Analytics Hub', subtitle: 'Crime Trends & Statistical Analysis', icon: '◈' },
  '/official/risk-analysis': { title: 'Risk Analysis', subtitle: 'Threat Assessment & Zone Intelligence', icon: '◉' },
  '/official/alerts':        { title: 'Live Alerts', subtitle: 'Active Incident Management Console', icon: '▲' },
  '/official/firs':          { title: 'FIR Records', subtitle: 'First Information Report Case Board', icon: '▣' },
  '/official/patrol-router': { title: 'Patrol Router', subtitle: 'AI-Optimized Route Planning System', icon: '◎' },
  '/official/ai-insights':   { title: 'AI Insights', subtitle: 'Machine Intelligence Analytics Engine', icon: '◆' },
};

// Animated background orbs
function BackgroundOrbs() {
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
      {/* Orb 1 — Top left blue */}
      <div style={{
        position: 'absolute', width: '40vw', height: '40vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0, 122, 255, 0.08) 0%, transparent 70%)',
        top: '-10%', left: '-10%',
        animation: 'orbMoveA 20s ease-in-out infinite alternate',
        filter: 'blur(40px)',
      }} />
      {/* Orb 2 — Bottom right purple */}
      <div style={{
        position: 'absolute', width: '50vw', height: '50vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(168, 85, 247, 0.07) 0%, transparent 70%)',
        bottom: '-15%', right: '-15%',
        animation: 'orbMoveB 25s ease-in-out infinite alternate',
        filter: 'blur(50px)',
      }} />
      {/* Orb 3 — Center cyan accent */}
      <div style={{
        position: 'absolute', width: '30vw', height: '30vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0, 245, 255, 0.04) 0%, transparent 70%)',
        top: '40%', left: '40%',
        transform: 'translate(-50%, -50%)',
        animation: 'orbMoveC 18s ease-in-out infinite alternate',
        filter: 'blur(60px)',
      }} />
      {/* Orb 4 — Red danger zone */}
      <div style={{
        position: 'absolute', width: '25vw', height: '25vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255, 34, 68, 0.05) 0%, transparent 70%)',
        bottom: '20%', left: '10%',
        animation: 'orbMoveD 22s ease-in-out infinite alternate',
        filter: 'blur(50px)',
      }} />
      <style>{`
        @keyframes orbMoveA {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(5vw, 8vh) scale(1.2); }
        }
        @keyframes orbMoveB {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(-8vw, -5vh) scale(1.15); }
        }
        @keyframes orbMoveC {
          from { transform: translate(-50%, -50%) scale(1); }
          to { transform: translate(-40%, -60%) scale(1.3); }
        }
        @keyframes orbMoveD {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(6vw, -6vh) scale(1.1); }
        }
      `}</style>
    </div>
  );
}

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
      <div style={{
        width: 60, height: 60,
        border: '2px solid rgba(0,245,255,0.1)',
        borderTop: '2px solid #00f5ff',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.8rem', letterSpacing: 2 }}>
        AUTHENTICATING...
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function OfficialLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const pageInfo = pageTitles[location.pathname] || { title: 'Dashboard', subtitle: '', icon: '◈' };

  return (
    <div className="app-layout">
      <GlobalParticles />
      <BackgroundOrbs />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        {/* ── TOP HEADER BAR ── */}
        <div className="page-header">
          <button
            className="hamburger"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <span /><span /><span />
          </button>

          {/* Page Title */}
          <div style={{ flex: 1, marginLeft: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 28, height: 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.9rem',
              color: 'var(--cyan)',
              fontFamily: 'var(--font-mono)',
              textShadow: '0 0 10px rgba(0,245,255,0.8)',
            }}>
              {pageInfo.icon}
            </div>
            <div>
              <div style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--text-bright)',
                letterSpacing: '0.5px',
                lineHeight: 1.1,
              }}>
                {pageInfo.title}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
                {pageInfo.subtitle}
              </div>
            </div>
          </div>

          {/* Right side — Live Clock + Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* System status badge */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 20,
              background: 'rgba(0,255,136,0.06)',
              border: '1px solid rgba(0,255,136,0.15)',
              fontSize: '0.68rem', color: 'var(--green)',
              fontFamily: 'var(--font-mono)',
              letterSpacing: '1px',
              textTransform: 'uppercase',
            }}>
              <div style={{
                width: 5, height: 5, borderRadius: '50%', background: 'var(--green)',
                animation: 'pulseDotGreen 1.5s ease-in-out infinite',
              }} />
              ONLINE
            </div>
            <LiveClock />
          </div>
        </div>

        <div className="page-body">
          <Outlet />
        </div>
      </div>

      <style>{`
        @keyframes pulseDotGreen {
          0%, 100% { box-shadow: 0 0 0 0 rgba(0, 255, 136, 0.6); }
          50% { box-shadow: 0 0 0 6px rgba(0, 255, 136, 0); }
        }
      `}</style>
    </div>
  );
}

function PublicLayout() {
  return (
    <div className="public-theme" style={{ minHeight: '100vh' }}>
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ToastContainer />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route element={<ProtectedRoute allowedRoles={['official']} />}>
          <Route element={<OfficialLayout />}>
            <Route path="/official/dashboard"      element={<Dashboard />} />
            <Route path="/official/analytics"      element={<Analytics />} />
            <Route path="/official/risk-analysis"  element={<RiskAnalysis />} />
            <Route path="/official/alerts"         element={<Alerts />} />
            <Route path="/official/firs"           element={<FIRDashboard />} />
            <Route path="/official/patrol-router"  element={<PatrolRouter />} />
            <Route path="/official/ai-insights"    element={<AIInsights />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['public']} />}>
          <Route element={<PublicLayout />}>
            <Route path="/public/portal" element={<PublicPortal />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ToastProvider>
  );
}
