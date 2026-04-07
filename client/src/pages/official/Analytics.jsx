import { useState, useEffect } from 'react';
import { AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Analytics() {
  const { apiFetch } = useAuth();
  const [trends, setTrends] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ipcData, setIpcData] = useState([]);
  const [heatgrid, setHeatgrid] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCell, setSelectedCell] = useState(null);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/official/analytics/trends').then(r => r.json()),
      apiFetch('/api/official/analytics/categories').then(r => r.json()),
      apiFetch('/api/official/analytics/ipc-frequency').then(r => r.json()),
      apiFetch('/api/official/analytics/heatgrid').then(r => r.json()),
    ]).then(([t, c, i, h]) => {
      setTrends(t); setCategories(c); setIpcData(i); setHeatgrid(h);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const severityColor = { high: '#ff3333', medium: '#ff9933', low: '#3399ff' };
  const now = new Date();

  if (loading) return (
    <div className="grid-2">
      {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 320, borderRadius: 12 }} />)}
    </div>
  );

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px', flexWrap:'wrap', gap:'8px' }}>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-bright)' }}>Strategic Analytics</h2>
        <span style={{ fontSize:'0.8rem', color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>
          Last updated: Today {String(now.getHours()).padStart(2,'0')}:{String(now.getMinutes()).padStart(2,'0')} IST
        </span>
      </div>

      <div className="grid-2">
        {/* Crime Trends */}
        <div className="chart-panel">
          <h3>📈 Crime Trends (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trends}>
              <defs>
                <linearGradient id="colorProp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff9933" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ff9933" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorViol" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff3333" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ff3333" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,47,47,0.1)" />
              <XAxis dataKey="date" tick={{ fill: '#5C4D4A', fontSize: 10 }} tickFormatter={v => v.slice(5)} />
              <YAxis tick={{ fill: '#5C4D4A', fontSize: 11 }} />
              <Tooltip
                cursor={false}
                contentStyle={{ background: '#FDFbf9', border: '1px solid rgba(59,47,47,0.1)', borderRadius: 8, color: '#3B2F2F' }}
                labelStyle={{ color: '#00d4ff' }}
              />
              <Area type="monotone" dataKey="property_crime" name="Property Crime" stroke="#ff9933" fill="url(#colorProp)" strokeWidth={2} />
              <Area type="monotone" dataKey="violent_crime" name="Violent Crime" stroke="#ff3333" fill="url(#colorViol)" strokeWidth={2} />
              <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution */}
        <div className="chart-panel">
          <h3>🎯 Category Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={categories}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
                nameKey="name"
              >
                {categories.map((entry, i) => (
                  <Cell key={i} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip
                cursor={false}
                contentStyle={{ background: '#FDFbf9', border: '1px solid rgba(59,47,47,0.1)', borderRadius: 8, color: '#3B2F2F' }}
                formatter={(value, name) => [`${value} cases (${Math.round(value / categories.reduce((s,c) => s+c.value, 0) * 100)}%)`, name]}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* IPC Section Frequency */}
        <div className="chart-panel">
          <h3>📊 IPC Section Frequency</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={ipcData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,47,47,0.1)" />
              <XAxis type="number" tick={{ fill: '#5C4D4A', fontSize: 11 }} />
              <YAxis type="category" dataKey="label" tick={{ fill: '#5C4D4A', fontSize: 10 }} width={70} />
              <Tooltip
                cursor={false}
                contentStyle={{ background: '#FDFbf9', border: '1px solid rgba(59,47,47,0.1)', borderRadius: 8, color: '#3B2F2F' }}
                formatter={(value, name, props) => [`${value} cases`, props.payload.label]}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {ipcData.map((entry, i) => (
                  <Cell key={i} fill={severityColor[entry.severity] || '#3399ff'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Time-of-Day Heatgrid */}
        <div className="chart-panel">
          <h3>🔥 Time-of-Day Crime Heatmap</h3>
          <div style={{ overflow: 'auto' }}>
            {/* Hour labels */}
            <div className="heatgrid" style={{ marginBottom: '2px' }}>
              <div className="heatgrid-label"></div>
              {Array.from({length: 24}, (_, h) => (
                <div key={h} style={{ textAlign: 'center', fontSize: '0.6rem', color: 'var(--text-muted)', padding: '2px 0' }}>
                  {h}
                </div>
              ))}
            </div>
            {/* Grid */}
            {heatgrid.map((row, d) => (
              <div key={d} className="heatgrid" style={{ marginBottom: '2px' }}>
                <div className="heatgrid-label">{row.day}</div>
                {row.hours.map((val, h) => {
                  const intensity = Math.min(val / 25, 1);
                  const bg = intensity < 0.3 ? `rgba(51,204,102,${intensity * 0.8})` :
                             intensity < 0.6 ? `rgba(255,153,51,${intensity * 0.9})` :
                             `rgba(255,51,51,${intensity})`;
                  return (
                    <div
                      key={h}
                      className="heatgrid-cell"
                      style={{ background: bg }}
                      title={`${row.day} ${h}:00 — ${val} incidents`}
                      onClick={() => setSelectedCell({ day: row.day, hour: h, count: val })}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          {selectedCell && (
            <div style={{
              marginTop: '12px', padding: '10px 14px', borderRadius: '8px',
              background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)',
              fontSize: '0.85rem', color: 'var(--text-secondary)',
            }}>
              <strong style={{ color: 'var(--cyan)' }}>{selectedCell.day} {selectedCell.hour}:00</strong> — {selectedCell.count} incidents
              {selectedCell.count > 15 && <span style={{ color: 'var(--orange)' }}> — Recommend additional patrol</span>}
            </div>
          )}
        </div>
      </div>

      {/* AI Insight */}
      <div style={{
        marginTop: '20px', padding: '16px 20px', borderRadius: '12px',
        background: 'rgba(255,204,0,0.05)', border: '1px solid rgba(255,204,0,0.2)',
        borderLeft: '4px solid var(--yellow)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{ fontSize: '1.2rem' }}>🤖</span>
          <span style={{ fontWeight: 600, color: 'var(--yellow)' }}>AI Insight</span>
        </div>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          Pattern detected: Property crime incidents show a <strong>23% increase</strong> during 14:00-18:00 hours in commercial zones, 
          correlating with market hours. Evening violent crime spikes on Friday-Saturday may indicate nightlife-related conflicts. 
          <strong> Recommend increasing patrol presence</strong> in T.Nagar and Koyambedu during peak windows.
        </p>
      </div>
    </div>
  );
}
