const express = require('express');
const Database = require('better-sqlite3');

const app = express();
const PORT = 3000;

app.use(express.static('public'));
app.use(express.json());

// board.db 파일을 연다 (없으면 새로 만들어진다)
const db = new Database('board.db');

// posts 테이블이 없으면 새로 만든다
db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    content TEXT,
    likes INTEGER DEFAULT 0
  )
`);

// 처음 실행이라 글이 하나도 없으면, 기본 글 3개를 넣어둔다
const countRow = db.prepare('SELECT COUNT(*) AS count FROM posts').get();
if (countRow.count === 0) {
  const insert = db.prepare('INSERT INTO posts (title, author, content, likes) VALUES (?, ?, ?, ?)');
  insert.run('오늘부터 코딩 시작합니다 화이팅', '민지', '드디어 마음먹고 시작했어요. 같이 화이팅해요!', 3);
  insert.run('첫 게시판 화면 완성!', '현우', 'HTML이랑 CSS만으로 이런 게 되는구나 신기하네요.', 7);
  insert.run('HTML CSS 질문 있어요', '서연', 'flex랑 grid 차이가 정확히 뭔가요?', 1);
}

// 글 목록 가져오기 (최신 글이 위로 오도록 id 역순 정렬)
app.get('/api/posts', function (req, res) {
  const posts = db.prepare('SELECT * FROM posts ORDER BY id DESC').all();
  res.json(posts);
});

// 새 글 작성하기
app.post('/api/posts', function (req, res) {
  const insert = db.prepare('INSERT INTO posts (title, author, content, likes) VALUES (?, ?, ?, 0)');
  const result = insert.run(req.body.title, req.body.author, req.body.content);

  const newPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid);
  res.json(newPost);
});

// 좋아요 토글하기
app.post('/api/posts/:id/like', function (req, res) {
  const id = Number(req.params.id);

  if (req.body.liked) {
    db.prepare('UPDATE posts SET likes = likes + 1 WHERE id = ?').run(id);
  } else {
    db.prepare('UPDATE posts SET likes = likes - 1 WHERE id = ?').run(id);
  }

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);

  if (!post) {
    res.status(404).json({ error: '글을 찾을 수 없어요' });
    return;
  }

  res.json(post);
});

// 글 삭제하기
app.delete('/api/posts/:id', function (req, res) {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM posts WHERE id = ?').run(id);
  res.json({ success: true });
});

app.listen(PORT, function () {
  console.log('서버 실행 중: http://localhost:' + PORT);
});