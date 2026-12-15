const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
let db;

const client = new MongoClient(process.env.MONGODB_URI);
client.connect().then(() => {
  db = client.db('afterschool');
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('Server running on port ' + port));
});
