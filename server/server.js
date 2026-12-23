require('dotenv').config();
const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const cors = require('cors');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3050;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.redirect('/html/main.html');
});

app.use(express.static(path.join(__dirname, '..')));

app.get('/api/reviews', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, author, text, created_at
       FROM reviews
       WHERE is_visible = TRUE
       ORDER BY created_at DESC`
    );
    res.json({ reviews: result.rows });
  } catch (err) {
    console.error('Ошибка GET /api/reviews:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/reviews', async (req, res) => {
  const { author, text } = req.body || {};

  if (!author || !text) {
    return res.status(400).json({ error: 'Заполните ФИО и текст отзыва' });
  }

  const trimmedAuthor = String(author).trim();
  const trimmedText = String(text).trim();

  if (trimmedAuthor.length < 2) {
    return res.status(400).json({ error: 'Имя слишком короткое' });
  }
  if (trimmedText.length < 5) {
    return res.status(400).json({ error: 'Текст отзыва слишком короткий' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO reviews (author, text)
       VALUES ($1, $2)
       RETURNING id, author, text, created_at`,
      [trimmedAuthor, trimmedText]
    );
    res.status(201).json({ review: result.rows[0] });
  } catch (err) {
    console.error('Ошибка POST /api/reviews:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});