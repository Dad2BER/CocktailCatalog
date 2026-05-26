import { Modal } from './modal.js';
import { addCocktail } from '../state.js';

export function openAddCocktailForm({ onAdded }) {
  const el = document.createElement('div');
  el.className = 'form-wrap';
  el.innerHTML = `
    <h2 class="form-title">Add Custom Cocktail</h2>
    <label class="form-label">Name <span class="req">*</span>
      <input class="form-input" id="fName" placeholder="e.g. Aperol Spritz">
    </label>
    <label class="form-label">Base Spirit
      <input class="form-input" id="fSpirit" placeholder="e.g. Vodka">
    </label>
    <label class="form-label">Glassware
      <input class="form-input" id="fGlass" placeholder="e.g. Wine Glass">
    </label>
    <label class="form-label">Garnish
      <input class="form-input" id="fGarnish" placeholder="e.g. Orange Slice">
    </label>
    <label class="form-label">Image URL
      <input class="form-input" id="fImage" placeholder="https://…">
    </label>
    <label class="form-label">Description
      <textarea class="form-textarea" id="fDesc" placeholder="Describe the cocktail…"></textarea>
    </label>
    <p class="form-err" id="formErr"></p>
    <div class="form-actions">
      <button class="btn-secondary" id="btnCancel">Cancel</button>
      <button class="btn-primary" id="btnSave">Add Cocktail</button>
    </div>
  `;

  el.querySelector('#btnCancel').addEventListener('click', Modal.close);

  el.querySelector('#btnSave').addEventListener('click', async () => {
    const name = el.querySelector('#fName').value.trim();
    const errEl = el.querySelector('#formErr');
    if (!name) { errEl.textContent = 'Name is required.'; return; }
    errEl.textContent = '';

    await addCocktail({
      name,
      base_spirit: el.querySelector('#fSpirit').value.trim(),
      glassware: el.querySelector('#fGlass').value.trim(),
      garnish: el.querySelector('#fGarnish').value.trim(),
      image_url: el.querySelector('#fImage').value.trim(),
      description: el.querySelector('#fDesc').value.trim(),
      bartesian_url: '',
      is_custom: 1,
    });
    Modal.close();
    onAdded?.();
  });

  Modal.open(el);
}
