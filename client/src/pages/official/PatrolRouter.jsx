import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

function createUnitIcon(name) {
  return L.divIcon({
    className: '',
    html: `<div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#00d4ff,#006688);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:10px;font-family:'JetBrains Mono',monospace;box-shadow:0 0 10px rgba(0,212,255,0.4);border:2px solid rgba(255,255,255,0.3)">${name.replace('PCR-','')}</div>`,
    iconSize: [30, 30], iconAnchor: [15, 15],
  });
}

const routeColors = ['#00d4ff', '#ff3333', '#33cc66', '#ff9933', '#9933ff', '#ffcc00', '#ff33aa', '#3399ff'];

export default function PatrolRouter() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [gashtType, setGashtType] = useState('Night Patrol');
  const [units, setUnits] = useState(5);
  const [shiftDuration, setShiftDuration] = useState('8');
  const [priorityZone, setPriorityZone] = useState('all');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function generateRoutes() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/official/patrol/optimize', {
        method: 'POST',
        body: JSON.stringify({ units, shiftDuration, priorityZone, gashtType }),
      });
      const data = await res.json();
      setResult(data);
      toast.success('Optimal routes generated');
    } catch {
      toast.error('Route optimization failed');
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!result) return;
    const rows = [['UNIT','ROUTE','ZONE','START TIME','END TIME','ZONE SCORE']];
    result.assignments.forEach(a => {
      rows.push([a.unit, a.route, a.zone, a.startTime, a.endTime, a.zoneScore]);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `patrol_schedule_${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success('Schedule exported');
  }

  return (
    <div>
      <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-bright)', marginBottom:'20px' }}>
        🚔 Patrol Route Optimizer
      </h2>

      <div className="split-60-40">
        {/* Left: Controls + Schedule */}
        <div>
          <div className="card" style={{ marginBottom:'16px' }}>
            <h3 style={{ fontSize:'1rem', marginBottom:'16px', display:'flex', alignItems:'center', gap:'8px' }}>
              ⚙️ Route Optimization Engine
            </h3>
            <div className="form-row">
              <div className="form-group">
                <label>Gasht Type</label>
                <select value={gashtType} onChange={e => setGashtType(e.target.value)}>
                  <option>Night Patrol</option>
                  <option>Day Patrol</option>
                  <option>Women Safety Patrol</option>
                  <option>NDPS Surveillance</option>
                </select>
              </div>
              <div className="form-group">
                <label>Units Available</label>
                <input type="number" min={1} max={10} value={units} onChange={e => setUnits(parseInt(e.target.value) || 1)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Shift Duration</label>
                <select value={shiftDuration} onChange={e => setShiftDuration(e.target.value)}>
                  <option value="4">4 Hours</option>
                  <option value="8">8 Hours</option>
                  <option value="12">12 Hours</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority Zone</label>
                <select value={priorityZone} onChange={e => setPriorityZone(e.target.value)}>
                  <option value="all">All Zones</option>
                  <option value="chennai-north">Chennai North</option>
                  <option value="t-nagar">T.Nagar</option>
                  <option value="koyambedu">Koyambedu</option>
                  <option value="adyar">Adyar</option>
                  <option value="avadi">Avadi</option>
                </select>
              </div>
            </div>
            <button onClick={generateRoutes} disabled={loading} className="btn btn-primary btn-full" style={{ padding:'12px', fontSize:'0.95rem' }}>
              {loading ? <><span className="spinner" style={{ width:16, height:16, borderWidth:2 }}></span> Optimizing...</> : '🎯 GENERATE OPTIMAL ROUTES'}
            </button>
          </div>

          {/* Results */}
          {result && (
            <>
              {/* Metrics */}
              <div className="stat-cards" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:'16px' }}>
                <div className="stat-card">
                  <div className="stat-label">Optimization</div>
                  <div className="stat-value" style={{ fontSize:'1.6rem', color:'var(--green)' }}>{result.metrics.optimizationScore}%</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Zones Served</div>
                  <div className="stat-value" style={{ fontSize:'1.6rem' }}>{result.metrics.zonesServed}/{result.metrics.totalZones}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Algorithm</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--cyan)', fontFamily:'var(--font-mono)', marginTop:'6px' }}>{result.metrics.algorithm}</div>
                </div>
              </div>

              {/* Schedule Table */}
              <div className="card">
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' }}>
                  <h3 style={{ fontSize:'1rem' }}>📋 Gasht Schedule</h3>
                  <div style={{ display:'flex', gap:'8px' }}>
                    <button onClick={exportCSV} className="btn btn-outline" style={{ padding:'6px 14px', fontSize:'0.75rem' }}>📥 Export CSV</button>
                  </div>
                </div>
                <div style={{ overflow:'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Route</th>
                        <th>Start</th>
                        <th>End</th>
                        <th>Zone</th>
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.assignments.map((a, i) => (
                        <tr key={i}>
                          <td style={{ color:'var(--cyan)', fontFamily:'var(--font-mono)', fontWeight:600 }}>{a.unit}</td>
                          <td style={{ fontFamily:'var(--font-mono)' }}>{a.route}</td>
                          <td style={{ fontFamily:'var(--font-mono)' }}>{a.startTime}</td>
                          <td style={{ fontFamily:'var(--font-mono)' }}>{a.endTime}</td>
                          <td>{a.zone}</td>
                          <td style={{ fontFamily:'var(--font-mono)', color: a.zoneScore > 5 ? 'var(--red)' : 'var(--green)' }}>{a.zoneScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Map */}
        <div>
          <div className="card" style={{ padding:'0', overflow:'hidden', height: result ? 'auto' : '500px' }}>
            <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <h3 style={{ fontSize:'0.9rem' }}>🗺️ Route Map</h3>
              {result && <span style={{ fontSize:'0.7rem', color:'var(--cyan)', fontFamily:'var(--font-mono)' }}>{result.assignments.length} routes active</span>}
            </div>
            <div style={{ height: result ? '500px' : '460px' }}>
              <MapContainer center={[13.0827, 80.2707]} zoom={11} style={{ height:'100%' }}>
                <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
                {result?.assignments.map((a, i) => (
                  <Marker key={i} position={[a.latitude, a.longitude]} icon={createUnitIcon(a.unit)}>
                    <Popup>
                      <div style={{ fontFamily:'var(--font-body)', color:'#e8edf5' }}>
                        <strong style={{ color:'#00d4ff' }}>{a.unit}</strong> — {a.unitName}<br/>
                        Zone: {a.zone}<br/>
                        Time: {a.startTime} - {a.endTime}
                      </div>
                    </Popup>
                  </Marker>
                ))}
                {result?.assignments.map((a, i) => a.waypoints && (
                  <Polyline key={`route-${i}`} positions={a.waypoints.map(w => [w.lat, w.lng])}
                    pathOptions={{ color: routeColors[i % routeColors.length], weight: 2, dashArray: '8 4', opacity: 0.7 }}
                  />
                ))}
                {result?.scoredZones?.map(z => (
                  <Circle key={z.id} center={[z.latitude, z.longitude]} radius={z.radius || 2000}
                    pathOptions={{ color: z.risk_level === 'HIGH' ? '#ff3333' : z.risk_level === 'MEDIUM' ? '#ff9933' : '#33cc66', fillOpacity: 0.08, weight: 1 }}
                  />
                ))}
              </MapContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
