let allMechanics = [];
let reviewsByMechanic = {};
let map;
let markersLayer;

function initMap() {
  map = L.map('map').setView([60.192059, 24.945831], 10);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
}

async function fetchMechanics() {
  const [mechanicsRes, reviewsRes] = await Promise.all([
    fetch('/api/mechanics'),
    fetch('/api/reviews')
  ]);

  allMechanics = await mechanicsRes.json();
  const allReviews = await reviewsRes.json();

  reviewsByMechanic = allReviews.reduce((acc, review) => {
    if (!acc[review.mechanicId]) {
      acc[review.mechanicId] = [];
    }

    acc[review.mechanicId].push(review);
    return acc;
  }, {});

  renderMechanics();
  renderMapMarkers(getFilteredMechanics());
}

function getFilteredMechanics() {
  const query = document.getElementById('searchInput').value.toLowerCase().trim();
  const sort = document.getElementById('sortSelect').value;

  let filtered = allMechanics.filter((mechanic) => {
    const haystack = [
      mechanic.name,
      mechanic.shop,
      mechanic.city,
      mechanic.specialty
    ].join(' ').toLowerCase();

    return haystack.includes(query);
  });

  if (sort === 'rating-desc') {
    filtered.sort((a, b) => b.avgRating - a.avgRating);
  }

  if (sort === 'rating-asc') {
    filtered.sort((a, b) => a.avgRating - b.avgRating);
  }

  if (sort === 'name-asc') {
    filtered.sort((a, b) => a.name.localeCompare(b.name, 'fi'));
  }

  return filtered;
}

function renderMapMarkers(mechanics) {
  markersLayer.clearLayers();

  const bounds = [];

  mechanics.forEach((mechanic) => {
    if (typeof mechanic.lat !== 'number' || typeof mechanic.lng !== 'number') {
      return;
    }

    const marker = L.marker([mechanic.lat, mechanic.lng]).addTo(markersLayer);

    marker.bindPopup(`
      <strong>${escapeHtml(mechanic.name)}</strong><br>
      ${escapeHtml(mechanic.shop)}<br>
      ${escapeHtml(mechanic.city)}<br>
      Erikoisosaaminen: ${escapeHtml(mechanic.specialty)}<br>
      ⭐ ${mechanic.avgRating} (${mechanic.ratingCount})
    `);

    bounds.push([mechanic.lat, mechanic.lng]);
  });

  if (bounds.length === 1) {
    map.setView(bounds[0], 12);
  } else if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [30, 30] });
  }
}

function renderMechanics() {
  const grid = document.getElementById('mechanicsGrid');
  const items = getFilteredMechanics();

  grid.innerHTML = items.map((mechanic) => {
    const mechanicReviews = reviewsByMechanic[mechanic.id] || [];

    return `
      <div class="card">
        <div class="mechanic-header">
          <div>
            <h2 style="margin:0 0 8px;">${escapeHtml(mechanic.name)}</h2>
            <div class="muted">${escapeHtml(mechanic.shop)} · ${escapeHtml(mechanic.city)}</div>
            <div class="muted" style="margin-top:6px;">Erikoisosaaminen: ${escapeHtml(mechanic.specialty)}</div>
          </div>
          <div class="badge">⭐ ${mechanic.avgRating} (${mechanic.ratingCount})</div>
        </div>

        <div class="reviews">
          <strong>Arviot</strong>
          ${mechanicReviews.length === 0 ? '<p class="muted">Ei vielä arvioita.</p>' : ''}
          ${mechanicReviews.map((review) => `
            <div class="review">
              <div class="review-top">
                <strong>${escapeHtml(review.author)}</strong>
                <span>⭐ ${review.rating}</span>
              </div>
              <div style="margin-top:8px;">${escapeHtml(review.comment)}</div>
            </div>
          `).join('')}
        </div>

        <form class="review-form" onsubmit="submitReview(event, ${mechanic.id})">
          <input name="author" type="text" maxlength="40" placeholder="Nimimerkki" required />
          <select name="rating" required>
            <option value="">Valitse pisteet</option>
            <option value="1">1 / 5</option>
            <option value="2">2 / 5</option>
            <option value="3">3 / 5</option>
            <option value="4">4 / 5</option>
            <option value="5">5 / 5</option>
          </select>
          <textarea name="comment" rows="3" maxlength="300" placeholder="Kerro kokemuksesi palvelusta" required></textarea>
          <button type="submit">Lähetä arvio</button>
        </form>
      </div>
    `;
  }).join('');

  renderMapMarkers(items);
}

async function submitReview(event, mechanicId) {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);

  const payload = {
    mechanicId,
    author: String(data.get('author') || '').trim(),
    rating: Number(data.get('rating')),
    comment: String(data.get('comment') || '').trim()
  };

  const res = await fetch('/api/reviews', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const result = await res.json();

  if (!res.ok) {
    alert(result.error || 'Arvion lähetys epäonnistui.');
    return;
  }

  form.reset();
  await fetchMechanics();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

document.getElementById('searchInput').addEventListener('input', renderMechanics);
document.getElementById('sortSelect').addEventListener('change', renderMechanics);

initMap();
fetchMechanics();
