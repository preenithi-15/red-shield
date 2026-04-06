import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

const quickChips = ['Hotspot Analysis', 'Women Safety', 'NDPS Analysis', 'Patrol Routes', 'Predict Next 24h'];

const insightCards = [
  { type: 'CRITICAL ALERT', color: '#ff3333', bg: 'rgba(255,51,51,0.06)', icon: '🚨', text: 'Robbery cluster detected in T.Nagar — 3 incidents in 48h. 73% probability of escalation.' },
  { type: 'RISK WARNING', color: '#ff9933', bg: 'rgba(255,153,51,0.06)', icon: '⚠️', text: 'Night crime spike predicted for Chennai North 22:00-02:00. Recommend 50% patrol increase.' },
  { type: 'WOMEN SAFETY', color: '#9933ff', bg: 'rgba(153,51,255,0.06)', icon: '🛡️', text: 'IPC 354/509 pattern at Adyar Beach. 4 distress calls in 2 hours. SHE Team deployment urged.' },
  { type: 'NARCOTICS', color: '#ff33aa', bg: 'rgba(255,51,170,0.06)', icon: '💊', text: 'NDPS activity flagged at Koyambedu. Night distribution network pattern. STF coordination recommended.' },
  { type: 'SEASONAL', color: '#ffcc00', bg: 'rgba(255,204,0,0.06)', icon: '📅', text: 'Pongal period: 67% historical property crime increase. Festival security protocol recommended.' },
  { type: 'CLEARED', color: '#33cc66', bg: 'rgba(51,204,102,0.06)', icon: '✅', text: 'Mylapore patrol deployment successful. Crime index dropped from 3.8 to 2.1 this week.' },
];

export default function AIInsights() {
  const { apiFetch } = useAuth();
  const [messages, setMessages] = useState([
    { role: 'ai', content: 'SURAKSHA AI Analyst online. I have access to current crime data, active alerts, and zone intelligence. How can I assist your operations today?\n\nTry asking about:\n- Crime hotspot analysis\n- Women safety zones\n- Patrol optimization\n- 24-hour predictions', time: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [reportType, setReportType] = useState('Crime Analysis');
  const [reportStation, setReportStation] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [report, setReport] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(text = input) {
    if (!text.trim()) return;
    const userMsg = { role: 'user', content: text.trim(), time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setChatLoading(true);

    try {
      const res = await apiFetch('/api/official/ai-chat', {
        method: 'POST',
        body: JSON.stringify({ message: text.trim() }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', content: data.response, time: new Date() }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Error connecting to AI service. Please try again.', time: new Date() }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function generateReport() {
    setReportLoading(true);
    try {
      const res = await apiFetch('/api/official/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ reportType, station: reportStation, dateFrom: dateFrom || '2026-03-01', dateTo: dateTo || '2026-04-06' }),
      });
      const data = await res.json();
      setReport(data.report);
    } catch {
      setReport('Failed to generate report. Please try again.');
    } finally {
      setReportLoading(false);
    }
  }

  function fmtTime(d) {
    return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div>
      <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-bright)', marginBottom:'20px' }}>
        🤖 AI Intelligence Center
      </h2>

      <div className="split-60-40">
        {/* Chat */}
        <div className="card" style={{ padding:0, display:'flex', flexDirection:'column', height:'70vh', overflow:'hidden' }}>
          <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:'10px' }}>
            <span style={{ fontSize:'1.1rem' }}>🤖</span>
            <h3 style={{ fontSize:'1rem', flex:1 }}>SURAKSHA Conversational AI</h3>
            <span className="badge badge-online" style={{ fontSize:'0.7rem' }}>● ONLINE</span>
          </div>

          <div className="chat-messages" style={{ flex:1, overflow:'auto' }}>
            {messages.map((msg, i) => (
              <div key={i} className={`chat-bubble ${msg.role === 'ai' ? 'ai' : 'user'}`}>
                <div style={{ whiteSpace:'pre-wrap', lineHeight:1.7 }}>{msg.content}</div>
                <div style={{ fontSize:'0.65rem', color:'var(--text-muted)', marginTop:'6px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                  {fmtTime(msg.time)}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="chat-bubble ai" style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                <div className="spinner" style={{ width:16, height:16, borderWidth:2 }}></div>
                <span style={{ fontSize:'0.85rem', color:'var(--text-muted)' }}>Analyzing...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="quick-chips">
            {quickChips.map(chip => (
              <button key={chip} className="chip" onClick={() => sendMessage(chip)}>{chip}</button>
            ))}
          </div>

          <div className="chat-input-area">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about hotspots, patrols, or risk analysis..."
              disabled={chatLoading}
            />
            <button onClick={() => sendMessage()} disabled={chatLoading || !input.trim()} className="btn btn-primary" style={{ padding:'8px 18px', fontSize:'0.85rem' }}>
              Send Qry
            </button>
          </div>
        </div>

        {/* Right: Reports + Insight Cards */}
        <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
          {/* Report Generator */}
          <div className="card">
            <h3 style={{ fontSize:'1rem', marginBottom:'14px', display:'flex', alignItems:'center', gap:'8px' }}>
              📄 AI Report Analysis
            </h3>
            <div className="form-group">
              <label>Report Type</label>
              <select value={reportType} onChange={e => setReportType(e.target.value)}>
                <option>Crime Analysis</option>
                <option>Patrol Efficiency</option>
                <option>Women Safety</option>
                <option>NDPS Activity</option>
                <option>Monthly Summary</option>
              </select>
            </div>
            <div className="form-group">
              <label>Station</label>
              <select value={reportStation} onChange={e => setReportStation(e.target.value)}>
                <option value="">All Stations</option>
                <option>T.Nagar PS</option>
                <option>Adyar PS</option>
                <option>Koyambedu PS</option>
                <option>Chennai North PS</option>
                <option>Avadi PS</option>
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>From</label>
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
              </div>
              <div className="form-group">
                <label>To</label>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
              </div>
            </div>
            <button onClick={generateReport} disabled={reportLoading} className="btn btn-primary btn-full" style={{ padding:'10px' }}>
              {reportLoading ? <><span className="spinner" style={{ width:14, height:14, borderWidth:2 }}></span> Generating...</> : '🔍 Generate AI Report'}
            </button>

            {report && (
              <div style={{ marginTop:'14px', padding:'14px', borderRadius:'8px', background:'var(--bg-secondary)', border:'1px solid var(--border)', maxHeight:'300px', overflow:'auto' }}>
                <div style={{ fontSize:'0.85rem', color:'var(--text-secondary)', whiteSpace:'pre-wrap', lineHeight:1.7 }}>{report}</div>
                <button onClick={() => window.print()} className="btn btn-outline" style={{ marginTop:'10px', padding:'6px 14px', fontSize:'0.75rem' }}>
                  📥 Download PDF
                </button>
              </div>
            )}
          </div>

          {/* Live AI Insights */}
          <div>
            <h3 style={{ fontSize:'0.9rem', marginBottom:'10px', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'1px' }}>Live AI Insights</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
              {insightCards.map((card, i) => (
                <div key={i} style={{
                  padding:'10px 14px', borderRadius:'8px',
                  background: card.bg, borderLeft:`3px solid ${card.color}`,
                  border: `1px solid ${card.color}20`,
                }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'4px' }}>
                    <span>{card.icon}</span>
                    <span style={{ fontSize:'0.7rem', fontWeight:600, color: card.color, textTransform:'uppercase', letterSpacing:'0.5px' }}>{card.type}</span>
                  </div>
                  <p style={{ fontSize:'0.8rem', color:'var(--text-secondary)', lineHeight:1.5 }}>{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
