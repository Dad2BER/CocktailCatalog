import { initState, subscribe } from './state.js';
import { renderCatalog } from './components/catalogView.js';
import { renderDetail } from './components/detailView.js';
import { openAddCocktailForm } from './components/cocktailForm.js';

let _view = { page: 'catalog', cocktailId: null };
let _filterSpirit = 'All';
let _searchText = '';

const main = document.getElementById('main');

function render() {
  if (_view.page === 'catalog') {
    renderCatalog(main, {
      filterSpirit: _filterSpirit,
      searchText: _searchText,
      onSelect: (id) => { _view = { page: 'detail', cocktailId: id }; render(); },
      onAdd: () => openAddCocktailForm({ onAdded: () => render() }),
      onFilter: (spirit) => { _filterSpirit = spirit; render(); },
      onSearch: (text) => { _searchText = text; render(); },
    });
  } else if (_view.page === 'detail') {
    renderDetail(main, {
      cocktailId: _view.cocktailId,
      onBack: () => { _view = { page: 'catalog' }; render(); },
      onCocktailChanged: () => render(),
    });
  }
}

async function boot() {
  main.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading catalog…</p></div>';
  try {
    await initState();
    subscribe(render);
    render();
  } catch (err) {
    main.innerHTML = `<div class="error-msg">Failed to load: ${err.message}<br><small>Make sure server.py is running on port 3000.</small></div>`;
  }
}

boot();
