// Run ONCE to fill the database (it clears lessons and teachers first)
const { MongoClient } = require('mongodb');

const rows = [
  ['Maths', 'Hendon', 100], ['English', 'Colindale', 80], ['Science', 'Brent Cross', 90],
  ['Art', 'Golders Green', 95], ['Music', 'Harrow', 110], ['Drama', 'Wembley', 85],
  ['Coding', 'Hendon', 120], ['Football', 'Edgware', 70], ['Chess', 'Harrow', 60],
  ['Dance', 'Kingsbury', 75]
];

async function seed() {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db('afterschool');
  await db.collection('lesson').deleteMany({});
  await db.collection('teacher').deleteMany({});
  const lessons = rows.map(([topic, location, price]) =>
    ({ topic, location, price, space: 5, image: topic.toLowerCase() + '.svg' }));
  const result = await db.collection('lesson').insertMany(lessons);
  const ids = Object.values(result.insertedIds);
  await db.collection('teacher').insertMany([
    { firstName: 'Sara', lastName: 'Khan', lessonIds: [ids[0], ids[2], ids[6]] },
    { firstName: 'James', lastName: 'Cole', lessonIds: [ids[1], ids[5], ids[8]] },
    { firstName: 'Maria', lastName: 'Lopez', lessonIds: [ids[3], ids[4], ids[7], ids[9]] }
  ]);
  console.log('Database seeded');
  await client.close();
}
seed();
