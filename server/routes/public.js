import { Router } from 'express';
import db from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';
import { chatCompletion } from '../services/groqService.js';
import { upload } from '../middleware/upload.js';

const router = Router();
router.use(authenticateToken);
router.use(requireRole('public'));

// POST /api/public/report-incident
router.post('/report-incident', upload.single('evidence_file'), (req, res) => {
  const { category, title, description, latitude, longitude, anonymous } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  if (!category) {
    return res.status(400).json({ error: 'Category is required' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO citizen_reports (category, title, description, image_url, latitude, longitude, anonymous) VALUES (?,?,?,?,?,?,?)'
    ).run(category, title || null, description || null, imageUrl, latitude ? parseFloat(latitude) : null, longitude ? parseFloat(longitude) : null, anonymous === 'true' || anonymous === true ? 1 : 0);

    if (req.app.get('io')) {
      req.app.get('io').emit('citizen_report_added', { id: result.lastInsertRowid, category });
    }

    res.json({ success: true, report_id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

// POST /api/public/ai-chat
router.post('/ai-chat', async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const systemPrompt = `You are a friendly, helpful public safety assistant for Tamil Nadu Police's SURAKSHA AI system. 
Help citizens report crimes, provide safety tips, find nearest police stations, and answer general questions. 
Be empathetic, clear, and supportive. Use markdown formatting.
If someone reports an emergency, immediately provide emergency numbers: 
- 100 (Police)
- 108 (Ambulance) 
- 1091 (Women Helpline)
- 112 (Unified Emergency)
Do not share internal police operational data, zone risks, or patrol information.
Always be respectful and assure citizens that their safety is the top priority.`;

  try {
    const response = await chatCompletion(systemPrompt, message);
    res.json({ response });
  } catch (err) {
    res.status(500).json({ error: 'AI service error' });
  }
});

// POST /api/public/feedback
router.post('/feedback', (req, res) => {
  const { station, officer_id_ref, rating, comment, anonymous } = req.body;

  if (!rating || !station) {
    return res.status(400).json({ error: 'Station and rating are required' });
  }

  db.prepare(
    'INSERT INTO feedback (station, officer_id_ref, rating, comment, anonymous, submitted_by) VALUES (?,?,?,?,?,?)'
  ).run(station, officer_id_ref || null, rating, comment || null, anonymous ? 1 : 0, req.user.id);

  res.json({ success: true, message: 'Thank you. Your feedback helps improve policing services.' });
});

// GET /api/public/advisories
router.get('/advisories', (req, res) => {
  const advisories = db.prepare('SELECT * FROM advisories WHERE active = 1 ORDER BY created_at DESC LIMIT 5').all();
  res.json(advisories);
});

export default router;
