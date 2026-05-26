import {
  fetchCocktails, seedCocktails, createCocktail, updateCocktail, deleteCocktail,
  fetchReviews, createReview, updateReview, deleteReview,
} from './services/storage.js';
import { BARTESIAN_COCKTAILS } from './seed.js';

let _cocktails = [];
let _reviews = {};   // cocktailId → Review[]
let _subs = [];

export function subscribe(fn) {
  _subs.push(fn);
  return () => { _subs = _subs.filter(s => s !== fn); };
}

function notify() { _subs.forEach(fn => fn()); }

export async function initState() {
  await seedCocktails(BARTESIAN_COCKTAILS);
  _cocktails = await fetchCocktails();
  notify();
}

export function getCocktails() { return _cocktails; }

export function getCocktail(id) { return _cocktails.find(c => c.id === id) || null; }

export async function addCocktail(data) {
  await createCocktail({ ...data, is_custom: 1 });
  _cocktails = await fetchCocktails();
  notify();
}

export async function editCocktail(id, data) {
  await updateCocktail(id, data);
  _cocktails = await fetchCocktails();
  notify();
}

export async function removeCocktail(id) {
  await deleteCocktail(id);
  _cocktails = await fetchCocktails();
  notify();
}

export async function loadReviews(cocktailId) {
  _reviews[cocktailId] = await fetchReviews(cocktailId);
  notify();
}

export function getReviews(cocktailId) { return _reviews[cocktailId] || null; }

export async function addReview(data) {
  await createReview(data);
  _reviews[data.cocktail_id] = await fetchReviews(data.cocktail_id);
  _cocktails = await fetchCocktails();
  notify();
}

export async function editReview(id, cocktailId, data) {
  await updateReview(id, data);
  _reviews[cocktailId] = await fetchReviews(cocktailId);
  _cocktails = await fetchCocktails();
  notify();
}

export async function removeReview(id, cocktailId) {
  await deleteReview(id);
  _reviews[cocktailId] = await fetchReviews(cocktailId);
  _cocktails = await fetchCocktails();
  notify();
}
