import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const CRIME_CATEGORIES = [
  'Violent Crime', 'Property Crime', 'NDPS/Narcotics', 'Women Safety',
  'IRAD/Accident', 'Cybercrime', 'Theft/Robbery', 'Fraud', 'General'
];
const SEVERITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['Active', 'Closed', 'Under Investigation', 'Chargesheeted'];

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 4000
    }}>
      <div className="card" style={{ width: 380, border: '1px solid var(--red)', padding: '28px', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>⚠️</div>
        <h3 style={{ color: 'var(--red)', marginBottom: 12 }}>Confirm Deletion</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24, lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onCancel} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
          <button onClick={onConfirm} className="btn" style={{ flex: 1, background: 'var(--red)', border: 'none', color: '#fff' }}>
            🗑️ Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({ fir, onSave, onClose }) {
  const [form, setForm] = useState({
    crime_category: fir.crime_category || '',
    severity: fir.severity || 'Medium',
    status: fir.status || 'Active',
    police_station: fir.police_station || '',
    district: fir.district || '',
    description: fir.description || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000, padding: '20px'
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 520, border: '1px solid var(--primary)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h3 style={{ color: 'var(--cyan)', margin: 0 }}>✏️ Edit FIR Record</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '4px 0 0' }}>{fir.fir_number}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Crime Category</label>
              <select value={form.crime_category} onChange={e => setForm({ ...form, crime_category: e.target.value })} required>
                {CRIME_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Severity</label>
              <select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })} required>
                {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Police Station</label>
              <input type="text" value={form.police_station} onChange={e => setForm({ ...form, police_station: e.target.value })} placeholder="Station name" />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>District</label>
              <input type="text" value={form.district} onChange={e => setForm({ ...form, district: e.target.value })} placeholder="District name" required />
            </div>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={3}
              placeholder="Incident description..."
              style={{ resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={onClose} className="btn btn-outline" style={{ flex: 1 }} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
              {saving ? '⏳ Saving...' : '✅ Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BulkModifyModal({ count, onSave, onClose }) {
  const [form, setForm] = useState({ severity: '', status: '', crime_category: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000
    }}>
      <div className="card" style={{ width: 420, border: '1px solid var(--primary)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ color: 'var(--cyan)', margin: 0 }}>Bulk Modify</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 20 }}>
          Applying changes to <strong style={{ color: 'var(--cyan)' }}>{count} selected record(s)</strong>. Leave a field blank to keep existing values.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Update Severity</label>
            <select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}>
              <option value="">— No Change —</option>
              {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Update Status</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="">— No Change —</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Migrate Crime Category</label>
            <select value={form.crime_category} onChange={e => setForm({ ...form, crime_category: e.target.value })}>
              <option value="">— No Change —</option>
              {CRIME_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={onClose} className="btn btn-outline" style={{ flex: 1 }} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
              {saving ? '⏳ Applying...' : '✅ Apply Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function FIRDashboard() {
  const { apiFetch } = useAuth();
  const toast = useToast();

  const [firs, setFirs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFirs, setSelectedFirs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [editingFir, setEditingFir] = useState(null);
  const [showBulkModify, setShowBulkModify] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'single'|'bulk', id?, ids? }

  const fetchFIRs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/official/firs');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setFirs(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load FIR records: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    fetchFIRs();
  }, [fetchFIRs]);

  // Filtered FIRs
  const filteredFirs = firs.filter(f => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        f.fir_number?.toLowerCase().includes(q) ||
        f.crime_category?.toLowerCase().includes(q) ||
        f.police_station?.toLowerCase().includes(q) ||
        f.district?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── Single Delete ──────────────────────────────────────────────────────────
  async function executeSingleDelete(id) {
    try {
      const res = await apiFetch(`/api/official/fir/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        toast.success('FIR record deleted successfully');
        setSelectedFirs(prev => prev.filter(sid => sid !== id));
        fetchFIRs();
        document.dispatchEvent(new Event('force_map_refresh'));
      } else {
        toast.error('Delete failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      toast.error('Network error: ' + err.message);
    }
    setConfirmDelete(null);
  }

  // ── Bulk Delete ────────────────────────────────────────────────────────────
  async function executeBulkDelete(ids) {
    try {
      const res = await apiFetch('/api/official/fir/bulk-delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`✅ Deleted ${data.deletedCount} record(s) successfully`);
        setSelectedFirs([]);
        fetchFIRs();
        document.dispatchEvent(new Event('force_map_refresh'));
      } else {
        toast.error('Bulk delete failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      toast.error('Network error: ' + err.message);
    }
    setConfirmDelete(null);
  }

  // ── Single Edit Save ───────────────────────────────────────────────────────
  async function handleSingleEdit(fields) {
    try {
      const res = await apiFetch(`/api/official/fir/${editingFir.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields)
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('FIR record updated successfully');
        setEditingFir(null);
        fetchFIRs();
        document.dispatchEvent(new Event('force_map_refresh'));
      } else {
        toast.error('Update failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      toast.error('Network error: ' + err.message);
    }
  }

  // ── Bulk Modify Save ───────────────────────────────────────────────────────
  async function handleBulkModify(form) {
    const fields = {};
    if (form.severity) fields.severity = form.severity;
    if (form.status) fields.status = form.status;
    if (form.crime_category) fields.crime_category = form.crime_category;

    if (Object.keys(fields).length === 0) {
      toast.error('Please select at least one field to update');
      return;
    }

    try {
      const res = await apiFetch('/api/official/fir/bulk-update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedFirs, fields })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`✅ Updated ${data.updatedCount} record(s) successfully`);
        setShowBulkModify(false);
        setSelectedFirs([]);
        fetchFIRs();
        document.dispatchEvent(new Event('force_map_refresh'));
      } else {
        toast.error('Bulk update failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      toast.error('Network error: ' + err.message);
    }
  }


  // ── Helpers ────────────────────────────────────────────────────────────────
  const getSeverityBadge = (severity) => {
    const s = severity?.toLowerCase();
    if (s === 'high') return <span className="badge badge-high">High</span>;
    if (s === 'medium') return <span className="badge badge-medium">Medium</span>;
    return <span className="badge badge-low">Low</span>;
  };

  const getStatusStyle = (status) => {
    const colors = {
      'Active': '#22c55e',
      'Closed': '#64748b',
      'Under Investigation': '#f59e0b',
      'Chargesheeted': '#3b82f6',
    };
    return { color: colors[status] || 'var(--text-muted)', fontWeight: 600, fontSize: '0.8rem' };
  };

  const allSelected = filteredFirs.length > 0 && filteredFirs.every(f => selectedFirs.includes(f.id));
  const someSelected = selectedFirs.length > 0;

  return (
    <div className="dashboard" style={{ position: 'relative' }}>

      {/* ── Modals ── */}
      {editingFir && (
        <EditModal fir={editingFir} onSave={handleSingleEdit} onClose={() => setEditingFir(null)} />
      )}
      {showBulkModify && (
        <BulkModifyModal count={selectedFirs.length} onSave={handleBulkModify} onClose={() => setShowBulkModify(false)} />
      )}
      {confirmDelete && (
        <ConfirmModal
          message={
            confirmDelete.type === 'single'
              ? `Permanently delete FIR record "${confirmDelete.firNumber}"? This action cannot be undone.`
              : `Permanently delete ${confirmDelete.ids.length} selected FIR record(s)? This action cannot be undone.`
          }
          onConfirm={() =>
            confirmDelete.type === 'single'
              ? executeSingleDelete(confirmDelete.id)
              : executeBulkDelete(confirmDelete.ids)
          }
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: 'var(--cyan)', margin: 0 }}>FIR Data Records</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>
            {firs.length} total records · {filteredFirs.length} showing
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={fetchFIRs} className="btn btn-outline" style={{ padding: '9px 16px' }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <input
          type="text"
          placeholder="🔍 Search FIR, category, station..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{
            flex: 1, minWidth: 200, padding: '8px 14px',
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, color: 'var(--text-bright)', fontSize: '0.88rem', outline: 'none'
          }}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="btn btn-outline"
            style={{ padding: '8px 12px', fontSize: '0.82rem' }}
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* ── Bulk Action Bar ── */}
      {someSelected && (
        <div style={{
          position: 'fixed', bottom: 36, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(8,18,35,0.96)', border: '1px solid var(--primary)',
          boxShadow: '0 0 32px rgba(0,212,255,0.25)', backdropFilter: 'blur(12px)',
          padding: '12px 28px', borderRadius: 40, display: 'flex', alignItems: 'center',
          gap: 20, zIndex: 2000, animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>
            <span style={{ color: 'var(--cyan)', fontSize: '1.1rem' }}>{selectedFirs.length}</span>
            <span style={{ color: 'var(--text-muted)', marginLeft: 6, fontSize: '0.9rem' }}>selected</span>
          </div>
          <div style={{ width: 1, height: 24, background: 'rgba(255,255,255,0.15)' }} />
          <button
            onClick={() => setShowBulkModify(true)}
            className="btn btn-primary"
            style={{ padding: '7px 18px', fontSize: '0.88rem' }}
          >
            ✏️ Modify All
          </button>
          <button
            onClick={() => setConfirmDelete({ type: 'bulk', ids: selectedFirs })}
            className="btn"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid var(--red)', color: 'var(--red)', padding: '7px 18px', fontSize: '0.88rem' }}
          >
            🗑️ Delete All
          </button>
          <button
            onClick={() => setSelectedFirs([])}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.1rem', padding: '4px 6px' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ color: 'var(--text-bright)', margin: 0, fontSize: '1rem' }}>All Logged First Information Reports</h3>
          {someSelected && (
            <span style={{ fontSize: '0.82rem', color: 'var(--cyan)' }}>
              {selectedFirs.length} / {filteredFirs.length} selected
            </span>
          )}
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 400, borderRadius: 0 }} />
        ) : filteredFirs.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>📋</div>
            <p style={{ color: 'var(--text-muted)' }}>
              {firs.length === 0 ? 'No FIR records found in the system.' : 'No records match your current filters.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th style={{ width: 44, textAlign: 'center', paddingLeft: 16 }}>
                    <input
                      type="checkbox"
                      style={{ cursor: 'pointer', transform: 'scale(1.15)', accentColor: 'var(--primary)' }}
                      checked={allSelected}
                      onChange={e => setSelectedFirs(e.target.checked ? filteredFirs.map(f => f.id) : [])}
                    />
                  </th>
                  <th>FIR Number</th>
                  <th>Reported</th>
                  <th>Location</th>
                  <th>Crime Category</th>
                  <th>Status</th>
                  <th>Severity</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFirs.map(fir => {
                  const isSelected = selectedFirs.includes(fir.id);
                  return (
                    <tr
                      key={fir.id}
                      style={{
                        background: isSelected ? 'rgba(0, 212, 255, 0.06)' : undefined,
                        transition: 'background 0.15s'
                      }}
                    >
                      <td style={{ textAlign: 'center', paddingLeft: 16 }}>
                        <input
                          type="checkbox"
                          style={{ cursor: 'pointer', transform: 'scale(1.15)', accentColor: 'var(--primary)' }}
                          checked={isSelected}
                          onChange={e => {
                            if (e.target.checked) setSelectedFirs(prev => [...prev, fir.id]);
                            else setSelectedFirs(prev => prev.filter(id => id !== fir.id));
                          }}
                        />
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--cyan)', fontSize: '0.82rem' }}>
                        {fir.fir_number}
                      </td>
                      <td style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                        {fir.date_reported
                          ? new Date(fir.date_reported).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>
                        {fir.police_station
                          ? <span>{fir.police_station} <span style={{ color: 'var(--text-muted)' }}>· {fir.district}</span></span>
                          : fir.district}
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>{fir.crime_category}</td>
                      <td style={getStatusStyle(fir.status)}>{fir.status || 'Active'}</td>
                      <td>{getSeverityBadge(fir.severity)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            onClick={() => setEditingFir(fir)}
                            title="Edit this FIR"
                            style={{
                              background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.25)',
                              color: 'var(--cyan)', borderRadius: 6, padding: '5px 8px',
                              cursor: 'pointer', fontSize: '0.82rem', transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = 'rgba(0,212,255,0.2)'}
                            onMouseOut={e => e.currentTarget.style.background = 'rgba(0,212,255,0.1)'}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ type: 'single', id: fir.id, firNumber: fir.fir_number })}
                            title="Delete this FIR"
                            style={{
                              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                              color: 'var(--red)', borderRadius: 6, padding: '5px 8px',
                              cursor: 'pointer', fontSize: '0.82rem', transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                            onMouseOut={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
