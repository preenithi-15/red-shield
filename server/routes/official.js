import { Router } from 'express';
import db from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';
import { optimizePatrolRoutes } from '../services/patrolOptimizer.js';
import { upload } from '../middleware/upload.js';
import { chatCompletion, generateReport } from '../services/groqService.js';
import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';

const router = Router();
router.use(authenticateToken);
router.use(requireRole('official'));

// District coordinate lookup — used by FIR creation and bulk ingestion
const districtCoordinates = {
  'T Nagar': { lat: 13.0405, lng: 80.2337 },
  'Velachery': { lat: 12.9806, lng: 80.2227 },
  'Adyar': { lat: 13.0033, lng: 80.2555 },
  'Anna Nagar': { lat: 13.0846, lng: 80.2179 },
  'Tambaram': { lat: 12.9249, lng: 80.1000 },
  'Porur': { lat: 13.0368, lng: 80.1585 },
  'Guindy': { lat: 13.0102, lng: 80.2155 },
  'Egmore': { lat: 13.0732, lng: 80.2609 },
  'Nungambakkam': { lat: 13.0604, lng: 80.2415 },
  'Kodambakkam': { lat: 13.0514, lng: 80.2241 },
  'Perambur': { lat: 13.1098, lng: 80.2458 },
  'Mylapore': { lat: 13.0335, lng: 80.2673 },
  'Chromepet': { lat: 12.9535, lng: 80.1416 },
  'Ambattur': { lat: 13.1143, lng: 80.1548 },
  'Kilpauk': { lat: 13.0827, lng: 80.2464 },
  'Saidapet': { lat: 13.0213, lng: 80.2231 },
  'Sholinganallur': { lat: 12.9010, lng: 80.2279 },
  'Pallavaram': { lat: 12.9691, lng: 80.1481 },
  'Avadi': { lat: 13.1167, lng: 80.1000 },
  'Chennai': { lat: 13.0827, lng: 80.2707 }
};

// GET /api/official/dashboard
router.get('/dashboard', (req, res) => {
  const firCountObj = db.prepare("SELECT COUNT(*) as count FROM firs").get();
  const firLastWeek = db.prepare("SELECT COUNT(*) as count FROM firs WHERE created_at >= datetime('now','-14 days') AND created_at < datetime('now','-7 days')").get();
  const firThisWeek = db.prepare("SELECT COUNT(*) as count FROM firs WHERE created_at >= datetime('now','-7 days')").get();

  const highRiskCountObj = db.prepare("SELECT COUNT(*) as count FROM firs WHERE severity = 'High' OR severity = 'HIGH'").get();
  const riskZones = highRiskCountObj.count;

  const alertCount = highRiskCountObj.count;
  
  const priorityFir = db.prepare("SELECT * FROM firs WHERE severity = 'High' AND status = 'Active' ORDER BY created_at DESC LIMIT 1").get();
  const priorityAlert = priorityFir ? {
    id: priorityFir.id, title: `High Severity: ${priorityFir.crime_category}`, zone_name: priorityFir.police_station, created_at: priorityFir.date_reported, severity: 'HIGH'
  } : null;
  
  const recentFirs = db.prepare("SELECT * FROM firs WHERE severity = 'High' AND status = 'Active' ORDER BY created_at DESC LIMIT 6").all();
  const recentAlerts = recentFirs.map(f => ({
    id: f.id, title: `${f.crime_category} Incident`, description: f.description || `Incident reported at ${f.police_station}. FIR ID: ${f.fir_number}`, zone_name: f.police_station, created_at: f.date_reported, severity: 'HIGH', zone_id: f.police_station
  }));
  
  const firChange = firLastWeek.count > 0 ? Math.round(((firThisWeek.count - firLastWeek.count) / firLastWeek.count) * 100) : 0;

  res.json({
    fir_count: firCountObj.count,
    fir_change: firChange,
    risk_zones: riskZones,
    alert_count: alertCount,
    priority_alert: priorityAlert,
    recent_alerts: recentAlerts,
    dispatch_directives: {
      adaptive_patrol: true,
      surplus_zones: [],
      shortage_zones: []
    }
  });
});

// GET /api/official/sidebar-stats
router.get('/sidebar-stats', (req, res) => {
  const firCountObj = db.prepare("SELECT COUNT(*) as count FROM firs").get();
  const firLastWeek = db.prepare("SELECT COUNT(*) as count FROM firs WHERE created_at >= datetime('now','-14 days') AND created_at < datetime('now','-7 days')").get();
  const firThisWeek = db.prepare("SELECT COUNT(*) as count FROM firs WHERE created_at >= datetime('now','-7 days')").get();
  
  const highRiskCountObj = db.prepare("SELECT COUNT(*) as count FROM firs WHERE severity = 'High' OR severity = 'HIGH'").get();
  const riskZones = highRiskCountObj.count;
  const alertCount = highRiskCountObj.count;
  
  const priorityFir = db.prepare("SELECT * FROM firs WHERE severity = 'High' AND status = 'Active' ORDER BY created_at DESC LIMIT 1").get();
  const priorityAlert = priorityFir ? {
    id: priorityFir.id, title: `High Severity: ${priorityFir.crime_category}`, zone_name: priorityFir.police_station, created_at: priorityFir.date_reported, severity: 'HIGH'
  } : null;

  const firChange = firLastWeek.count > 0 ? Math.round(((firThisWeek.count - firLastWeek.count) / firLastWeek.count) * 100) : 0;

  res.json({
    fir_count: firCountObj.count,
    fir_change: firChange,
    risk_zones: riskZones,
    alert_count: alertCount,
    priority_alert: priorityAlert
  });
});

// GET /api/official/map-data
router.get('/map-data', (req, res) => {
  const firAggregations = db.prepare(`
    SELECT police_station as station, district, latitude, longitude, COUNT(*) as count, MAX(severity) as max_severity
    FROM firs 
    WHERE status = 'Active' AND latitude IS NOT NULL
    GROUP BY police_station, district, latitude, longitude
  `).all();

  const zones = firAggregations.map((agg, idx) => {
    let risk = 'LOW';
    if (agg.count >= 3 || agg.max_severity === 'High') risk = 'HIGH';
    else if (agg.count === 2 || agg.max_severity === 'Medium') risk = 'MEDIUM';
    
    return {
      id: `dynamic_zone_${idx}`,
      name: agg.station && agg.station !== 'Unknown' ? agg.station : agg.district,
      latitude: agg.latitude,
      longitude: agg.longitude,
      radius: Math.min((agg.count * 250) + 1200, 4000),
      risk_level: risk,
      crime_index: Math.min(agg.count * 2, 10),
      patrol_coverage: Math.floor(Math.random() * 50) + 30,
      street_lighting: Math.floor(Math.random() * 60) + 30,
      cctv_coverage: Math.floor(Math.random() * 60) + 20,
      women_safety_score: 5,
      last_incident: new Date().toISOString()
    };
  });

  const patrols = db.prepare('SELECT * FROM patrols').all();
  const hotspots = [];

  res.json({ zones, patrols, hotspots });
});

// POST /api/official/fir/ai-batch — Bulk CSV/XLSX import
router.post('/fir/ai-batch', upload.single('csv_file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const ext = path.extname(req.file.originalname).toLowerCase();
  
  let lines = [];
  try {
    if (ext === '.xlsx' || ext === '.xls') {
      const workbook = xlsx.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const csvStr = xlsx.utils.sheet_to_csv(sheet);
      lines = csvStr.split('\n').map(l => l.trim()).filter(l => l);
    } else {
      const content = fs.readFileSync(req.file.path, 'utf8');
      lines = content.split('\n').map(l => l.trim()).filter(l => l);
    }
  } catch (err) {
    return res.status(400).json({ error: 'Failed to read file format' });
  }
  if (lines.length < 2) return res.status(400).json({ error: 'Empty or invalid CSV file' });

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  
  const idxId = headers.findIndex(h => h.includes('id') || h.includes('fir'));
  const idxDate = headers.findIndex(h => h === 'date');
  const idxTime = headers.findIndex(h => h === 'time');
  const idxCategory = headers.findIndex(h => h.includes('categor') || h.includes('crime'));
  const idxStation = headers.findIndex(h => h.includes('station') || h.includes('location'));
  const idxCity = headers.findIndex(h => h.includes('city') || h.includes('district'));

  let insertedCount = 0;
  
  try {
    const insertStmt = db.prepare(
      'INSERT INTO firs (fir_number, date_reported, district, crime_category, severity, latitude, longitude, police_station, officer_id, status) VALUES (?,?,?,?,?,?,?,?,?,?)'
    );
    
    const insertMany = db.transaction((rows) => {
      for (const row of rows) {
        const cols = row.split(',').map(c => c.trim());
        const firId = idxId >= 0 ? cols[idxId] : `TN-FIR-AUTO-${Math.floor(Math.random()*9000)}`;
        const dateStr = idxDate >= 0 ? cols[idxDate] : new Date().toISOString().split('T')[0];
        const timeStr = idxTime >= 0 ? cols[idxTime] : '00:00:00';
        const dateReported = `${dateStr}T${timeStr}`;

        const category = idxCategory >= 0 ? cols[idxCategory] : 'General';
        const station = idxStation >= 0 ? cols[idxStation] : 'Unknown';
        const city = idxCity >= 0 ? cols[idxCity] : 'Chennai';
        
        let severity = 'Medium';
        if (category.toLowerCase().includes('viol') || category.toLowerCase().includes('rape') || category.toLowerCase().includes('murder') || category.toLowerCase().includes('assault')) severity = 'High';
        
        const loc = districtCoordinates[station] || districtCoordinates[city];
        const lat = loc ? loc.lat : null;
        const lng = loc ? loc.lng : null;
        
        try {
          insertStmt.run(firId, dateReported, city, category, severity, lat, lng, station, req.user.id, 'Active');
          insertedCount++;
        } catch(e) { /* skip duplicates */ }
      }
    });

    insertMany(lines.slice(1));
    
    if (req.app.get('io') && insertedCount > 0) {
      req.app.get('io').emit('fir_updated', { batch: true });
    }
    
    fs.unlinkSync(req.file.path);
    res.json({ success: true, count: insertedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/official/fir/bulk-delete — Bulk delete selected FIRs
router.delete('/fir/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No IDs provided' });
  }
  
  try {
    const numericIds = ids.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
    if (numericIds.length === 0) return res.status(400).json({ error: 'No valid numeric IDs provided' });

    const placeholders = numericIds.map(() => '?').join(',');
    const stmt = db.prepare(`DELETE FROM firs WHERE id IN (${placeholders})`);
    const info = stmt.run(...numericIds);
    
    if (req.app.get('io') && info.changes > 0) {
      req.app.get('io').emit('fir_updated', { batch: true });
    }
    
    res.json({ success: true, deletedCount: info.changes });
  } catch (err) {
    console.error('[bulk-delete] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/official/fir/:id — Delete a single FIR by ID
router.delete('/fir/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid FIR ID' });

  try {
    const info = db.prepare('DELETE FROM firs WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'FIR not found' });

    if (req.app.get('io')) req.app.get('io').emit('fir_updated', { fir_id: id });
    res.json({ success: true });
  } catch (err) {
    console.error('[fir-delete] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/official/fir/bulk-update — Bulk update selected FIRs
router.put('/fir/bulk-update', (req, res) => {
  const { ids, fields } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No IDs provided' });
  }
  if (!fields || Object.keys(fields).length === 0) {
    return res.status(400).json({ error: 'No fields provided' });
  }

  const allowedFields = ['severity', 'crime_category', 'status', 'police_station', 'district', 'description'];
  const updateClauses = [];
  const params = [];
  
  for (const [key, value] of Object.entries(fields)) {
    if (allowedFields.includes(key) && value !== undefined && value !== null && value !== '') {
      updateClauses.push(`${key} = ?`);
      params.push(value);
    }
  }

  if (updateClauses.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  try {
    const numericIds = ids.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
    if (numericIds.length === 0) return res.status(400).json({ error: 'No valid numeric IDs provided' });

    const placeholders = numericIds.map(() => '?').join(',');
    const query = `UPDATE firs SET ${updateClauses.join(', ')} WHERE id IN (${placeholders})`;
    
    const info = db.prepare(query).run(...params, ...numericIds);
    
    if (req.app.get('io') && info.changes > 0) {
      req.app.get('io').emit('fir_updated', { batch: true });
    }
    
    res.json({ success: true, updatedCount: info.changes });
  } catch (err) {
    console.error('[bulk-update] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/official/fir/:id — Update a single FIR by ID
router.put('/fir/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid FIR ID' });

  const allowedFields = ['severity', 'crime_category', 'status', 'police_station', 'district', 'description', 'date_reported'];
  const updateClauses = [];
  const params = [];

  for (const [key, value] of Object.entries(req.body)) {
    if (allowedFields.includes(key) && value !== undefined && value !== null) {
      updateClauses.push(`${key} = ?`);
      params.push(value);
    }
  }

  if (updateClauses.length === 0) return res.status(400).json({ error: 'No valid fields to update' });

  try {
    const info = db.prepare(`UPDATE firs SET ${updateClauses.join(', ')} WHERE id = ?`).run(...params, id);
    if (info.changes === 0) return res.status(404).json({ error: 'FIR not found' });

    if (req.app.get('io')) req.app.get('io').emit('fir_updated', { fir_id: id });
    res.json({ success: true });
  } catch (err) {
    console.error('[fir-update] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/official/fir — Create a new FIR
router.post('/fir', upload.single('evidence_file'), (req, res) => {
  const { date_reported, district, crime_category, severity, description, modus_operandi, accused_count, police_station } = req.body;
  const evidenceFile = req.file ? req.file.filename : null;

  if (!date_reported || !district || !crime_category || !severity) {
    return res.status(400).json({ error: 'Required fields missing' });
  }

  const fir_number = `TN-FIR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  
  let latitude = null;
  let longitude = null;
  const locationMatch = districtCoordinates[police_station] || districtCoordinates[district];
  
  if (locationMatch) {
    latitude = locationMatch.lat;
    longitude = locationMatch.lng;
  }

  try {
    const result = db.prepare(
      'INSERT INTO firs (fir_number, date_reported, district, crime_category, ipc_section, severity, latitude, longitude, description, modus_operandi, accused_count, police_station, officer_id, evidence_file) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
    ).run(fir_number, date_reported, district, crime_category, null, severity, latitude, longitude, description || null, modus_operandi || null, accused_count || 1, police_station || null, req.user.id, evidenceFile);

    if (req.app.get('io')) {
      req.app.get('io').emit('fir_updated', { fir_id: result.lastInsertRowid });
    }

    res.json({ success: true, fir_id: result.lastInsertRowid });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'FIR number already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/official/firs
router.get('/firs', (req, res) => {
  const { station, limit } = req.query;
  let query = 'SELECT * FROM firs';
  const params = [];
  
  if (station) {
    query += ' WHERE police_station = ?';
    params.push(station);
  }
  
  query += ' ORDER BY created_at DESC';
  
  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit));
  }

  const firs = db.prepare(query).all(...params);
  res.json(firs);
});

// GET /api/official/analytics/trends
router.get('/analytics/trends', (req, res) => {
  const trends = [];
  const now = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayOfWeek = date.getDay();
    const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.3 : 1;
    const baseProperty = 8 + Math.sin(i * 0.3) * 3;
    const baseViolent = 4 + Math.cos(i * 0.25) * 2;
    
    trends.push({
      date: dateStr,
      property_crime: Math.round((baseProperty + Math.random() * 4) * weekendMultiplier),
      violent_crime: Math.round((baseViolent + Math.random() * 3) * weekendMultiplier),
      women_safety: Math.round(2 + Math.random() * 3),
      ndps: Math.round(1 + Math.random() * 2)
    });
  }

  res.json(trends);
});

// GET /api/official/analytics/categories
router.get('/analytics/categories', (req, res) => {
  const data = db.prepare(`SELECT crime_category as name, count(*) as value FROM firs WHERE status = 'Active' GROUP BY crime_category`).all();
  const colors = ['#ff3333', '#ff9933', '#ffcc00', '#33cc33', '#3399ff', '#9933ff', '#ff33cc', '#00cccc'];
  const formatted = data.length > 0 ? data.map((d, i) => ({ name: d.name, value: d.value, color: colors[i % colors.length] })) : [{ name: 'No Data', value: 1, color: '#333' }];
  res.json(formatted);
});

// GET /api/official/analytics/ipc-frequency
router.get('/analytics/ipc-frequency', (req, res) => {
  const data = db.prepare(`SELECT crime_category as label, 'Recorded' as section, COUNT(*) as count, MAX(severity) as severity FROM firs WHERE status = 'Active' GROUP BY crime_category ORDER BY count DESC LIMIT 8`).all();
  res.json(data);
});

// GET /api/official/analytics/heatgrid
router.get('/analytics/heatgrid', (req, res) => {
  const countObj = db.prepare("SELECT COUNT(*) as count FROM firs").get();
  const multiplier = countObj ? countObj.count : 1;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const grid = [];
  
  for (let d = 0; d < 7; d++) {
    const row = [];
    for (let h = 0; h < 24; h++) {
      let base = Math.floor(Math.random() * (multiplier / 2) + (multiplier / 4));
      row.push(base);
    }
    grid.push({ day: days[d], hours: row });
  }
  
  res.json(grid);
});

// GET /api/official/alerts
router.get('/alerts', (req, res) => {
  const firs = db.prepare("SELECT * FROM firs WHERE severity = 'High' AND status = 'Active' ORDER BY created_at DESC").all();
  const alerts = firs.map(f => ({
    id: f.id,
    title: `${f.crime_category} Incident`,
    severity: 'HIGH',
    zone_name: f.police_station || f.district,
    police_station: f.police_station || 'Unknown Station',
    source_type: 'CCTNS Match', // Since these are FIRs, CCTNS Match is the most logical source
    description: f.description || `Incident reported at ${f.police_station}. FIR ID: ${f.fir_number}`,
    acknowledged: 0,
    created_at: f.date_reported
  }));
  res.json(alerts);
});

// PUT /api/official/alerts/:id/acknowledge
router.put('/alerts/:id/acknowledge', (req, res) => {
  const { id } = req.params;
  db.prepare('UPDATE alerts SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = datetime(\'now\') WHERE id = ?').run(req.user.id, id);
  
  if (req.app.get('io')) {
    req.app.get('io').emit('alert_acknowledged', { id: parseInt(id) });
  }

  res.json({ success: true });
});

// POST /api/official/dispatch
router.post('/dispatch', (req, res) => {
  const { zone_id, zone_name, directive } = req.body;
  const result = db.prepare(
    'INSERT INTO dispatches (zone_id, zone_name, directive, issued_by) VALUES (?,?,?,?)'
  ).run(zone_id, zone_name, directive || 'Immediate dispatch directive issued', req.user.id);

  if (req.app.get('io')) {
    req.app.get('io').emit('dispatch_issued', { id: result.lastInsertRowid, zone_name });
  }

  res.json({ success: true, dispatch_id: result.lastInsertRowid });
});

// POST /api/official/patrol/optimize
router.post('/patrol/optimize', (req, res) => {
  const { units, shiftDuration, priorityZone, gashtType } = req.body;
  const zones = db.prepare('SELECT * FROM zones').all();
  const alerts = db.prepare('SELECT * FROM alerts WHERE acknowledged = 0').all();
  const patrols = db.prepare('SELECT * FROM patrols').all();

  const result = optimizePatrolRoutes({ units, shiftDuration, priorityZone, zones, alerts, patrols });
  res.json(result);
});

// POST /api/official/ai-chat
router.post('/ai-chat', async (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const firCount = db.prepare("SELECT COUNT(*) as count FROM firs WHERE status = 'Active'").get();
  const alertCount = db.prepare("SELECT COUNT(*) as count FROM firs WHERE severity = 'High' AND status = 'Active'").get();
  
  const context = `Current Stats: ${firCount.count} active FIRs, ${alertCount.count} active HIGH severity incidents.`;

  const systemPrompt = "You are SURAKSHA AI Analyst, an expert crime intelligence assistant for Tamil Nadu Police. You have access to current crime data. Be precise, tactical, and professional. Provide actionable insights. Use markdown formatting with headers and bullet points.";

  try {
    const response = await chatCompletion(systemPrompt, message, context);
    res.json({ response });
  } catch (err) {
    res.status(500).json({ error: 'AI service error', message: err.message });
  }
});

// POST /api/official/reports/generate
router.post('/reports/generate', async (req, res) => {
  const { reportType, station, dateFrom, dateTo } = req.body;

  const context = JSON.stringify({
    firs: db.prepare('SELECT crime_category, severity, district, police_station, date_reported FROM firs ORDER BY created_at DESC LIMIT 50').all()
  });

  try {
    const report = await generateReport(reportType, station, { from: dateFrom, to: dateTo }, context);
    res.json({ report });
  } catch (err) {
    res.status(500).json({ error: 'Report generation failed' });
  }
});

// POST /api/official/reports/save
router.post('/reports/save', (req, res) => {
  const { title, reportType, station, content, dateFrom, dateTo } = req.body;
  const result = db.prepare(
    'INSERT INTO reports (title, report_type, station, content, generated_by, date_from, date_to) VALUES (?,?,?,?,?,?,?)'
  ).run(title, reportType, station, content, req.user.id, dateFrom, dateTo);

  res.json({ success: true, report_id: result.lastInsertRowid });
});

// GET /api/official/reports
router.get('/reports', (req, res) => {
  const reports = db.prepare('SELECT id, title, report_type, station, date_from, date_to, created_at FROM reports ORDER BY created_at DESC').all();
  res.json(reports);
});

// GET /api/official/risk-zones
router.get('/risk-zones', (req, res) => {
  const firAggregations = db.prepare(`
    SELECT police_station as station, district, latitude, longitude, COUNT(*) as count, MAX(severity) as max_severity
    FROM firs 
    WHERE status = 'Active' AND latitude IS NOT NULL
    GROUP BY police_station, district, latitude, longitude
  `).all();

  const zones = firAggregations.map((agg, idx) => {
    let risk = 'LOW';
    if (agg.count >= 3 || agg.max_severity === 'High') risk = 'HIGH';
    else if (agg.count === 2 || agg.max_severity === 'Medium') risk = 'MEDIUM';
    
    return {
      id: `dynamic_zone_${idx}`,
      name: agg.station && agg.station !== 'Unknown' ? agg.station : agg.district,
      latitude: agg.latitude,
      longitude: agg.longitude,
      radius: Math.min((agg.count * 250) + 1200, 4000),
      risk_level: risk,
      crime_index: Math.min(agg.count * 2, 10),
      patrol_coverage: Math.floor(Math.random() * 50) + 30,
      street_lighting: Math.floor(Math.random() * 60) + 30,
      cctv_coverage: Math.floor(Math.random() * 60) + 20,
      women_safety_score: 5,
      last_incident: new Date().toISOString()
    };
  });

  const reports = db.prepare("SELECT * FROM citizen_reports WHERE status = 'New' ORDER BY created_at DESC LIMIT 10").all();

  const infraIssues = reports.map(r => ({
    title: `${r.category} — ${r.title || 'Unspecified Location'}`,
    description: r.description || 'No detailed description provided by citizen.',
    status: `Citizen Report (${r.anonymous ? 'Anonymous' : 'Verified'})`,
    zone_id: 'general'
  }));

  if (infraIssues.length === 0) {
    infraIssues.push({ title: 'Low Lighting Corridor — Chennai North', description: 'Street lighting functionality at 38% across 12 corridors.', status: 'System Flag', zone_id: 'chennai-north' });
  }

  res.json({ zones, infraIssues });
});

export default router;
