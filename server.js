/**
 * CRUD API на Express + PostgreSQL
 * Работает локально и на Render.
 */

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'client')));

// Настройки подключения
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:12@localhost:5432/contacts_db',
  ssl: process.env.RENDER ? { rejectUnauthorized: false } : false
});

module.exports = pool;



// Создание таблицы при старте (если нет)
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contacts (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT
    );
  `);
  console.log('✅ Таблица contacts готова');
}

// --- API ---
// GET /v1/contact
app.get('/v1/contact', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM contacts ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при получении контактов' });
  }
});

// POST /v1/contact
app.post('/v1/contact', async (req, res) => {
  const { name, email, phone } = req.body;
  if (!name) return res.status(400).json({ error: 'Поле name обязательно' });

  try {
    const result = await pool.query(
      'INSERT INTO contacts (name, email, phone) VALUES ($1, $2, $3) RETURNING *',
      [name, email, phone]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при добавлении контакта' });
  }
});

// GET /v1/contact/:id
app.get('/v1/contact/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM contacts WHERE id=$1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Контакт не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка при поиске контакта' });
  }
});

// PUT /v1/contact/:id
app.put('/v1/contact/:id', async (req, res) => {
  const { name, email, phone } = req.body;
  try {
    const result = await pool.query(
      'UPDATE contacts SET name=$1, email=$2, phone=$3 WHERE id=$4 RETURNING *',
      [name, email, phone, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Контакт не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка при обновлении контакта' });
  }
});

// DELETE /v1/contact/:id
app.delete('/v1/contact/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM contacts WHERE id=$1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Контакт не найден' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: 'Ошибка при удалении контакта' });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

// --- Запуск ---
const PORT = process.env.PORT || 8080;
initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});
