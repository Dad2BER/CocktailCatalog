async function api(path, opts = {}) {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

export const fetchCocktails = () => api('/api/cocktails');

export const seedCocktails = (cocktails) =>
  api('/api/seed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cocktails }),
  });

export const createCocktail = (data) =>
  api('/api/cocktails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

export const updateCocktail = (id, data) =>
  api(`/api/cocktails/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

export const deleteCocktail = (id) =>
  api(`/api/cocktails/${id}`, { method: 'DELETE' });

export const fetchReviews = (cocktailId) =>
  api(`/api/reviews?cocktail_id=${encodeURIComponent(cocktailId)}`);

export const createReview = (data) =>
  api('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

export const updateReview = (id, data) =>
  api(`/api/reviews/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

export const deleteReview = (id) =>
  api(`/api/reviews/${id}`, { method: 'DELETE' });
