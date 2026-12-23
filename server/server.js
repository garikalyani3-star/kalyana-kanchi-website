const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mobile number submit -> save to DB & unlock catalog
app.post('/api/enter', (req, res) => {
  const rawMobile = (req.body.mobile_number || '').replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(rawMobile)) {
    return res.status(400).json({ error: 'Valid 10-digit Indian mobile number enter cheyandi.' });
  }

  db.run(
    `INSERT INTO visitors (mobile_number) VALUES (?)
     ON CONFLICT(mobile_number) DO UPDATE SET created_at = CURRENT_TIMESTAMP`,
    [rawMobile],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Database error occurred.' });
      }
      res.json({ success: true, mobile_number: rawMobile });
    }
  );
});

// Get ladies wear sarees catalog
app.get('/api/sarees', (req, res) => {
  const category = req.query.category;
  const sql = category && category !== 'All'
    ? 'SELECT * FROM sarees WHERE category = ? ORDER BY id DESC'
    : 'SELECT * FROM sarees ORDER BY id DESC';
  const params = category && category !== 'All' ? [category] : [];

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to load sarees.' });
    res.json({ sarees: rows });
  });
});

// Contact Us inquiry save
app.post('/api/contact', (req, res) => {
  const { name, mobile_number, message } = req.body;
  const cleanMobile = (mobile_number || '').replace(/\D/g, '');

  if (!name || !message || !/^[6-9]\d{9}$/.test(cleanMobile)) {
    return res.status(400).json({ error: 'Name, valid 10-digit mobile, and message avasaram.' });
  }

  db.run(
    'INSERT INTO inquiries (name, mobile_number, message) VALUES (?, ?, ?)',
    [name.trim(), cleanMobile, message.trim()],
    function (err) {
      if (err) return res.status(500).json({ error: 'Could not save inquiry.' });
      res.json({ success: true, id: this.lastID });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Kalyana Kanchi server running on http://localhost:${PORT}`);
});