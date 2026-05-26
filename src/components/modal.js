let _overlay = null;

function ensureOverlay() {
  if (_overlay) return;
  _overlay = document.createElement('div');
  _overlay.className = 'modal-overlay';
  _overlay.innerHTML = '<div class="modal-box"></div>';
  _overlay.addEventListener('click', e => { if (e.target === _overlay) Modal.close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') Modal.close(); });
  document.body.appendChild(_overlay);
}

export const Modal = {
  open(el) {
    ensureOverlay();
    const box = _overlay.querySelector('.modal-box');
    box.innerHTML = '';
    box.appendChild(el);
    _overlay.classList.add('active');
    const first = box.querySelector('input, textarea, select');
    if (first) first.focus();
  },
  close() {
    _overlay?.classList.remove('active');
  },
};
