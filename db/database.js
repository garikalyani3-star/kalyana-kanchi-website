const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'kalyana_kanchi.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mobile_number TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      mobile_number TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sarees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      fabric TEXT NOT NULL,
      image_url TEXT NOT NULL
    )
  `);

  db.get('SELECT COUNT(*) AS count FROM sarees', (err, row) => {
    if (err) return console.error(err);
    if (row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO sarees (title, category, price, fabric, image_url)
        VALUES (?, ?, ?, ?, ?)
      `);

      const seedSarees = [
        ['Royal Kanchipuram Bridal Silk', 'Bridal Silk', 18500, 'Pure Mulberry Silk', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'],
        ['Temple Border Tissue Saree', 'Festive', 9200, 'Silk Tissue', 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=80'],
        ['Emerald Zari Pattu Saree', 'Wedding', 14800, 'Handloom Kanchi Silk', 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80'],
        ['Pastel Organza Floral Drape', 'Party Wear', 5400, 'Organza Silk', 'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?auto=format&fit=crop&w=800&q=80']
      ];

      seedSarees.forEach((s) => stmt.run(s));
      stmt.finalize();
    }
  });
});

module.exports = db;