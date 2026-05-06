const express = require('express');
const path = require('path');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let mechanics = [
  {
    id: 1,
    name: 'Matti Korjaamo',
    shop: 'PKS Autohuolto',
    city: 'Helsinki',
    specialty: 'Jarrut ja huollot',
    avgRating: 4.5,
    ratingCount: 2,
    lat: 60.1699,
    lng: 24.9384
  },
  {
    id: 2,
    name: 'Sara Diesel',
    shop: 'TurboFix',
    city: 'Espoo',
    specialty: 'Moottoriviat',
    avgRating: 4.0,
    ratingCount: 1,
    lat: 60.2055,
    lng: 24.6559
  },
  {
    id: 3,
    name: 'Ali Sähköauto',
    shop: 'EV Garage',
    city: 'Vantaa',
    specialty: 'Sähköautot',
    avgRating: 5.0,
    ratingCount: 1,
    lat: 60.2934,
    lng: 25.0378
  }
];

let reviews = [
  {
    id: 1,
    mechanicId: 1,
    author: 'Anonyymi',
    rating: 5,
    comment: 'Nopea ja selkeä palvelu.',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    mechanicId: 1,
    author: 'Käyttäjä123',
    rating: 4,
    comment: 'Hyvä huolto, hieman ruuhkaa.',
    createdAt: new Date().toISOString()
  },
  {
    id: 3,
    mechanicId: 2,
    author: 'Autoilija',
    rating: 4,
    comment: 'Vika löytyi nopeasti.',
    createdAt: new Date().toISOString()
  },
  {
    id: 4,
    mechanicId: 3,
    author: 'EV-fani',
    rating: 5,
    comment: 'Todella asiantunteva sähköautojen kanssa.',
    createdAt: new Date().toISOString()
  }
]; 


function recalculateRating(mechanicId) {
  const targetReviews = reviews.filter((review) => review.mechanicId === mechanicId);
  const mechanic = mechanics.find((item) => item.id === mechanicId);

  if (!mechanic) return;

  if (targetReviews.length === 0) {
    mechanic.avgRating = 0;
    mechanic.ratingCount = 0;
    return;
  }

  const total = targetReviews.reduce((sum, review) => sum + review.rating, 0);
  mechanic.avgRating = Number((total / targetReviews.length).toFixed(1));
  mechanic.ratingCount = targetReviews.length;
}

app.get('/api/mechanics', (req, res) => {
  res.json(mechanics);
});

app.get('/api/reviews', (req, res) => {
  const sortedReviews = [...reviews].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json(sortedReviews);
});

app.post('/api/reviews', (req, res) => {
  const { mechanicId, author, rating, comment } = req.body;

  const mechanic = mechanics.find((item) => item.id === Number(mechanicId));
  if (!mechanic) {
    return res.status(404).json({ error: 'Mekaanikkoa ei löytynyt.' });
  }

  if (!author || String(author).trim().length < 2) {
    return res.status(400).json({ error: 'Nimimerkin pitää olla vähintään 2 merkkiä.' });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Pisteiden pitää olla kokonaisluku väliltä 1–5.' });
  }

  if (!comment || String(comment).trim().length < 5) {
    return res.status(400).json({ error: 'Kommentin pitää olla vähintään 5 merkkiä.' });
  }

  const bannedTerms = [
    'rotu',
    'etnisyys',
    'uskonto',
    'seksuaalinen suuntautuminen',
    'vamma',
    'kansalaisuus',
    'ihonväri'
  ];

  const lowerComment = String(comment).toLowerCase();
  if (bannedTerms.some((term) => lowerComment.includes(term))) {
    return res.status(400).json({
      error: 'Arvion pitää koskea palvelun laatua, ei henkilön henkilökohtaisia tai suojattuja ominaisuuksia.'
    });
  }

  const newReview = {
    id: reviews.length ? Math.max(...reviews.map((review) => review.id)) + 1 : 1,
    mechanicId: Number(mechanicId),
    author: String(author).trim(),
    rating,
    comment: String(comment).trim(),
    createdAt: new Date().toISOString()
  };

  reviews.unshift(newReview);
  recalculateRating(Number(mechanicId));

  res.status(201).json(newReview);
});

mechanics.forEach((mechanic) => {
  recalculateRating(mechanic.id);
});

app.listen(port, () => {
  console.log(`Mekaanikkoarviointi käynnissä: http://localhost:${port}`);
});