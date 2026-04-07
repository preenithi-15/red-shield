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

// Animated background orbs disabled for Heritage Theme
function BackgroundOrbs() {
  return null;
}

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
      <div style={{
        width: 60, height: 60,
        border: '2px solid rgba(59, 47, 47, 0.1)',
        borderTop: '2px solid var(--cyan)',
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
              fontSize: '1.2rem',
              color: 'var(--cyan)',
              fontFamily: 'var(--font-mono)'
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
              <div style={{ fontSize: '0.68rem', color: '#cbd5e1', fontWeight: 600, letterSpacing: '0.5px' }}>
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
