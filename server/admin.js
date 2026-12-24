const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const db = require('../db/database');

const router = express.Router();
const form = express.urlencoded({ extended: false });
const sessions = new Map();
const cats = ['Bridal Silk', 'Wedding', 'Festive', 'Party Wear'];
const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'public', 'images'),
    filename: (req, file, cb) => cb(null, 'saree-' + Date.now() + types[file.mimetype])
  }),
  fileFilter: (req, file, cb) => cb(null, Boolean(types[file.mimetype])),
  limits: { fileSize: 15 * 1024 * 1024 }
});

// ---------- Passwords ----------
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(password, salt, 32).toString('hex');
}
function checkPassword(password, stored) {
  const salt = stored.split(':')[0];
  return crypto.timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}

// ---------- Show password (encrypted in database) ----------
const fs = require('fs');
const keyFile = path.join(__dirname, '.secret');
if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32).toString('hex'));
const key = Buffer.from(fs.readFileSync(keyFile, 'utf8').trim(), 'hex');
function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64');
}
function decrypt(value) {
  try {
    const b = Buffer.from(value, 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch { return ''; }
}

// ---------- Tables + first admin ----------
async function setup() {
  await db.query(`CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'staff')`);
  await db.query(`CREATE TABLE IF NOT EXISTS sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    saree_title VARCHAR(150) NOT NULL,
    quantity INT NOT NULL,
    amount INT NOT NULL,
    sold_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
  await db.query('ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_enc VARCHAR(500)');
  const [rows] = await db.query('SELECT id FROM admin_users LIMIT 1');
  if (!rows.length && process.env.ADMIN_PASSWORD) {
    await db.query('INSERT INTO admin_users (username, password_hash, role) VALUES (?,?,?)',
      ['admin', hashPassword(process.env.ADMIN_PASSWORD), 'admin']);
  }
}
setup().catch((e) => console.error('Admin setup error:', e.message));

// ---------- Helpers ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const token = (req) => (/(?:^|;\s*)kk_session=([a-f0-9]+)/.exec(req.headers.cookie || '') || [])[1];

function auth(req, res, next) {
  req.user = sessions.get(token(req));
  if (!req.user) return res.redirect('/admin/login');
  next();
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).send('Only admin can open this page');
  next();
}

// ---------- Layout ----------
const css = `
*{box-sizing:border-box} body{margin:0;font-family:Arial,sans-serif;background:#f7f4ee;color:#222}
.side{position:fixed;top:0;bottom:0;left:0;width:220px;background:#2b2126;color:#fff;padding:24px 16px}
.side h1{font-size:18px;letter-spacing:2px;margin:0 0 28px}
.side a{display:block;color:#ddd;text-decoration:none;padding:12px;border-radius:6px;margin-bottom:4px}
.side a.on,.side a:hover{background:#8a1c3a;color:#fff}
.main{margin-left:220px;padding:32px}
.card{background:#fff;border-radius:10px;padding:24px;margin-bottom:24px;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
label{display:block;font-size:13px;font-weight:bold;margin-bottom:6px}
input,select{width:100%;padding:10px;border:1px solid #ccc;border-radius:6px;font-size:15px}
.actions{display:flex;gap:8px}
.btn{background:#444;color:#fff;text-decoration:none;border-radius:6px;padding:10px 20px}
button{background:#8a1c3a;color:#fff;border:0;border-radius:6px;padding:10px 20px;font-size:15px;cursor:pointer}
table{width:100%;border-collapse:collapse} th,td{text-align:left;padding:10px;border-bottom:1px solid #eee}
td img{width:50px;height:60px;object-fit:cover;border-radius:4px}
.msg{background:#e7f5e9;padding:12px;border-radius:6px;margin-bottom:16px}
.login{max-width:360px;margin:80px auto}
@media(max-width:700px){.side{position:static;width:auto}.main{margin:0;padding:16px}.card{overflow-x:auto}}`;

const html = (body) => `<!DOCTYPE html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kalyana Kanchi Admin</title><style>${css}</style>${body}`;

function panel(req, active, content) {
  const link = (key, label) =>
    `<a class="${active === key ? 'on' : ''}" href="/admin/${key}">${label}</a>`;
  const msg = req.query.msg ? `<div class="msg">${esc(req.query.msg)}</div>` : '';
  return html(`<aside class="side">
    <h1>KALYANA KANCHI</h1>
    ${link('sarees', 'Sarees')}${link('sales', 'Sales')}
    ${req.user.role === 'admin' ? link('logins', 'Logins') : ''}
    <form method="post" action="/admin/logout"><p>${esc(req.user.username)}</p><button>Logout</button></form>
  </aside><main class="main">${msg}${content}</main>`);
}
const go = (res, page, msg) => res.redirect(`/admin/${page}?msg=${encodeURIComponent(msg)}`);

// ---------- Login / Logout ----------
const loginPage = (error = '') => html(`<form class="card login" method="post" action="/admin/login">
  <h2>Admin Login</h2><p style="color:#b00">${esc(error)}</p>
  <p><label>Username</label><input name="username" required></p>
  <p><label>Password</label><input name="password" type="password" required></p>
  <button>Login</button></form>`);

router.get('/admin/login', (req, res) => res.send(loginPage()));

const fails = new Map(); // 5 wrong tries = 15 minute lock

router.post('/admin/login', form, wrap(async (req, res) => {
  const { username = '', password = '' } = req.body;
  const name = String(username).trim().toLowerCase();
  let f = fails.get(name);
  if (f && Date.now() - f.time > 15 * 60 * 1000) f = null;
  if (f && f.count >= 5) return res.status(429).send(loginPage('Too many wrong tries. Try after 15 minutes'));
  const [rows] = await db.query('SELECT * FROM admin_users WHERE username = ?', [username]);
  const user = rows[0];
  if (!user || !checkPassword(String(password), user.password_hash)) {
    fails.set(name, { count: (f ? f.count : 0) + 1, time: Date.now() });
    return res.status(401).send(loginPage('Wrong username or password'));
  }
  await db.query('UPDATE admin_users SET password_enc = ? WHERE id = ?', [encrypt(String(password)), user.id]);
  fails.delete(name);
  const id = crypto.randomBytes(32).toString('hex');
  sessions.set(id, { id: user.id, username: user.username, role: user.role });
  res.cookie('kk_session', id, { httpOnly: true, sameSite: 'strict', maxAge: 8 * 3600 * 1000 });
  res.redirect('/admin/sarees');
}));

router.post('/admin/logout', (req, res) => {
  sessions.delete(token(req));
  res.clearCookie('kk_session');
  res.redirect('/admin/login');
});

router.get('/admin', auth, (req, res) => res.redirect('/admin/sarees'));

// ---------- Sarees ----------
router.get('/admin/sarees', auth, wrap(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM sarees ORDER BY id DESC');
  const edit = req.user.role === 'admin' ? rows.find((s) => s.id === Number(req.query.edit)) : null;
  const e = edit || {};
  res.send(panel(req, 'sarees', `<h2>Sarees</h2>
  <form class="card" method="post" action="/admin/sarees" enctype="multipart/form-data">
    <h3>${edit ? 'Edit Saree' : 'Add Saree'}</h3>
    ${edit ? `<input type="hidden" name="id" value="${e.id}">` : ''}
    <div class="grid">
      <div><label>Name</label><input name="title" value="${esc(e.title)}" required></div>
      <div><label>Category</label><select name="category">${cats.map((c) => `<option ${c === e.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label>Fabric</label><input name="fabric" value="${esc(e.fabric)}" required></div>
      <div><label>Price (₹)</label><input name="price" type="number" min="1" value="${esc(e.price)}" required></div>
      <div><label>${edit ? 'New photo (optional)' : 'Photo (max 15 MB)'}</label><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" ${edit ? '' : 'required'}></div>
    </div><p><button>${edit ? 'Update Saree' : 'Add Saree'}</button>
    ${edit ? '<a href="/admin/sarees">Cancel</a>' : ''}</p>
  </form>
  <div class="card"><table><tr><th>Photo</th><th>Name</th><th>Category</th><th>Price</th><th>Actions</th></tr>
  ${rows.map((s) => `<tr><td><img src="${esc(s.image_url)}" alt=""></td><td>${esc(s.title)}</td>
    <td>${esc(s.category)}</td><td>${rupees(s.price)}</td>
    <td>${req.user.role === 'admin' ? `<div class="actions"><a class="btn" href="/admin/sarees?edit=${s.id}">Edit</a>
    <form method="post" action="/admin/sarees/delete" onsubmit="return confirm('Delete this saree?')">
    <input type="hidden" name="id" value="${s.id}"><button>Delete</button></form></div>` : '-'}</td></tr>`).join('')}
  </table></div>`));
}));

router.post('/admin/sarees', auth, upload.single('photo'), wrap(async (req, res) => {
  const { title, category, fabric, price } = req.body;
  const id = Number(req.body.id);
  if (id && req.user.role !== 'admin') return res.status(403).send('Only admin can edit');
  if ((!id && !req.file) || !title || !cats.includes(category) || !(Number(price) > 0)) {
    return go(res, 'sarees', 'Please check the details and photo');
  }
  const image = req.file ? '/images/' + req.file.filename : null;
  if (id) {
    await db.query('UPDATE sarees SET title=?, category=?, fabric=?, price=?, image_url=COALESCE(?, image_url) WHERE id=?',
      [title, category, fabric, price, image, id]);
    return go(res, 'sarees', 'Saree updated');
  }
  await db.query('INSERT INTO sarees (title, category, fabric, price, image_url) VALUES (?,?,?,?,?)',
    [title, category, fabric, price, image]);
  go(res, 'sarees', 'Saree added');
}));

router.post('/admin/sarees/delete', auth, adminOnly, form, wrap(async (req, res) => {
  await db.query('DELETE FROM sarees WHERE id = ?', [req.body.id]);
  go(res, 'sarees', 'Saree deleted');
}));

// ---------- Sales ----------
router.get('/admin/sales', auth, wrap(async (req, res) => {
  const [sarees] = await db.query('SELECT id, title, price FROM sarees ORDER BY title');
  const [sales] = await db.query('SELECT * FROM sales ORDER BY id DESC LIMIT 100');
  const [[sum]] = await db.query('SELECT COALESCE(SUM(amount),0) AS total FROM sales');
  res.send(panel(req, 'sales', `<h2>Sales</h2>
  <form class="card" method="post">
    <h3>Add Sale</h3>
    <div class="grid">
      <div><label>Saree</label><select name="saree_id">${sarees.map((s) =>
        `<option value="${s.id}">${esc(s.title)} - ${rupees(s.price)}</option>`).join('')}</select></div>
      <div><label>Quantity</label><input name="quantity" type="number" min="1" value="1" required></div>
    </div><p><button>Add Sale</button></p>
  </form>
  <div class="card"><h3>Total Sales: ${rupees(sum.total)}</h3>
  <table><tr><th>Date</th><th>Saree</th><th>Qty</th><th>Amount</th><th>Sold by</th></tr>
  ${sales.map((s) => `<tr><td>${new Date(s.created_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
    <td>${esc(s.saree_title)}</td><td>${s.quantity}</td><td>${rupees(s.amount)}</td><td>${esc(s.sold_by)}</td></tr>`).join('')}
  </table></div>`));
}));

router.post('/admin/sales', auth, form, wrap(async (req, res) => {
  const quantity = Number(req.body.quantity);
  const [rows] = await db.query('SELECT title, price FROM sarees WHERE id = ?', [req.body.saree_id]);
  if (!rows.length || !Number.isInteger(quantity) || quantity < 1) {
    return go(res, 'sales', 'Please check the details');
  }
  await db.query('INSERT INTO sales (saree_title, quantity, amount, sold_by) VALUES (?,?,?,?)',
    [rows[0].title, quantity, Math.round(rows[0].price * quantity), req.user.username]);
  go(res, 'sales', 'Sale added');
}));

// ---------- Logins (admin only) ----------
router.get('/admin/logins', auth, adminOnly, wrap(async (req, res) => {
  const [users] = await db.query('SELECT id, username, role, password_enc FROM admin_users ORDER BY id');
  const edit = users.find((u) => u.id === Number(req.query.edit));
  const u0 = edit || {};
  const pass = (u) => (u.password_enc ? decrypt(u.password_enc) : '');
  res.set('Cache-Control', 'no-store');
  res.send(panel(req, 'logins', `<h2>Logins</h2>
  <form class="card" method="post" action="/admin/logins">
    <h3>${edit ? 'Edit Login' : 'Add Login'}</h3>
    ${edit ? `<input type="hidden" name="id" value="${u0.id}">` : ''}
    <div class="grid">
      <div><label>Username</label><input name="username" maxlength="50" value="${esc(u0.username)}" required></div>
      <div><label>Password (4 digits)</label><input name="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" title="Enter 4 digits" autocomplete="off" value="${esc(edit ? pass(edit) : '')}" ${edit ? '' : 'required'}></div>
      <div><label>Role</label><select name="role">
        <option value="staff">Staff</option>
        <option value="admin" ${u0.role === 'admin' ? 'selected' : ''}>Admin</option></select></div>
    </div><p><button>${edit ? 'Update Login' : 'Add Login'}</button>
    ${edit ? '<a href="/admin/logins">Cancel</a>' : ''}</p>
  </form>
  <div class="card"><table><tr><th>Username</th><th>Password</th><th>Role</th><th>Actions</th></tr>
  ${users.map((u) => `<tr><td>${esc(u.username)}</td><td>${esc(pass(u)) || 'Login once to see'}</td><td>${esc(u.role)}</td>
    <td><div class="actions"><a class="btn" href="/admin/logins?edit=${u.id}">Edit</a>
    ${u.id === req.user.id ? '' : `<form method="post" action="/admin/logins/delete" onsubmit="return confirm('Delete this login?')">
    <input type="hidden" name="id" value="${u.id}"><button>Delete</button></form>`}</div></td></tr>`).join('')}
  </table></div>`));
}));

router.post('/admin/logins', auth, adminOnly, form, wrap(async (req, res) => {
  const id = Number(req.body.id);
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  let role = req.body.role === 'admin' ? 'admin' : 'staff';
  if (id === req.user.id) role = 'admin';
  if (!username || ((!id || password) && !/^[0-9]{4}$/.test(password))) {
    return go(res, 'logins', 'Password must be 4 digits');
  }
  try {
    if (id) {
      await db.query('UPDATE admin_users SET username=?, role=? WHERE id=?', [username, role, id]);
      if (password) {
        await db.query('UPDATE admin_users SET password_hash=?, password_enc=? WHERE id=?',
          [hashPassword(password), encrypt(password), id]);
      }
    } else {
      await db.query('INSERT INTO admin_users (username, password_hash, role, password_enc) VALUES (?,?,?,?)',
        [username, hashPassword(password), role, encrypt(password)]);
    }
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return go(res, 'logins', 'Username already exists');
    throw e;
  }
  if (id === req.user.id) req.user.username = username;
  else if (id) for (const [key, user] of sessions) if (user.id === id) sessions.delete(key);
  go(res, 'logins', id ? 'Login updated' : 'Login added');
}));

router.post('/admin/logins/delete', auth, adminOnly, form, wrap(async (req, res) => {
  const id = Number(req.body.id);
  if (id !== req.user.id) {
    await db.query('DELETE FROM admin_users WHERE id = ?', [id]);
    for (const [key, user] of sessions) if (user.id === id) sessions.delete(key);
  }
  go(res, 'logins', 'Login deleted');
}));

module.exports = router;