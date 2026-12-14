require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const methodOverride = require('method-override');
const path = require('path');
const Diary = require('./models/Diary');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));

// --- DB 연결 (서버리스 환경에서 재사용되도록 캐싱) ---
let connection;
async function connectDB() {
  if (!connection) connection = mongoose.connect(process.env.MONGODB_URI);
  return connection;
}
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// --- 일기 리스트 ---
app.get('/', async (req, res) => {
  const diaries = await Diary.find().sort({ date: -1 });
  res.render('index', { diaries });
});

// --- 일기 쓰기 (폼 / 저장) ---
app.get('/diaries/new', (req, res) => {
  res.render('new');
});
app.post('/diaries', async (req, res) => {
  const { title, content, date } = req.body;
  const diary = await Diary.create({ title, content, date: date || Date.now() });
  res.redirect(`/diaries/${diary._id}`);
});

// --- 일기 보기 ---
app.get('/diaries/:id', async (req, res) => {
  const diary = await Diary.findById(req.params.id);
  if (!diary) return res.status(404).send('일기를 찾을 수 없습니다.');
  res.render('show', { diary });
});

// --- 수정하기 (폼 / 저장) ---
app.get('/diaries/:id/edit', async (req, res) => {
  const diary = await Diary.findById(req.params.id);
  if (!diary) return res.status(404).send('일기를 찾을 수 없습니다.');
  res.render('edit', { diary });
});
app.put('/diaries/:id', async (req, res) => {
  const { title, content, date } = req.body;
  await Diary.findByIdAndUpdate(req.params.id, { title, content, date });
  res.redirect(`/diaries/${req.params.id}`);
});

// --- 삭제하기 ---
app.delete('/diaries/:id', async (req, res) => {
  await Diary.findByIdAndDelete(req.params.id);
  res.redirect('/');
});

// --- 에러 처리 ---
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('서버 오류가 발생했습니다.');
});

// 로컬에서만 서버를 직접 실행, Vercel에서는 app을 export
if (process.env.VERCEL) {
  module.exports = app;
} else {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}