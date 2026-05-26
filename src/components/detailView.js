import { getCocktail, getReviews, loadReviews, addReview, editReview, removeReview, removeCocktail } from '../state.js';
import { Modal } from './modal.js';

function starsHtml(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star${i <= rating ? ' filled' : ''}">★</span>`;
  }
  return html;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function openReviewForm({ cocktailId, review = null, onSave }) {
  const el = document.createElement('div');
  const isEdit = !!review;
  el.className = 'form-wrap';
  el.innerHTML = `
    <h2 class="form-title">${isEdit ? 'Edit Review' : 'Add Review'}</h2>
    <div class="star-picker" id="starPicker" role="group" aria-label="Rating">
      ${[1,2,3,4,5].map(n => `
        <span class="star-pick${review && n <= review.rating ? ' sel' : ''}" data-val="${n}" role="button" tabindex="0" aria-label="${n} star${n>1?'s':''}">★</span>
      `).join('')}
    </div>
    <p class="rating-label" id="ratingLabel">${review ? review.rating + ' / 5' : 'Select a rating'}</p>
    <textarea class="form-textarea" id="reviewText" placeholder="Write your review… (optional)">${review ? review.review_text || '' : ''}</textarea>
    <div class="form-actions">
      <button class="btn-secondary" id="btnCancel">Cancel</button>
      <button class="btn-primary" id="btnSave">${isEdit ? 'Save Changes' : 'Submit Review'}</button>
    </div>
  `;

  let selectedRating = review ? review.rating : 0;

  const picker = el.querySelector('#starPicker');
  const label = el.querySelector('#ratingLabel');

  function updateStars(val) {
    selectedRating = val;
    label.textContent = val + ' / 5';
    picker.querySelectorAll('.star-pick').forEach(s => {
      s.classList.toggle('sel', parseInt(s.dataset.val) <= val);
    });
  }

  picker.addEventListener('click', e => {
    const s = e.target.closest('.star-pick');
    if (s) updateStars(parseInt(s.dataset.val));
  });
  picker.addEventListener('mouseover', e => {
    const s = e.target.closest('.star-pick');
    if (s) picker.querySelectorAll('.star-pick').forEach(sp => {
      sp.classList.toggle('hover', parseInt(sp.dataset.val) <= parseInt(s.dataset.val));
    });
  });
  picker.addEventListener('mouseleave', () => {
    picker.querySelectorAll('.star-pick').forEach(sp => sp.classList.remove('hover'));
  });
  picker.addEventListener('keydown', e => {
    const s = e.target.closest('.star-pick');
    if (s && (e.key === 'Enter' || e.key === ' ')) updateStars(parseInt(s.dataset.val));
  });

  el.querySelector('#btnCancel').addEventListener('click', Modal.close);
  el.querySelector('#btnSave').addEventListener('click', () => {
    if (!selectedRating) { label.textContent = '⚠ Please select a rating'; label.style.color = 'var(--warn)'; return; }
    const text = el.querySelector('#reviewText').value.trim();
    onSave({ rating: selectedRating, review_text: text });
    Modal.close();
  });

  Modal.open(el);
}

function openCocktailEditForm({ cocktail, onSave }) {
  const el = document.createElement('div');
  el.className = 'form-wrap';
  el.innerHTML = `
    <h2 class="form-title">Edit Cocktail</h2>
    <label class="form-label">Name <input class="form-input" id="fName" value="${cocktail.name || ''}"></label>
    <label class="form-label">Base Spirit <input class="form-input" id="fSpirit" value="${cocktail.base_spirit || ''}"></label>
    <label class="form-label">Glassware <input class="form-input" id="fGlass" value="${cocktail.glassware || ''}"></label>
    <label class="form-label">Garnish <input class="form-input" id="fGarnish" value="${cocktail.garnish || ''}"></label>
    <label class="form-label">Image URL <input class="form-input" id="fImage" value="${cocktail.image_url || ''}"></label>
    <label class="form-label">Description<textarea class="form-textarea" id="fDesc">${cocktail.description || ''}</textarea></label>
    <div class="form-actions">
      <button class="btn-secondary" id="btnCancel">Cancel</button>
      <button class="btn-primary" id="btnSave">Save</button>
    </div>
  `;
  el.querySelector('#btnCancel').addEventListener('click', Modal.close);
  el.querySelector('#btnSave').addEventListener('click', () => {
    onSave({
      name: el.querySelector('#fName').value.trim(),
      base_spirit: el.querySelector('#fSpirit').value.trim(),
      glassware: el.querySelector('#fGlass').value.trim(),
      garnish: el.querySelector('#fGarnish').value.trim(),
      image_url: el.querySelector('#fImage').value.trim(),
      description: el.querySelector('#fDesc').value.trim(),
      bartesian_url: cocktail.bartesian_url || '',
    });
    Modal.close();
  });
  Modal.open(el);
}

export async function renderDetail(container, { cocktailId, onBack, onCocktailChanged }) {
  const cocktail = getCocktail(cocktailId);
  if (!cocktail) { onBack(); return; }

  if (getReviews(cocktailId) === null) {
    await loadReviews(cocktailId);
  }

  const reviews = getReviews(cocktailId) || [];
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  container.innerHTML = `
    <div class="detail-wrap">
      <button class="btn-back" id="btnBack">← Back to Catalog</button>

      <div class="detail-top">
        <div class="detail-img-wrap">
          <img class="detail-img" src="${cocktail.image_url || ''}" alt="${cocktail.name}"
            onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
          <div class="detail-img-fallback" style="display:none">🍹</div>
        </div>

        <div class="detail-info">
          <div class="detail-header-row">
            <h1 class="detail-name">${cocktail.name}</h1>
            <div class="detail-actions">
              ${cocktail.is_custom ? `<button class="btn-icon btn-edit" id="btnEdit" title="Edit">✏️</button>` : ''}
              ${cocktail.is_custom ? `<button class="btn-icon btn-delete" id="btnDelete" title="Delete">🗑️</button>` : ''}
              ${cocktail.bartesian_url ? `<a class="btn-secondary btn-site" href="${cocktail.bartesian_url}" target="_blank" rel="noopener">View on Bartesian ↗</a>` : ''}
            </div>
          </div>

          <p class="detail-desc">${cocktail.description || ''}</p>

          <div class="detail-specs">
            <div class="spec-item">
              <span class="spec-icon">🥃</span>
              <div><div class="spec-label">Base Spirit</div><div class="spec-val">${cocktail.base_spirit || '—'}</div></div>
            </div>
            <div class="spec-item">
              <span class="spec-icon">🥂</span>
              <div><div class="spec-label">Glassware</div><div class="spec-val">${cocktail.glassware || '—'}</div></div>
            </div>
            <div class="spec-item">
              <span class="spec-icon">🍋</span>
              <div><div class="spec-label">Garnish</div><div class="spec-val">${cocktail.garnish || '—'}</div></div>
            </div>
          </div>

          ${avgRating !== null ? `
            <div class="detail-avg">
              <span class="stars-row">
                ${[1,2,3,4,5].map(i => `<span class="star${i <= Math.round(avgRating) ? ' filled' : ''}">★</span>`).join('')}
              </span>
              <span class="avg-num">${avgRating.toFixed(1)}</span>
              <span class="avg-ct">(${reviews.length} review${reviews.length !== 1 ? 's' : ''})</span>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="reviews-section">
        <div class="reviews-header">
          <h2 class="reviews-title">Reviews</h2>
          <button class="btn-primary" id="btnAddReview">+ Add Review</button>
        </div>

        <div id="reviewsList">
          ${reviews.length === 0
            ? '<p class="no-reviews">No reviews yet — be the first!</p>'
            : reviews.map(r => `
              <div class="review-card" data-rid="${r.id}">
                <div class="review-top">
                  <span class="stars-row">${starsHtml(r.rating)}</span>
                  <span class="review-date">${formatDate(r.created_at)}</span>
                  <div class="review-btns">
                    <button class="btn-icon" data-action="edit-review" data-rid="${r.id}" title="Edit">✏️</button>
                    <button class="btn-icon btn-delete" data-action="del-review" data-rid="${r.id}" title="Delete">🗑️</button>
                  </div>
                </div>
                ${r.review_text ? `<p class="review-text">${r.review_text.replace(/</g, '&lt;')}</p>` : ''}
              </div>
            `).join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnBack').addEventListener('click', onBack);

  container.querySelector('#btnAddReview').addEventListener('click', () => {
    openReviewForm({
      cocktailId,
      onSave: async (data) => {
        await addReview({ cocktail_id: cocktailId, ...data });
        renderDetail(container, { cocktailId, onBack, onCocktailChanged });
      },
    });
  });

  container.querySelector('#btnEdit')?.addEventListener('click', () => {
    openCocktailEditForm({
      cocktail,
      onSave: async (data) => {
        await (await import('../state.js')).editCocktail(cocktailId, data);
        onCocktailChanged?.();
        renderDetail(container, { cocktailId, onBack, onCocktailChanged });
      },
    });
  });

  container.querySelector('#btnDelete')?.addEventListener('click', () => {
    if (confirm(`Delete "${cocktail.name}"? This will also remove all reviews.`)) {
      removeCocktail(cocktailId).then(() => { onCocktailChanged?.(); onBack(); });
    }
  });

  container.querySelectorAll('[data-action="edit-review"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const review = reviews.find(r => r.id === btn.dataset.rid);
      openReviewForm({
        cocktailId,
        review,
        onSave: async (data) => {
          await editReview(review.id, cocktailId, data);
          renderDetail(container, { cocktailId, onBack, onCocktailChanged });
        },
      });
    });
  });

  container.querySelectorAll('[data-action="del-review"]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Delete this review?')) {
        removeReview(btn.dataset.rid, cocktailId).then(() => {
          renderDetail(container, { cocktailId, onBack, onCocktailChanged });
        });
      }
    });
  });
}
