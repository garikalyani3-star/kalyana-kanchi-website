const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('../db/database');

const app = express();
const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, '../public');

app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/sarees', (req, res) => {
  res.sendFile(path.join(publicDir, 'sarees.html'));
});

app.post('/api/enter', async (req, res) => {
  const mobile = String(req.body.mobile_number || '').replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
  }

  try {
    await db.execute(
      `INSERT INTO visitors (mobile_number) VALUES (?)
       ON DUPLICATE KEY UPDATE created_at = CURRENT_TIMESTAMP`,
      [mobile]
    );
    return res.json({ success: true, mobile_number: mobile });
  } catch (err) {
    return res.status(500).json({ error: 'Database error while saving mobile number.' });
  }
});

app.get('/api/sarees', async (req, res) => {
  const category = req.query.category;
  try {
    const [rows] =
      category && category !== 'All'
        ? await db.execute('SELECT * FROM sarees WHERE category = ? ORDER BY id DESC', [category])
        : await db.execute('SELECT * FROM sarees ORDER BY id DESC');
    return res.json({ sarees: rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load sarees.' });
  }
});

app.post('/api/contact', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const mobile = String(req.body.mobile_number || '').replace(/\D/g, '');
  const message = String(req.body.message || '').trim();

  if (!name || !message || !/^[6-9]\d{9}$/.test(mobile)) {
    return res.status(400).json({ error: 'Name, valid 10-digit mobile number, and message are required.' });
  }

  try {
    const [result] = await db.execute(
      'INSERT INTO inquiries (name, mobile_number, message) VALUES (?, ?, ?)',
      [name, mobile, message]
    );
    return res.json({ success: true, id: result.insertId });
  } catch (err) {
    return res.status(500).json({ error: 'Could not save enquiry.' });
  }
});

app.get('/api/admin/summary', async (req, res) => {
  try {
    const [visitors] = await db.execute(
      'SELECT id, mobile_number, created_at FROM visitors ORDER BY id DESC LIMIT 50'
    );
    const [inquiries] = await db.execute(
      'SELECT id, name, mobile_number, message, created_at FROM inquiries ORDER BY id DESC LIMIT 50'
    );
    return res.json({ visitors, inquiries });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to read summary.' });
  }
});
 app.use(require('./admin'));
 
app.listen(PORT, () => {
  console.log(`Kalyana Kanchi server running on http://localhost:${PORT}`);
});