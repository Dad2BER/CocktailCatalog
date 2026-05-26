import { getCocktails } from '../state.js';

const SPIRITS = ['All', 'Vodka', 'Tequila', 'Rum', 'Whiskey', 'Gin', 'Brandy', 'Wine'];

function starsHtml(avg, count) {
  if (!avg) return '<span class="no-rating">No reviews yet</span>';
  let html = '<span class="stars-row">';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star${i <= Math.round(avg) ? ' filled' : ''}">★</span>`;
  }
  html += `</span><span class="rating-num">${avg.toFixed(1)} <span class="review-ct">(${count})</span></span>`;
  return html;
}

export function renderCatalog(container, { onSelect, onAdd, filterSpirit, searchText, onFilter, onSearch }) {
  let list = getCocktails();

  if (filterSpirit && filterSpirit !== 'All') {
    list = list.filter(c => c.base_spirit.toLowerCase().includes(filterSpirit.toLowerCase()));
  }
  if (searchText) {
    const q = searchText.toLowerCase();
    list = list.filter(c => c.name.toLowerCase().includes(q));
  }

  container.innerHTML = `
    <div class="cat-header">
      <div class="cat-title-row">
        <div>
          <h1 class="cat-title">🍹 Bartesian Catalog</h1>
          <p class="cat-subtitle">${getCocktails().length} cocktails &nbsp;·&nbsp; ${getCocktails().filter(c => c.review_count > 0).length} reviewed</p>
        </div>
        <button class="btn-primary" id="btnAddCocktail">+ Add Custom</button>
      </div>
      <div class="filter-row">
        <div class="spirit-chips" id="spiritChips">
          ${SPIRITS.map(s => `
            <button class="chip${s === (filterSpirit || 'All') ? ' active' : ''}" data-spirit="${s}">${s}</button>
          `).join('')}
        </div>
        <input class="search-box" id="catalogSearch" type="text" placeholder="Search by name…" value="${searchText || ''}">
      </div>
    </div>

    <div class="cocktail-grid" id="cocktailGrid">
      ${list.length === 0
        ? '<p class="empty-msg">No cocktails match your filter.</p>'
        : list.map(c => `
          <div class="c-card" data-id="${c.id}" tabindex="0" role="button" aria-label="${c.name}">
            <div class="c-card-img">
              <img src="${c.image_url || ''}" alt="${c.name}" loading="lazy"
                onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
              <div class="c-card-fallback" style="display:none">🍹</div>
              ${c.is_custom ? '<span class="badge-custom">Custom</span>' : ''}
            </div>
            <div class="c-card-body">
              <div class="c-card-name">${c.name}</div>
              <div class="c-card-spirit">${c.base_spirit || '—'}</div>
              <div class="c-card-rating">${starsHtml(c.avg_rating, c.review_count)}</div>
            </div>
          </div>
        `).join('')}
    </div>
  `;

  container.querySelector('#btnAddCocktail').addEventListener('click', onAdd);

  container.querySelector('#spiritChips').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (chip) onFilter(chip.dataset.spirit);
  });

  const searchEl = container.querySelector('#catalogSearch');
  searchEl.addEventListener('input', () => onSearch(searchEl.value));

  container.querySelectorAll('.c-card').forEach(card => {
    card.addEventListener('click', () => onSelect(card.dataset.id));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') onSelect(card.dataset.id); });
  });
}
