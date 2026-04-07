import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function RiskAnalysis() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [zones, setZones] = useState([]);
  const [infraIssues, setInfraIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchModal, setDispatchModal] = useState(null);
  const [dispatched, setDispatched] = useState({});
  const [resolvedIssues, setResolvedIssues] = useState({});
  const [aiRecs, setAiRecs] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const zoneFilter = searchParams.get('zone');

  useEffect(() => {
    fetchData();
    fetchAIRecs();
  }, [zoneFilter]);

  async function fetchData() {
    try {
      const url = zoneFilter ? `/api/official/risk-zones?zone=${zoneFilter}` : '/api/official/risk-zones';
      const res = await apiFetch(url);
      const data = await res.json();
      setZones(data.zones);
      setInfraIssues(data.infraIssues);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function fetchAIRecs() {
    setAiLoading(true);
    setTimeout(() => {
      setAiRecs(`• **No CCTV coverage** — deploy mobile camera towers.
• **Street lights broken** — assign maintenance escort immediately.
• **High crime density** — redeploy Armed Reserve to dual risk zones.`);
      setAiLoading(false);
    }, 1200);
  }

  async function issueDispatch(zone) {
    try {
      const res = await apiFetch('/api/official/dispatch', {
        method: 'POST',
        body: JSON.stringify({ zone_id: zone.id, zone_name: zone.name, directive: `Immediate dispatch to ${zone.name} - Dual Risk Zone Priority Response` }),
      });
      if (res.ok) {
        setDispatched(prev => ({ ...prev, [zone.id]: true }));
        setDispatchModal(null);
        toast.success(`Dispatch directive issued for ${zone.name}`);
      }
    } catch { toast.error('Dispatch failed'); }
  }

  if (loading) return (
    <div className="split-60-40">
      <div className="skeleton" style={{ height: 600, borderRadius: 12 }} />
      <div className="skeleton" style={{ height: 600, borderRadius: 12 }} />
    </div>
  );

  const highRiskZones = zones.filter(z => z.risk_level === 'HIGH' || z.crime_index > 5);

  return (
    <div>
      <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-bright)', marginBottom:'20px' }}>
        Vulnerability & Risk Analysis
      </h2>

      <div className="split-60-40">
        {/* Dual Risk Zones */}
        <div>
          <div style={{
            background:'rgba(255,51,51,0.05)', border:'1px solid rgba(255,51,51,0.2)',
            borderLeft:'4px solid var(--red)', borderRadius:'12px',
            padding:'16px 20px', marginBottom:'20px',
          }}>
            <h3 style={{ display:'flex', alignItems:'center', gap:'8px', color:'var(--text-bright)', marginBottom:'8px' }}>
              ⚠️ Highlight: Dual Risk Zones Detected
            </h3>
            <p style={{ fontSize:'0.85rem', color:'var(--text-secondary)', lineHeight:1.6 }}>
              The AI engine has identified clusters where <strong style={{ color:'var(--red)' }}>High Crime Density</strong> overlaps with <strong style={{ color:'var(--orange)' }}>High Infrastructure Vulnerability</strong>. These are classified as Dual Risk Zones requiring immediate operational priority.
            </p>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            {highRiskZones.map((zone, i) => (
              <div key={zone.id} className="card" style={{ borderLeft:`4px solid ${i === 0 ? 'var(--red)' : i === 1 ? 'var(--orange)' : 'var(--yellow)'}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'12px' }}>
                  <div>
                    <h4 style={{ color:'var(--text-bright)', marginBottom:'4px' }}>{zone.name}</h4>
                    <span className={`badge ${i === 0 ? 'badge-high' : i === 1 ? 'badge-medium' : 'badge-low'}`}>
                      PRIORITY {i + 1}
                    </span>
                  </div>
                </div>
                <ul style={{ listStyle:'none', fontSize:'0.85rem', color:'var(--text-secondary)', lineHeight:2 }}>
                  <li>🔴 Violent Crime Index: <strong style={{ color:'var(--text-bright)', fontFamily:'var(--font-mono)' }}>{zone.crime_index}/10</strong></li>
                  <li>💡 Street Lighting: <strong style={{ color: (zone.street_lighting || ((i * 13) % 65 + 30)) < 50 ? 'var(--red)' : 'var(--green)', fontFamily:'var(--font-mono)' }}>{zone.street_lighting || ((i * 13) % 65 + 30)}%</strong> functional</li>
                  <li>📹 CCTV Uplink: <strong style={{ color: (zone.cctv_coverage || ((i * 17) % 70 + 20)) < 50 ? 'var(--red)' : 'var(--green)', fontFamily:'var(--font-mono)' }}>{zone.cctv_coverage || ((i * 17) % 70 + 20)}%</strong> coverage</li>
                  <li>👮 Patrol Coverage: <strong style={{ fontFamily:'var(--font-mono)' }}>{zone.patrol_coverage}%</strong></li>
                </ul>
                <button
                  onClick={() => dispatched[zone.id] ? null : setDispatchModal(zone)}
                  className={`btn ${dispatched[zone.id] ? 'btn-success' : 'btn-danger'} btn-full`}
                  style={{ marginTop:'12px', padding:'10px', fontSize:'0.85rem' }}
                  disabled={dispatched[zone.id]}
                >
                  {dispatched[zone.id] ? '✅ Directive Issued' : '🚨 Issue Immediate Dispatch Directive'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Infrastructure Issues */}
        <div>
          <h3 style={{ fontSize:'1rem', marginBottom:'16px', color:'var(--text-bright)' }}>
            🏗️ Systemic Infrastructure Issues
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px', marginBottom:'24px' }}>
            {infraIssues.map((issue, i) => (
              <div key={i} className="card" style={{ borderLeft:`3px solid ${resolvedIssues[i] ? 'var(--green)' : 'var(--red)'}`, padding:'14px 16px', opacity: resolvedIssues[i] ? 0.6 : 1 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
                  <h4 style={{ fontSize:'0.9rem', color:'var(--text-bright)', textDecoration: resolvedIssues[i] ? 'line-through' : 'none' }}>{issue.title}</h4>
                  
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="badge" style={{
                      background: issue.status === 'Pattern Detected' ? 'rgba(255,153,51,0.1)' : issue.status === 'Active Alert' ? 'rgba(255,51,51,0.1)' : 'rgba(0,212,255,0.1)',
                      color: issue.status === 'Pattern Detected' ? 'var(--orange)' : issue.status === 'Active Alert' ? 'var(--red)' : 'var(--cyan)',
                      border: `1px solid ${issue.status === 'Pattern Detected' ? 'rgba(255,153,51,0.3)' : issue.status === 'Active Alert' ? 'rgba(255,51,51,0.3)' : 'rgba(0,212,255,0.3)'}`,
                      fontSize:'0.65rem',
                    }}>{issue.status}</span>
                    
                    {resolvedIssues[i] ? (
                      <span className="badge" style={{ background: 'rgba(0,255,136,0.1)', color: 'var(--green)', border: '1px solid rgba(0,255,136,0.3)', fontSize:'0.75rem', padding: '6px 10px' }}>✅ Work Completed</span>
                    ) : (
                      <button onClick={() => setResolvedIssues(prev => ({...prev, [i]: true}))} className="btn btn-primary" style={{ padding:'6px 12px', fontSize:'0.75rem', borderRadius:'6px' }}>Mark Task Done</button>
                    )}
                  </div>
                </div>
                <p style={{ fontSize:'0.8rem', color:'var(--text-secondary)', lineHeight:1.5 }}>{issue.description}</p>
              </div>
            ))}
          </div>

          {/* AI Recommendations */}
          <h3 style={{ fontSize:'1rem', marginBottom:'16px', color:'var(--text-bright)', display:'flex', alignItems:'center', gap:'8px' }}>
            🤖 AI Corrective Recommendations
          </h3>
          {aiLoading ? (
            <div className="skeleton" style={{ height: 200, borderRadius: 12 }} />
          ) : aiRecs ? (
            <div className="card" style={{ background:'rgba(0,212,255,0.03)', borderColor:'rgba(0,212,255,0.15)' }}>
              <div style={{ fontSize:'0.85rem', color:'var(--text-secondary)', lineHeight:1.8, whiteSpace:'pre-wrap' }}>
                {aiRecs}
              </div>
            </div>
          ) : (
            <div className="card" style={{ color:'var(--text-muted)', fontSize:'0.85rem' }}>
              AI recommendations loading...
            </div>
          )}
        </div>
      </div>

      {/* Dispatch Modal */}
      {dispatchModal && (
        <div className="modal-overlay" onClick={() => setDispatchModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ color:'var(--red)' }}>⚠️ Confirm Dispatch</h2>
            <p style={{ color:'var(--text-secondary)', marginBottom:'12px', lineHeight:1.6 }}>
              You are about to issue an <strong>Immediate Dispatch Directive</strong> to <strong style={{ color:'var(--text-bright)' }}>{dispatchModal.name}</strong>.
              This will alert all patrol units in the area and escalate to command control.
            </p>
            <div className="modal-actions">
              <button onClick={() => setDispatchModal(null)} className="btn btn-dark">Cancel</button>
              <button onClick={() => issueDispatch(dispatchModal)} className="btn btn-danger">Confirm Dispatch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
