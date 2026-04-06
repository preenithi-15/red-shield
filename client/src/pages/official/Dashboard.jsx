import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import LiveMap from './LiveMap.jsx';
import FIREntry from './FIREntry.jsx';

export default function Dashboard() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFirDrawerOpen, setIsFirDrawerOpen] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      const res = await apiFetch('/api/official/dashboard');
      const d = await res.json();
      setData(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleBulkUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('csv_file', file);
    try {
      const res = await apiFetch('/api/official/fir/ai-batch', { method: 'POST', body: formData });
      const d = await res.json();
      if (res.ok) {
        toast.success(`AI extracted and filed ${d.count} FIR records!`);
        document.dispatchEvent(new Event('force_map_refresh'));
        fetchDashboard();
      } else {
        toast.error('AI Scan Error: ' + d.error);
      }
    } catch {
      toast.error('Network error during AI ingestion');
    } finally {
      e.target.value = '';
      setLoading(false);
    }
  }

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  if (loading) return <div className="skeleton" style={{ height: 'calc(100vh - 100px)' }} />;
  if (!data) return <div style={{ color: 'var(--red)' }}>Failed to load dashboard data</div>;

  const severityColor = {
    HIGH: { text: 'var(--red)', bg: 'rgba(255,34,68,0.1)', border: 'rgba(255,34,68,0.3)' },
    MEDIUM: { text: 'var(--orange)', bg: 'rgba(255,140,0,0.1)', border: 'rgba(255,140,0,0.3)' },
    LOW: { text: 'var(--green)', bg: 'rgba(0,255,136,0.08)', border: 'rgba(0,255,136,0.25)' },
  };

  return (
    <div style={{ position: 'relative', width: 'calc(100% + 56px)', height: 'calc(100vh - 61px)', margin: '-24px -28px', overflow: 'hidden' }}>

      {/* Background Map */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
        <LiveMap fullscreen={true} />
      </div>

      {/* ── RIGHT SIDEBAR PANEL ── */}
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width: '370px',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(2, 5, 12, 0.97)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(0,245,255,0.1)',
        boxShadow: '-4px 0 40px rgba(0,0,0,0.8)',
      }}>

        {/* ── STAT ROW ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 0,
          borderBottom: '1px solid rgba(0,245,255,0.08)',
          flexShrink: 0,
        }}>
          {[
            { label: 'ACTIVE FIRS', value: data.fir_count, color: 'var(--cyan)' },
            { label: 'RISK ZONES',  value: data.risk_zones,  color: 'var(--red)' },
            { label: 'ALERTS',      value: data.alert_count, color: 'var(--orange)' },
          ].map((s, i) => (
            <div key={s.label} style={{
              padding: '14px 12px',
              textAlign: 'center',
              borderRight: i < 2 ? '1px solid rgba(0,245,255,0.08)' : 'none',
              background: 'rgba(0,0,0,0.3)',
            }}>
              <div style={{
                fontSize: '0.6rem', color: 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: '1.5px',
                fontFamily: 'var(--font-mono)', marginBottom: 4,
              }}>
                {s.label}
              </div>
              <div style={{
                fontSize: '1.6rem', fontWeight: 700, color: s.color,
                fontFamily: 'var(--font-mono)',
                textShadow: `0 0 15px ${s.color}`,
                lineHeight: 1,
              }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── HEADER: Priority Alerts + Action Buttons ── */}
        <div style={{
          padding: '12px 14px',
          borderBottom: '1px solid rgba(0,245,255,0.08)',
          background: 'rgba(0,0,0,0.4)',
          flexShrink: 0,
        }}>
          {/* Row 1 — Title */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
          }}>
            <div style={{ width: 3, height: 16, background: 'var(--red)', borderRadius: 2, boxShadow: '0 0 8px rgba(255,34,68,0.6)' }} />
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700,
              color: 'var(--text-bright)', textTransform: 'uppercase', letterSpacing: '1.5px',
            }}>
              ⚡ Priority Alerts
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', animation: 'pulseDot 1.5s ease-in-out infinite' }} />
              <span style={{ fontSize: '0.62rem', color: 'var(--red)', fontFamily: 'var(--font-mono)', letterSpacing: 1 }}>LIVE</span>
            </div>
          </div>

          {/* Row 2 — Buttons */}
          <div style={{ display: 'flex', gap: 8 }}>
            {/* Upload Report */}
            <div style={{ flex: 1 }}>
              <input
                type="file"
                id="dash-upload-report"
                accept=".csv,.txt,.xlsx,.xls"
                onChange={handleBulkUpload}
                style={{ display: 'none' }}
              />
              <label
                htmlFor="dash-upload-report"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  width: '100%', padding: '8px 10px',
                  borderRadius: 8,
                  background: 'rgba(0,245,255,0.06)',
                  border: '1px solid rgba(0,245,255,0.2)',
                  color: 'var(--cyan)',
                  fontSize: '0.78rem', fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'uppercase', letterSpacing: '0.8px',
                  fontFamily: 'var(--font-mono)',
                  transition: 'all 0.2s ease',
                  boxSizing: 'border-box',
                }}
                onMouseOver={e => { e.currentTarget.style.background = 'rgba(0,245,255,0.12)'; e.currentTarget.style.boxShadow = '0 0 12px rgba(0,245,255,0.2)'; }}
                onMouseOut={e => { e.currentTarget.style.background = 'rgba(0,245,255,0.06)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                ↑ Upload Report
              </label>
            </div>

            {/* Log New FIR */}
            <button
              onClick={() => setIsFirDrawerOpen(true)}
              style={{
                flex: 1, padding: '8px 10px',
                borderRadius: 8,
                background: 'rgba(0,255,136,0.08)',
                border: '1px solid rgba(0,255,136,0.3)',
                color: 'var(--green)',
                fontSize: '0.78rem', fontWeight: 600,
                cursor: 'pointer',
                textTransform: 'uppercase', letterSpacing: '0.8px',
                fontFamily: 'var(--font-mono)',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={e => { e.currentTarget.style.background = 'rgba(0,255,136,0.15)'; e.currentTarget.style.boxShadow = '0 0 12px rgba(0,255,136,0.2)'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'rgba(0,255,136,0.08)'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              + Log New FIR
            </button>
          </div>
        </div>

        {/* ── ALERT LIST ── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {data.recent_alerts?.map((alert, i) => {
            const sc = severityColor[alert.severity] || severityColor.LOW;
            return (
              <div
                key={alert.id || i}
                onClick={() => navigate(`/official/risk-analysis?zone=${alert.zone_id || ''}`)}
                style={{
                  padding: '12px 14px',
                  borderBottom: '1px solid rgba(0,245,255,0.04)',
                  borderLeft: `3px solid ${sc.text}`,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  overflow: 'hidden',
                  animation: `slideInRight 0.4s ease ${i * 0.04}s both`,
                }}
                onMouseOver={e => { e.currentTarget.style.background = 'rgba(0,245,255,0.03)'; }}
                onMouseOut={e => { e.currentTarget.style.background = 'transparent'; }}
              >
                {/* Severity + time row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <span style={{
                    fontSize: '0.62rem', fontWeight: 700,
                    padding: '2px 8px', borderRadius: 20,
                    background: sc.bg, border: `1px solid ${sc.border}`,
                    color: sc.text,
                    fontFamily: 'var(--font-mono)', letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                  }}>
                    {alert.severity}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginLeft: 'auto' }}>
                    {timeAgo(alert.created_at)}
                  </span>
                </div>

                {/* Title */}
                <div style={{
                  fontSize: '0.88rem', fontWeight: 600,
                  color: 'var(--text-bright)', marginBottom: 3,
                  lineHeight: 1.3,
                }}>
                  {alert.title}
                </div>

                {/* Description */}
                <div style={{
                  fontSize: '0.78rem', color: 'var(--text-secondary)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  lineHeight: 1.5,
                }}>
                  {alert.description}
                </div>
              </div>
            );
          })}

          {/* Empty state */}
          {(!data.recent_alerts || data.recent_alerts.length === 0) && (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: 200, gap: 12,
              color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
            }}>
              <span style={{ fontSize: '2rem', opacity: 0.3 }}>✓</span>
              NO ACTIVE ALERTS
            </div>
          )}
        </div>
      </div>

      {/* ── FIR DRAWER ── */}
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: '450px',
        background: 'rgba(2, 5, 12, 0.98)',
        backdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(0,245,255,0.1)',
        zIndex: 200,
        overflowY: 'auto', padding: '24px',
        boxShadow: '-8px 0 40px rgba(0,0,0,0.8)',
        transform: isFirDrawerOpen ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--cyan)', letterSpacing: '3px', marginBottom: 2 }}>FIR SYSTEM</div>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--text-bright)', margin: 0, fontFamily: 'var(--font-heading)' }}>Log Incident</h2>
          </div>
          <button
            onClick={() => setIsFirDrawerOpen(false)}
            style={{
              background: 'rgba(255,34,68,0.08)', border: '1px solid rgba(255,34,68,0.2)',
              borderRadius: 8, width: 32, height: 32,
              color: 'var(--red)', fontSize: '1.2rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={e => e.currentTarget.style.background = 'rgba(255,34,68,0.2)'}
            onMouseOut={e => e.currentTarget.style.background = 'rgba(255,34,68,0.08)'}
          >×</button>
        </div>
        <FIREntry isSidebar={true} />
      </div>

      <style>{`
        @keyframes pulseDot {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255,34,68,0.6); }
          50% { box-shadow: 0 0 0 6px rgba(255,34,68,0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
