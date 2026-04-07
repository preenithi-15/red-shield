import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const districts = ['Chennai', 'Madurai', 'Coimbatore', 'Salem', 'Tiruchirappalli', 'Dindigul', 'Tirunelveli'];
const categories = ['Violent Crime', 'Property Crime', 'NDPS/Narcotics', 'Women Safety', 'Arms Act', 'Gambling', 'Excise', 'IRAD/Accident'];
const stations = ['Select location...', 'T Nagar', 'Velachery', 'Adyar', 'Anna Nagar', 'Tambaram', 'Porur', 'Guindy', 'Egmore', 'Nungambakkam', 'Kodambakkam', 'Perambur', 'Mylapore', 'Chromepet', 'Ambattur', 'Kilpauk', 'Saidapet', 'Sholinganallur', 'Pallavaram', 'Avadi'];

export default function FIREntry({ isSidebar }) {
  const { apiFetch, user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [recentFIRs, setRecentFIRs] = useState([]);
  const [form, setForm] = useState({
    date_reported: '', district: '', crime_category: '',
    severity: '', description: '', modus_operandi: '', accused_count: 1, police_station: user?.station || '',
  });
  const [hasEvidence, setHasEvidence] = useState(false);
  const [file, setFile] = useState(null);

  useEffect(() => { fetchRecentFIRs(); }, []);

  async function fetchRecentFIRs() {
    try {
      const res = await apiFetch(`/api/official/firs?limit=10`);
      const data = await res.json();
      setRecentFIRs(data);
    } catch (e) { /* silent */ }
  }

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }



  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.date_reported || !form.district || !form.crime_category || !form.severity) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.keys(form).forEach(key => {
        let val = form[key];
        if (key === 'accused_count') val = parseInt(val) || 1;
        formData.append(key, val);
      });
      if (file) {
        formData.append('evidence_file', file);
      }

      const res = await apiFetch('/api/official/fir', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`FIR successfully filed`);
        document.dispatchEvent(new Event('force_map_refresh'));
        setForm({ date_reported: '', district: '', crime_category: '', severity: '', description: '', modus_operandi: '', accused_count: 1, police_station: user?.station || '' });
        setFile(null);
        // Reset file input element if needed (using controlled state clears the variable, but for full DOM clear we rely on React unmounting or ref)
        document.getElementById('evidence-upload').value = '';
        fetchRecentFIRs();
      } else {
        toast.error(data.error || 'Submission failed');
      }
    } catch (e) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', color: 'var(--text-bright)' }}>Secure FIR Data Entry</h2>
        <span className="badge" style={{ background: 'rgba(51,204,102,0.1)', color: 'var(--green)', border: '1px solid rgba(51,204,102,0.3)', fontSize: '0.7rem' }}>
          🔒 PRIVACY PROTECTED — DIFFERENTIAL PRIVACY APPLIED
        </span>
      </div>

      {/* Privacy Notice */}
      <div style={{
        background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)',
        borderRadius: '10px', padding: '12px 16px', marginBottom: '20px',
        fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '10px'
      }}>
        <span style={{ fontSize: '1.2rem' }}>🛡️</span>
        All FIR data submitted through this form is protected with differential privacy. Personal identifiers are anonymized in analytics outputs while maintaining statistical accuracy for crime pattern analysis.
      </div>

      <div className={isSidebar ? '' : 'split-60-40'} style={{ display: isSidebar ? 'flex' : '', flexDirection: 'column', gap: '24px' }}>
        {/* Form */}
        <form onSubmit={handleSubmit} className="card">
          <div className="form-row">
            <div className="form-group">
              <label>Date & Time Reported *</label>
              <input type="datetime-local" value={form.date_reported} onChange={e => handleChange('date_reported', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>District / Zone *</label>
              <select value={form.district} onChange={e => handleChange('district', e.target.value)} required>
                <option value="">Select District</option>
                {districts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Crime Category *</label>
              <select value={form.crime_category} onChange={e => handleChange('crime_category', e.target.value)} required>
                <option value="">Select Category</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Severity *</label>
              <select value={form.severity} onChange={e => handleChange('severity', e.target.value)} required>
                <option value="">Select Severity</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Police Station</label>
              <select value={form.police_station} onChange={e => handleChange('police_station', e.target.value)}>
                <option value="">Select Station</option>
                {stations.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Accused Count</label>
              <input type="number" min="0" value={form.accused_count} onChange={e => handleChange('accused_count', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label>Brief Description & Modus Operandi</label>
            <textarea value={form.description} onChange={e => handleChange('description', e.target.value)} rows={3} placeholder="Describe the incident and modus operandi..." style={{ resize: 'vertical' }} />
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '8px' }}>
              <input type="checkbox" checked={hasEvidence} onChange={e => {
                setHasEvidence(e.target.checked);
                if (!e.target.checked) setFile(null);
              }} />
              Victim has Evidence to Upload?
            </label>
            {!hasEvidence && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No evidence selected. File will be created structurally.</span>}
            {hasEvidence && (
              <input id="evidence-upload" type="file" onChange={e => setFile(e.target.files[0])} accept="image/*,.pdf,.doc,.docx" style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', width: '100%', marginTop: '6px' }} required={hasEvidence} />
            )}
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-full" style={{ padding: '14px', fontSize: '0.95rem', marginTop: '8px' }}>
            {loading ? <><span className="spinner" style={{ width:16, height:16, borderWidth:2 }}></span> Processing...</> : '🚀 File the FIR'}
          </button>
        </form>

        {/* Recent FIRs */}
        <div className="card" style={{ overflow: 'auto', maxHeight: '80vh' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '16px' }}>📋 Recent FIR Entries</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentFIRs.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '20px', textAlign: 'center' }}>No FIRs found</div>
            ) : recentFIRs.map(fir => (
              <div key={fir.id} style={{
                padding: '10px 12px', borderRadius: '8px',
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderLeft: `3px solid ${fir.severity === 'High' ? 'var(--red)' : fir.severity === 'Medium' ? 'var(--orange)' : 'var(--green)'}`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--cyan)' }}>{fir.fir_number}</span>
                  <span className={`badge badge-${fir.severity?.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>{fir.severity}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{fir.crime_category} — {fir.district}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>{fir.police_station} | {new Date(fir.date_reported).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
