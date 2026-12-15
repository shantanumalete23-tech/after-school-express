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

// Static file middleware, followed by the error for a missing image
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/images', (req, res) => res.status(404).json({ error: 'Image file does not exist' }));

app.get('/lessons', async (req, res) => {
  res.json(await db.collection('lesson').find().toArray());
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
