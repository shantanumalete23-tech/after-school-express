const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
let db;

// Logger middleware: prints every request and the status sent back
app.use((req, res, next) => {
  res.on('finish', () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode}`);
  });
  next();
});

// CORS: lets the GitHub Pages site call this server
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json());

// Static file middleware, followed by the error for a missing image
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/images', (req, res) => res.status(404).json({ error: 'Image file does not exist' }));

app.get('/lessons', async (req, res) => {
  res.json(await db.collection('lesson').find().toArray());
});

app.get('/search', async (req, res) => {
  // escape special characters so the text is searched literally
  const text = String(req.query.q || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = { $regex: text, $options: 'i' };
  const results = await db.collection('lesson').aggregate([
    // numbers are turned into strings so they can be searched
    { $addFields: { priceText: { $toString: '$price' }, spaceText: { $toString: '$space' } } },
    { $match: { $or: [{ topic: match }, { location: match }, { priceText: match }, { spaceText: match }] } },
    { $project: { priceText: 0, spaceText: 0 } }
  ]).toArray();
  res.json(results);
});

app.post('/orders', async (req, res) => {
  const { name, phone, lessonIDs, space, items } = req.body || {};
  if (typeof name !== 'string' || typeof phone !== 'string' ||
      !/^[A-Za-z]+( [A-Za-z]+)*$/.test(name) || !/^[0-9]+$/.test(phone) ||
      !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Invalid order' });
  }
  const result = await db.collection('order').insertOne({ name, phone, lessonIDs, space, items });
  res.status(201).json({ insertedId: result.insertedId });
});

app.put('/lessons/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const changes = { ...req.body };
  delete changes._id; // MongoDB ids cannot be changed
  if (Object.keys(changes).length === 0) return res.status(400).json({ error: 'Nothing to update' });
  const result = await db.collection('lesson')
    .updateOne({ _id: new ObjectId(req.params.id) }, { $set: changes });
  if (result.matchedCount === 0) return res.status(404).json({ error: 'Lesson not found' });
  res.json({ updated: result.modifiedCount });
});

app.get('/teachers', async (req, res) => {
  res.json(await db.collection('teacher').find().toArray());
});

app.get('/teachers/:id/lessons', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const teacher = await db.collection('teacher').findOne({ _id: new ObjectId(req.params.id) });
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  res.json(await db.collection('lesson').find({ _id: { $in: teacher.lessonIds } }).toArray());
});

// Enrolment: add up the quantities ordered for one lesson
app.get('/enrolment/:lessonid', async (req, res) => {
  const id = req.params.lessonid;
  if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
  const result = await db.collection('order').aggregate([
    { $unwind: '$items' },
    { $match: { 'items.lessonID': id } },
    { $group: { _id: null, total: { $sum: '$items.quantity' } } }
  ]).toArray();
  res.json({ lessonID: id, enrolment: result.length ? result[0].total : 0 });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: 'Server error' });
});

const client = new MongoClient(process.env.MONGODB_URI);
client.connect().then(() => {
  db = client.db('afterschool');
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('Server running on port ' + port));
});
