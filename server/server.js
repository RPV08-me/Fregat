require('dotenv').config();
const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.set('trust proxy', 1);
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

app.post('/api/orders', async (req, res) => {
  const {
    userId,
    serviceSlug,
    serviceName,
    itemType,
    complexity,
    quantity,
    totalPrice,
    customerSurname,
    customerPhone
  } = req.body || {};

  if (!serviceSlug || !itemType || !customerSurname || !customerPhone) {
    return res.status(400).json({ error: 'Заполните обязательные поля заказа' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO orders
         (user_id, service_slug, service_name, item_type, complexity,
          quantity, total_price, status, customer_surname, customer_phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'sent', $8, $9)
       RETURNING *`,
      [
        userId || null,
        serviceSlug,
        serviceName,
        itemType,
        complexity || 'low',
        Number(quantity) || 1,
        Number(totalPrice) || 0,
        customerSurname,
        customerPhone
      ]
    );
    res.status(201).json({ order: result.rows[0] });
  } catch (err) {
    console.error('Ошибка POST /api/orders:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/register', async (req, res) => {
  const { surname, name, patronymic, email, phone, password } = req.body || {};

  if (!surname || !name || !email || !phone || !password) {
    return res.status(400).json({ error: 'Заполните все обязательные поля' });
  }

  const trimmedSurname = String(surname).trim();
  const trimmedName = String(name).trim();
  const trimmedPatronymic = patronymic ? String(patronymic).trim() : null;
  const trimmedEmail = String(email).trim().toLowerCase();
  const trimmedPhone = String(phone).trim();
  const rawPassword = String(password);

  if (rawPassword.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' });
  }

  try {
    const exists = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [trimmedEmail]
    );
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'Пользователь с такой почтой уже существует' });
    }
    const hash = await bcrypt.hash(rawPassword, 10);
const result = await pool.query(
      `INSERT INTO users (surname, name, patronymic, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, surname, name, patronymic, email, phone, role`,
      [trimmedSurname, trimmedName, trimmedPatronymic, trimmedEmail, trimmedPhone, hash]
    );

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    console.error('Ошибка POST /api/register:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Введите почту и пароль' });
  }

  const trimmedEmail = String(email).trim().toLowerCase();

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [trimmedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверная почта или пароль' });
    }

    const user = result.rows[0];

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Неверная почта или пароль' });
    }

     res.json({
      user: {
        id: user.id,
        surname: user.surname,
        name: user.name,
        patronymic: user.patronymic,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Ошибка POST /api/login:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/account/:userId', async (req, res) => {
  const { userId } = req.params;

  if (!userId || isNaN(Number(userId))) {
    return res.status(400).json({ error: 'Некорректный ID пользователя' });
  }

  try {
    const userResult = await pool.query(
      'SELECT id, surname, name, patronymic, email, phone, role FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const ordersResult = await pool.query(
      `SELECT id, service_slug, service_name, item_type, complexity,
              quantity, total_price, status, created_at
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    const statsResult = await pool.query(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE status = 'sent')     AS sent,
         COUNT(*) FILTER (WHERE status = 'progress') AS progress,
         COUNT(*) FILTER (WHERE status = 'done')     AS done
       FROM orders
       WHERE user_id = $1`,
      [userId]
    );

    const stats = statsResult.rows[0];

    res.json({
      user: userResult.rows[0],
      orders: ordersResult.rows,
      stats: {
        total: Number(stats.total) || 0,
        sent: Number(stats.sent) || 0,
        progress: Number(stats.progress) || 0,
        done: Number(stats.done) || 0
      }
    });
  } catch (err) {
    console.error('Ошибка GET /api/account/:userId:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/admin/users', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, surname, name, patronymic, email, phone, role FROM users ORDER BY id'
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error('Ошибка GET /api/admin/users:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/admin/users', async (req, res) => {
  const { surname, name, patronymic, email, phone } = req.body || {};

  if (!surname || !name || !email || !phone) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const exists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'Пользователь с такой почтой уже существует' });
    }
    const tempHash = await bcrypt.hash('changeme123', 10);

    const result = await pool.query(
      `INSERT INTO users (surname, name, patronymic, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, surname, name, patronymic, email, phone, role`,
      [surname.trim(), name.trim(), patronymic ? patronymic.trim() : null, email.trim(), phone.trim(), tempHash]
    );

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    console.error('Ошибка POST /api/admin/users:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/admin/users/:id', async (req, res) => {
  const { id } = req.params;
  if (!id || isNaN(Number(id))) {
    return res.status(400).json({ error: 'Некорректный ID' });
  }

  try {
    const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка DELETE /api/admin/users/:id:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/admin/orders', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.id, o.service_slug, o.service_name, o.item_type,
              o.complexity, o.quantity, o.total_price, o.status,
              o.customer_surname, o.customer_phone, o.created_at,
              u.email AS user_email
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    );
    res.json({ orders: result.rows });
  } catch (err) {
    console.error('Ошибка GET /api/admin/orders:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.patch('/api/admin/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!['sent', 'progress', 'done'].includes(status)) {
    return res.status(400).json({ error: 'Недопустимый статус' });
  }

  try {
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    res.json({ order: result.rows[0] });
  } catch (err) {
    console.error('Ошибка PATCH /api/admin/orders/:id/status:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});