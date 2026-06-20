require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));
app.use(express.json());

// Supabase(PostgreSQL) 데이터베이스에 연결한다
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// 서버 시작 시 posts 테이블이 없으면 만든다
async function setupDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      content TEXT,
      likes INTEGER DEFAULT 0
    )
  `);

  const countResult = await pool.query('SELECT COUNT(*) FROM posts');
  const count = Number(countResult.rows[0].count);

  if (count === 0) {
    await pool.query(
      'INSERT INTO posts (title, author, content, likes) VALUES ($1, $2, $3, $4)',
      ['오늘부터 코딩 시작합니다 화이팅', '민지', '드디어 마음먹고 시작했어요. 같이 화이팅해요!', 3]
    );
    await pool.query(
      'INSERT INTO posts (title, author, content, likes) VALUES ($1, $2, $3, $4)',
      ['첫 게시판 화면 완성!', '현우', 'HTML이랑 CSS만으로 이런 게 되는구나 신기하네요.', 7]
    );
    await pool.query(
      'INSERT INTO posts (title, author, content, likes) VALUES ($1, $2, $3, $4)',
      ['HTML CSS 질문 있어요', '서연', 'flex랑 grid 차이가 정확히 뭔가요?', 1]
    );
  }
}

app.get('/api/posts', async function (req, res) {
  const result = await pool.query('SELECT * FROM posts ORDER BY id DESC');
  res.json(result.rows);
});

app.post('/api/posts', async function (req, res) {
  const result = await pool.query(
    'INSERT INTO posts (title, author, content, likes) VALUES ($1, $2, $3, 0) RETURNING *',
    [req.body.title, req.body.author, req.body.content]
  );
  res.json(result.rows[0]);
});

app.post('/api/posts/:id/like', async function (req, res) {
  const id = Number(req.params.id);

  if (req.body.liked) {
    await pool.query('UPDATE posts SET likes = likes + 1 WHERE id = $1', [id]);
  } else {
    await pool.query('UPDATE posts SET likes = likes - 1 WHERE id = $1', [id]);
  }

  const result = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);

  if (result.rows.length === 0) {
    res.status(404).json({ error: '글을 찾을 수 없어요' });
    return;
  }

  res.json(result.rows[0]);
});

app.delete('/api/posts/:id', async function (req, res) {
  const id = Number(req.params.id);
  await pool.query('DELETE FROM posts WHERE id = $1', [id]);
  res.json({ success: true });
});

setupDatabase()
  .then(function () {
    app.listen(PORT, function () {
      console.log('서버 실행 중: http://localhost:' + PORT);
    });
  })
  .catch(function (error) {
    console.error('데이터베이스 연결 실패:', error.message);
  });