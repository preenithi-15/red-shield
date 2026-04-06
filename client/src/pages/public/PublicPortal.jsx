import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const stations = ['T.Nagar PS', 'Adyar PS', 'Koyambedu PS', 'Chennai North PS', 'Avadi PS', 'Mylapore PS', 'Anna Nagar PS', 'Madurai South PS', 'Coimbatore Central PS'];
const quickActions = ['Report Incident', 'Safety Tips', 'Nearest Police Station', 'Emergency Contacts', 'Track My Complaint'];

export default function PublicPortal() {
  const { user, logout, apiFetch } = useAuth();
  const toast = useToast();

  // Chat state
  const [messages, setMessages] = useState([
    { role: 'ai', content: "Hello! 👋 I'm SURAKSHA's public safety assistant. I can help you:\n\n• **Report incidents** — Describe what happened and I'll guide you\n• **Safety tips** — Get location-specific safety advice\n• **Find nearest police station** — Based on your area\n• **Emergency contacts** — Quick access to helplines\n• **Track complaints** — Check status of your reports\n\nHow can I help you today?", time: new Date() }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Feedback state
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [fbStation, setFbStation] = useState('');
  const [fbOfficer, setFbOfficer] = useState('');
  const [fbComment, setFbComment] = useState('');
  const [fbAnonymous, setFbAnonymous] = useState(true);
  const [fbLoading, setFbLoading] = useState(false);

  // Incident Reporting state
  const [incCategory, setIncCategory] = useState('');
  const [incTitle, setIncTitle] = useState('');
  const [incDescription, setIncDescription] = useState('');
  const [incLat, setIncLat] = useState('');
  const [incLng, setIncLng] = useState('');
  const [incFile, setIncFile] = useState(null);
  const [incAnonymous, setIncAnonymous] = useState(true);
  const [incLoading, setIncLoading] = useState(false);

  // Advisories
  const [advisories, setAdvisories] = useState([]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    fetchAdvisories();
  }, []);

  async function fetchAdvisories() {
    try {
      const res = await apiFetch('/api/public/advisories');
      const data = await res.json();
      setAdvisories(data);
    } catch {}
  }

  async function sendChat(text = chatInput) {
    if (!text.trim()) return;
    setMessages(prev => [...prev, { role: 'user', content: text.trim(), time: new Date() }]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await apiFetch('/api/public/ai-chat', {
        method: 'POST',
        body: JSON.stringify({ message: text.trim() }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', content: data.response, time: new Date() }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: "I'm sorry, I'm having trouble connecting. For emergencies, please call:\n\n🚨 **100** — Police\n🏥 **108** — Ambulance\n👩 **1091** — Women Helpline\n📞 **112** — Unified Emergency", time: new Date() }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function submitFeedback(e) {
    e.preventDefault();
    if (!rating || !fbStation) {
      toast.error('Please select a station and rating');
      return;
    }
    setFbLoading(true);
    try {
      const res = await apiFetch('/api/public/feedback', {
        method: 'POST',
        body: JSON.stringify({ station: fbStation, officer_id_ref: fbOfficer, rating, comment: fbComment, anonymous: fbAnonymous }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Feedback submitted');
        setRating(0); setFbStation(''); setFbOfficer(''); setFbComment('');
      }
    } catch { toast.error('Failed to submit feedback'); }
    finally { setFbLoading(false); }
  }

  async function fetchLocation() {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setIncLat(pos.coords.latitude.toFixed(6));
        setIncLng(pos.coords.longitude.toFixed(6));
        toast.success('Location fetched');
      },
      err => toast.error('Could not fetch location')
    );
  }

  async function submitIncident(e) {
    e.preventDefault();
    if (!incCategory) { toast.error('Please select an incident category'); return; }
    setIncLoading(true);
    try {
      const formData = new FormData();
      formData.append('category', incCategory);
      if (incTitle) formData.append('title', incTitle);
      if (incDescription) formData.append('description', incDescription);
      if (incLat) formData.append('latitude', incLat);
      if (incLng) formData.append('longitude', incLng);
      formData.append('anonymous', incAnonymous);
      if (incFile) formData.append('evidence_file', incFile);

      const res = await apiFetch('/api/public/report-incident', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Incident reported successfully. Thank you.');
        setIncCategory(''); setIncTitle(''); setIncDescription(''); setIncFile(null);
        const fileInput = document.getElementById('incident-upload');
        if (fileInput) fileInput.value = '';
      } else {
        toast.error(data.error || 'Failed to submit incident');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setIncLoading(false);
    }
  }

  const categoryIcons = { 'Women Safety': '🛡️', 'Traffic': '🚗', 'Festivals': '🎉', 'Cyber Crime': '💻' };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(180deg, #f0f4f8 0%, #e8edf2 100%)' }}>
      {/* Header */}
      <div style={{
        background:'linear-gradient(135deg, #0a1628, #132238)',
        padding:'20px 32px',
        display:'flex', justifyContent:'space-between', alignItems:'center',
        boxShadow:'0 4px 20px rgba(0,0,0,0.15)',
      }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:'1.5rem', color:'#00d4ff', letterSpacing:'2px', fontWeight:700 }}>
            SURAKSHA AI
          </h1>
          <p style={{ fontSize:'0.75rem', color:'#8899aa', letterSpacing:'1px' }}>Public Safety Portal — Powered by Tamil Nadu Police</p>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
          <span style={{ fontSize:'0.85rem', color:'#e8edf5' }}>👤 {user?.full_name || 'Citizen'}</span>
          <button onClick={logout} style={{
            padding:'6px 14px', borderRadius:'6px', fontSize:'0.8rem',
            background:'rgba(255,51,51,0.15)', border:'1px solid rgba(255,51,51,0.3)',
            color:'#ff3333', cursor:'pointer',
          }}>Logout</button>
        </div>
      </div>

      <div style={{ maxWidth:'1200px', margin:'0 auto', padding:'28px 24px' }}>
        {/* Emergency Banner */}
        <div style={{
          background:'linear-gradient(135deg, #ff3333, #cc2929)',
          borderRadius:'12px', padding:'14px 20px', marginBottom:'24px',
          display:'flex', justifyContent:'space-between', alignItems:'center',
          boxShadow:'0 4px 16px rgba(255,51,51,0.2)', flexWrap:'wrap', gap:'10px',
        }}>
          <span style={{ color:'#fff', fontWeight:600, fontSize:'0.9rem' }}>🚨 Emergency? Call immediately:</span>
          <div style={{ display:'flex', gap:'16px', flexWrap:'wrap' }}>
            {[['100','Police'],['108','Ambulance'],['1091','Women'],['112','Emergency']].map(([num, label]) => (
              <span key={num} style={{ color:'#fff', fontFamily:'var(--font-mono)', fontWeight:700, fontSize:'0.9rem' }}>
                📞 {num} <span style={{ fontWeight:400, opacity:0.8 }}>({label})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Main Grid */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 400px', gap:'24px' }}>
          {/* AI Chat */}
          <div style={{
            background:'#fff', borderRadius:'16px', overflow:'hidden',
            boxShadow:'0 4px 20px rgba(0,0,0,0.08)', border:'1px solid #e2e8f0',
            display:'flex', flexDirection:'column', height:'60vh',
          }}>
            <div style={{
              padding:'16px 20px', borderBottom:'1px solid #e2e8f0',
              background:'linear-gradient(135deg, #0a1628, #132238)',
              display:'flex', alignItems:'center', gap:'10px',
            }}>
              <span style={{ fontSize:'1.3rem' }}>🤖</span>
              <div>
                <h3 style={{ fontSize:'1rem', color:'#00d4ff' }}>Report & Get Help</h3>
                <span style={{ fontSize:'0.7rem', color:'#8899aa' }}>AI Safety Assistant</span>
              </div>
              <span className="badge badge-online" style={{ marginLeft:'auto', fontSize:'0.65rem' }}>● ONLINE</span>
            </div>

            <div style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:'10px', background:'#fafbfc' }}>
              {messages.map((msg, i) => (
                <div key={i} style={{
                  maxWidth:'80%', padding:'12px 16px', borderRadius:'12px', fontSize:'0.9rem', lineHeight:1.6,
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.role === 'user' ? 'linear-gradient(135deg, #0a1628, #132238)' : '#fff',
                  color: msg.role === 'user' ? '#e8edf5' : '#1a2332',
                  border: msg.role === 'user' ? 'none' : '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  borderTopRightRadius: msg.role === 'user' ? '4px' : '12px',
                  borderTopLeftRadius: msg.role === 'ai' ? '4px' : '12px',
                  whiteSpace:'pre-wrap',
                }}>
                  {msg.content}
                </div>
              ))}
              {chatLoading && (
                <div style={{ display:'flex', alignItems:'center', gap:'8px', padding:'10px', color:'#5a6b7d', fontSize:'0.85rem' }}>
                  <div className="spinner" style={{ width:16, height:16, borderWidth:2, borderColor:'#e2e8f0', borderTopColor:'#0a1628' }}></div>
                  Typing...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div style={{ padding:'8px 16px', display:'flex', gap:'6px', flexWrap:'wrap', borderTop:'1px solid #e2e8f0' }}>
              {quickActions.map(chip => (
                <button key={chip} onClick={() => sendChat(chip)} style={{
                  padding:'5px 12px', borderRadius:'16px', fontSize:'0.75rem',
                  background:'#f0f4f8', border:'1px solid #e2e8f0', color:'#0a1628',
                  cursor:'pointer', fontWeight:500,
                }}>
                  {chip}
                </button>
              ))}
            </div>

            <div style={{ display:'flex', gap:'8px', padding:'14px 16px', borderTop:'1px solid #e2e8f0', background:'#fff' }}>
              <input
                value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendChat()}
                placeholder="Type your message..."
                disabled={chatLoading}
                style={{
                  flex:1, padding:'10px 14px', borderRadius:'10px', fontSize:'0.9rem',
                  border:'1px solid #e2e8f0', background:'#f8fafc', color:'#1a2332',
                }}
              />
              <button onClick={() => sendChat()} disabled={chatLoading || !chatInput.trim()} style={{
                padding:'10px 20px', borderRadius:'10px', fontSize:'0.85rem', fontWeight:600,
                background:'linear-gradient(135deg, #0a1628, #132238)', color:'#00d4ff',
                border:'none', cursor:'pointer',
              }}>
                Send
              </button>
            </div>
          </div>

          {/* Right Column */}
          <div style={{ display:'flex', flexDirection:'column', gap:'20px', maxHeight: '80vh', overflowY: 'auto', paddingRight: '4px' }}>
            
            {/* Report Incident Form */}
            <div style={{
              background:'#fff', borderRadius:'16px', padding:'20px',
              boxShadow:'0 4px 20px rgba(0,0,0,0.08)', border:'1px solid #ff9933', borderTopWidth: '4px'
            }}>
              <h3 style={{ fontSize:'1rem', color:'#1a2332', marginBottom:'14px', fontFamily:'var(--font-display)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{color: '#ff9933'}}>📍</span> Report Infrastructure / Safety Issue
              </h3>
              <form onSubmit={submitIncident}>
                <div className="form-group">
                  <select value={incCategory} onChange={e => setIncCategory(e.target.value)} required
                    style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0' }}>
                    <option value="">Select Category *</option>
                    <option value="Unsafe Area">Mark Unsafe Area</option>
                    <option value="Broken Street Light">Broken Street Light</option>
                    <option value="No CCTV">No CCTV / Bad Coverage</option>
                    <option value="Harassment Hotspot">Harassment Hotspot</option>
                    <option value="General Complaint">General Incident / Complaint</option>
                  </select>
                </div>
                <div className="form-group">
                  <input value={incTitle} onChange={e => setIncTitle(e.target.value)} placeholder="Brief Title (e.g., Streetlight broken at Main St)"
                    style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0', marginBottom: '8px' }} />
                  <textarea value={incDescription} onChange={e => setIncDescription(e.target.value)} placeholder="Describe the issue... Is it recurring? Are there blind spots?"
                    rows={3} style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0', resize:'vertical' }} />
                </div>
                <div className="form-group" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button type="button" onClick={fetchLocation} style={{ padding: '8px 12px', background: '#f0f4f8', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', flexShrink: 0, fontSize: '0.8rem', color: '#1a2332' }}>
                    📍 Mark GPS Location
                  </button>
                  <span style={{ fontSize: '0.75rem', color: '#5a6b7d', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {incLat && incLng ? `Lat: ${incLat}, Lng: ${incLng}` : 'No location fetched'}
                  </span>
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.8rem', color: '#5a6b7d', display: 'block', marginBottom: '4px' }}>Upload Image Proof</label>
                  <input id="incident-upload" type="file" onChange={e => setIncFile(e.target.files[0])} accept="image/*" 
                    style={{ background:'#f0f4f8', color:'#1a2332', border:'1px solid #e2e8f0', padding: '6px' }} />
                </div>
                
                <label style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'14px', fontSize:'0.85rem', color:'#5a6b7d', cursor:'pointer' }}>
                  <input type="checkbox" checked={incAnonymous} onChange={e => setIncAnonymous(e.target.checked)} style={{ width:'auto' }} />
                  Ensure Anonymous Submission
                </label>
                <button type="submit" disabled={incLoading} style={{
                  width:'100%', padding:'10px', borderRadius:'10px', fontSize:'0.85rem', fontWeight:600,
                  background:'linear-gradient(135deg, #ff9933, #e68a2e)', color:'#fff',
                  border:'none', cursor:'pointer', opacity: incLoading ? 0.6 : 1,
                }}>
                  {incLoading ? 'Submitting...' : 'Submit Alert'}
                </button>
              </form>
            </div>

            {/* Feedback */}
            <div style={{
              background:'#fff', borderRadius:'16px', padding:'20px',
              boxShadow:'0 4px 20px rgba(0,0,0,0.08)', border:'1px solid #e2e8f0',
            }}>
              <h3 style={{ fontSize:'1rem', color:'#1a2332', marginBottom:'14px', fontFamily:'var(--font-display)' }}>
                ⭐ Rate Your Police Station Experience
              </h3>

              <form onSubmit={submitFeedback}>
                {/* Stars */}
                <div className="star-rating" style={{ marginBottom:'14px', justifyContent:'center' }}>
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className={`star ${(hoverRating || rating) >= s ? 'active' : ''}`}
                      onClick={() => setRating(s)} onMouseEnter={() => setHoverRating(s)} onMouseLeave={() => setHoverRating(0)}
                      style={{ color: (hoverRating || rating) >= s ? '#ffcc00' : '#ccd0d5' }}>★</span>
                  ))}
                </div>

                <div className="form-group">
                  <select value={fbStation} onChange={e => setFbStation(e.target.value)} required
                    style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0' }}>
                    <option value="">Select Police Station</option>
                    {stations.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <input value={fbOfficer} onChange={e => setFbOfficer(e.target.value)} placeholder="Officer ID (optional)"
                    style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0' }} />
                </div>
                <div className="form-group">
                  <textarea value={fbComment} onChange={e => setFbComment(e.target.value)} placeholder="Share your experience..."
                    rows={3} style={{ background:'#f8fafc', color:'#1a2332', border:'1px solid #e2e8f0', resize:'vertical' }} />
                </div>
                <label style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'14px', fontSize:'0.85rem', color:'#5a6b7d', cursor:'pointer' }}>
                  <input type="checkbox" checked={fbAnonymous} onChange={e => setFbAnonymous(e.target.checked)} style={{ width:'auto' }} />
                  Anonymous Submission
                </label>
                <button type="submit" disabled={fbLoading} style={{
                  width:'100%', padding:'10px', borderRadius:'10px', fontSize:'0.85rem', fontWeight:600,
                  background:'linear-gradient(135deg, #0a1628, #132238)', color:'#00d4ff',
                  border:'none', cursor:'pointer', opacity: fbLoading ? 0.6 : 1,
                }}>
                  {fbLoading ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            </div>

            {/* Advisories */}
            <div style={{
              background:'#fff', borderRadius:'16px', padding:'20px',
              boxShadow:'0 4px 20px rgba(0,0,0,0.08)', border:'1px solid #e2e8f0',
            }}>
              <h3 style={{ fontSize:'1rem', color:'#1a2332', marginBottom:'14px', fontFamily:'var(--font-display)' }}>
                📢 Safety Advisories
              </h3>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {advisories.map(adv => (
                  <div key={adv.id} style={{
                    padding:'12px', borderRadius:'10px', background:'#f8fafc',
                    border:'1px solid #e2e8f0', borderLeft:'3px solid #0a1628',
                  }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'4px' }}>
                      <span>{categoryIcons[adv.category] || '📋'}</span>
                      <span style={{ fontSize:'0.7rem', textTransform:'uppercase', color:'#5a6b7d', letterSpacing:'0.5px' }}>{adv.category}</span>
                    </div>
                    <h4 style={{ fontSize:'0.9rem', color:'#1a2332', marginBottom:'4px' }}>{adv.title}</h4>
                    <p style={{ fontSize:'0.8rem', color:'#5a6b7d', lineHeight:1.5 }}>{adv.description}</p>
                    <span style={{ fontSize:'0.7rem', color:'#8899aa', marginTop:'4px', display:'block' }}>
                      {new Date(adv.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
