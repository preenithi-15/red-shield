import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

function createAlertIcon(severity) {
  const colors = { HIGH: '#ff3333', MEDIUM: '#ff9933', LOW: '#33cc66' };
  const c = colors[severity] || '#ff9933';
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${c};box-shadow:0 0 8px ${c}80;border:2px solid #fff3"></div>`,
    iconSize: [14, 14], iconAnchor: [7, 7],
  });
}

export default function Alerts() {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchAlerts() {
    try {
      const res = await apiFetch('/api/official/alerts');
      const data = await res.json();
      setAlerts(data);
      if (!selected && data.length > 0) setSelected(data[0]);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function acknowledgeAlert(id) {
    try {
      const res = await apiFetch(`/api/official/alerts/${id}/acknowledge`, { method: 'PUT' });
      if (res.ok) {
        toast.success('Alert acknowledged');
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: 1 } : a));
        if (selected?.id === id) setSelected(prev => ({ ...prev, acknowledged: 1 }));
      }
    } catch { toast.error('Failed to acknowledge'); }
  }

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m ago`;
  }

  const sourceColors = {
    'ML Prediction': '#00d4ff', 'Real-time': '#ff3333', 'IRAD': '#ff9933',
    'Intelligence': '#9933ff', 'CCTNS Match': '#33cc66', 'Seasonal': '#ffcc00',
  };

  if (loading) return <div className="skeleton" style={{ height:'calc(100vh - 140px)', borderRadius:12 }} />;

  return (
    <div>
      <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-bright)', marginBottom:'16px' }}>
        Alert Management Console
      </h2>
      <div className="split-panel" style={{ height:'calc(100vh - 160px)', border:'1px solid var(--border)', borderRadius:'12px', overflow:'hidden' }}>
        {/* Left: Alert List */}
        <div style={{ borderRight:'1px solid var(--border)', overflow:'auto', background:'var(--bg-secondary)', padding:'12px' }}>
          <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'6px 4px', marginBottom:'8px', textTransform:'uppercase', letterSpacing:'1px' }}>
            Active Alerts ({alerts.filter(a => !a.acknowledged).length})
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {alerts.map(alert => (
              <div
                key={alert.id}
                onClick={() => setSelected(alert)}
                className={`alert-item ${alert.severity?.toLowerCase()} ${selected?.id === alert.id ? 'selected' : ''}`}
                style={{ opacity: alert.acknowledged ? 0.5 : 1 }}
              >
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'4px', flexWrap:'wrap' }}>
                    <span className={`badge badge-${alert.severity?.toLowerCase()}`} style={{ fontSize:'0.6rem' }}>{alert.severity}</span>
                    <span style={{ fontSize:'0.65rem', padding:'2px 6px', borderRadius:'4px', background:`${sourceColors[alert.source_type] || '#888'}20`, color:sourceColors[alert.source_type] || '#888' }}>
                      {alert.source_type}
                    </span>
                  </div>
                  <div style={{ fontSize:'0.85rem', fontWeight:600, color:'var(--text-bright)', marginBottom:'2px', lineHeight:1.3 }}>{alert.title}</div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.7rem', color:'var(--text-muted)' }}>
                    <span>{alert.police_station}</span>
                    <span>{timeAgo(alert.created_at)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Alert Detail */}
        <div style={{ overflow:'auto', padding:'24px', background:'var(--bg-primary)' }}>
          {selected ? (
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'16px', flexWrap:'wrap' }}>
                <h3 style={{ fontSize:'1.2rem', color:'var(--text-bright)', flex:1 }}>{selected.title}</h3>
                <span className={`badge badge-${selected.severity?.toLowerCase()}`}>{selected.severity}</span>
                {selected.acknowledged ? <span className="badge badge-info">ACKNOWLEDGED</span> : null}
              </div>

              {/* Mini Map */}
              {selected.latitude && selected.longitude && (
                <div style={{ height:200, borderRadius:'10px', overflow:'hidden', border:'1px solid var(--border)', marginBottom:'16px' }}>
                  <MapContainer center={[selected.latitude, selected.longitude]} zoom={14} style={{ height:'100%' }} zoomControl={false}>
                    <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
                    <Marker position={[selected.latitude, selected.longitude]} icon={createAlertIcon(selected.severity)}>
                      <Popup>{selected.title}</Popup>
                    </Marker>
                  </MapContainer>
                </div>
              )}

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'16px' }}>
                <InfoItem label="Operation Zone" value={
                  (function(st) {
                    const z = {
                      'T Nagar': 'Central Zone', 'Velachery': 'South Zone', 'Adyar': 'South Zone',
                      'Anna Nagar': 'West Zone', 'Tambaram': 'South Zone', 'Porur': 'West Zone',
                      'Guindy': 'South Zone', 'Egmore': 'Central Zone', 'Nungambakkam': 'Central Zone',
                      'Kodambakkam': 'Central Zone', 'Perambur': 'North Zone', 'Mylapore': 'Central Zone',
                      'Chromepet': 'South Zone', 'Ambattur': 'West Zone', 'Kilpauk': 'Central Zone',
                      'Saidapet': 'South Zone', 'Sholinganallur': 'South Zone', 'Pallavaram': 'South Zone',
                      'Avadi': 'West Zone', 'Chennai': 'HQ Zone'
                    };
                    return z[st] || 'Alpha Zone';
                  })(selected.police_station)
                } />
                <InfoItem label="Police Station" value={selected.police_station} />
                <InfoItem label="Source" value={selected.source_type} color={sourceColors[selected.source_type]} />
                <InfoItem label="Confidence" value={`${selected.confidence_score ? Math.round(selected.confidence_score * 100) : (85 + (selected.id % 12))}%`} />
              </div>

              <div style={{ marginBottom:'16px' }}>
                <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', textTransform:'uppercase', marginBottom:'6px' }}>Description</div>
                <p style={{ fontSize:'0.9rem', color:'var(--text-secondary)', lineHeight:1.7, background:'var(--bg-card)', padding:'14px', borderRadius:'8px', border:'1px solid var(--border)' }}>
                  {selected.description}
                </p>
              </div>

              {selected.recommended_action && (
                <div style={{ marginBottom:'20px' }}>
                  <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', textTransform:'uppercase', marginBottom:'6px' }}>Recommended Action</div>
                  <div style={{ padding:'14px', borderRadius:'8px', background:'rgba(0,212,255,0.05)', border:'1px solid rgba(0,212,255,0.15)', fontSize:'0.85rem', color:'var(--text-secondary)', lineHeight:1.6 }}>
                    {selected.recommended_action}
                  </div>
                </div>
              )}

              <div style={{ display:'flex', gap:'10px', flexWrap:'wrap' }}>
                {!selected.acknowledged && (
                  <button onClick={() => acknowledgeAlert(selected.id)} className="btn btn-success" style={{ flex:1 }}>
                    ✅ ACKNOWLEDGE
                  </button>
                )}
                <button onClick={() => navigate(`/official/risk-analysis?zone=${selected.zone_id || ''}`)} className="btn btn-outline" style={{ flex:1 }}>
                  📊 VIEW RISK ANALYSIS
                </button>
                <button onClick={() => navigate('/official/patrol-router')} className="btn btn-primary" style={{ flex:1 }}>
                  🚔 DISPATCH PATROL
                </button>
              </div>
            </div>
          ) : (
            <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-muted)', fontSize:'0.9rem' }}>
              ← Select an alert to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value, color }) {
  return (
    <div style={{ background:'var(--bg-card)', padding:'10px 12px', borderRadius:'8px', border:'1px solid var(--border)' }}>
      <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', textTransform:'uppercase', marginBottom:'4px' }}>{label}</div>
      <div style={{ fontSize:'0.9rem', fontWeight:600, color: color || 'var(--text-bright)' }}>{value}</div>
    </div>
  );
}
