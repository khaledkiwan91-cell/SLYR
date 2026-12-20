// SLYR® Shared UI Components (Cards, Cart Drawer, Search, Auth, Lightbox, Reveals)
import { api, esc, money, toast } from './api.js';
import { addToCartQuick, refreshCart, refreshWishlist, state, syncHeaderIndicators, toggleWishlistItem } from './store.js';

export const arrowRightSvg = `<svg viewBox="0 0 24 12" width="20" height="10" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 6h22M17 1l5 5-5 5"/></svg>`;
export const heartSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20.5S4 15.2 4 9.2A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8 3.2c0 6-8 11.3-8 11.3z"/></svg>`;

export function productCardHtml(p) {
  const img1 = p.images?.[0] || '/assets/images/products/slyr-prod-01-tribal-cast.jpg';
  const img2 = p.images?.[1] || img1;
  const wished = state.wishlistIds.has(p.id);
  const onSale = p.compare_at_cents && p.compare_at_cents > p.price_cents && p.price_cents > 0;
  const pctOff = onSale ? Math.round((1 - p.price_cents / p.compare_at_cents) * 100) : 0;
  const priceLabel = p.price_cents > 0 ? money(p.price_cents) : 'Price on Request';
  return `
    <article class="product-card reveal">
      <div class="product-media">
        <div class="product-badges">
          ${onSale ? `<span class="badge badge-sale">${pctOff}% OFF</span>` : ''}
          ${p.is_new_arrival ? '<span class="badge badge-burgundy">NEW</span>' : ''}
          ${p.is_best_seller ? '<span class="badge">BEST SELLER</span>' : ''}
          ${p.is_drop ? '<span class="badge badge-burgundy">DROP</span>' : ''}
          ${p.stock === 0 ? '<span class="badge">SOLD OUT</span>' : ''}
        </div>
        <button class="wish-btn ${wished ? 'active' : ''}" type="button" data-wish="${p.id}" aria-label="${wished ? 'Remove from wishlist' : 'Add to wishlist'}">
          ${heartSvg}
        </button>
        <a href="/product/${esc(p.slug)}" data-link aria-label="View ${esc(p.name)}">
          <img src="${esc(img1)}" alt="${esc(p.name)}" loading="lazy">
          ${img2 !== img1 ? `<img class="img-hover" src="${esc(img2)}" alt="" loading="lazy" aria-hidden="true">` : ''}
        </a>
        ${p.stock > 0 && p.price_cents > 0 ? `
          <div class="product-quick-add">
            <button type="button" class="btn btn-chrome btn-sm btn-full" data-quick-add="${p.id}">QUICK ADD</button>
          </div>` : `
          <div class="product-quick-add">
            <a href="/product/${esc(p.slug)}" data-link class="btn btn-chrome btn-sm btn-full">VIEW PIECE</a>
          </div>`}
      </div>
      <div class="product-info">
        <span class="product-cat">${esc(p.category)}</span>
        <a href="/product/${esc(p.slug)}" data-link class="product-name">${esc(p.name)}</a>
        <div class="product-price-row">
          <span class="product-price">${priceLabel}</span>
          ${onSale ? `<span class="product-compare">${money(p.compare_at_cents)}</span>` : ''}
        </div>
      </div>
    </article>`;
}

export function renderCartDrawer() {
  const body = document.getElementById('cart-drawer-body');
  const footer = document.getElementById('cart-drawer-footer');
  if (!body || !footer) return;
  const items = state.cart.items || [];
  if (!items.length) {
    body.innerHTML = `
      <div class="empty-state" style="border:none;padding:4rem 1rem;">
        <h3>Your Vault Is Empty</h3>
        <p>Explore custom sterling silver, solid gold, and VVS diamond pieces.</p>
        <a href="/shop" data-link class="btn btn-chrome btn-sm" data-close-cart>EXPLORE SHOP</a>
      </div>`;
    footer.innerHTML = '';
    return;
  }
  body.innerHTML = items.map((it) => `
    <div class="cart-item">
      <a href="/product/${esc(it.slug)}" data-link data-close-cart>
        <img src="${esc(it.image)}" alt="${esc(it.name)}">
      </a>
      <div>
        <a href="/product/${esc(it.slug)}" data-link data-close-cart class="cart-item-title">${esc(it.name)}</a>
        <div class="cart-item-meta">
          ${esc(it.selected_design)} · ${esc(it.selected_finish)} · ${esc(it.selected_teeth)}
          ${it.engraving ? `<br>Engraving: “${esc(it.engraving)}”` : ''}
        </div>
        <div class="qty-row">
          <div class="qty-control">
            <button type="button" data-cart-dec="${it.id}" data-qty="${it.quantity}" aria-label="Decrease quantity">−</button>
            <span>${it.quantity}</span>
            <button type="button" data-cart-inc="${it.id}" data-qty="${it.quantity}" aria-label="Increase quantity">+</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-size:0.86rem;font-variant-numeric:tabular-nums;">${money(it.line_total_cents)}</span>
            <button type="button" style="color:var(--text-dim);font-size:0.75rem;" data-cart-rm="${it.id}" aria-label="Remove item">Remove</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  const threshold = state.config?.free_shipping_threshold_cents || 35000;
  const remaining = Math.max(0, threshold - state.cart.subtotal_cents);
  footer.innerHTML = `
    <p class="eyebrow muted" style="margin-bottom:0.85rem;">
      ${remaining === 0 ? 'COMPLIMENTARY INSURED EXPRESS SHIPPING UNLOCKED' : `ADD ${money(remaining)} MORE FOR FREE INSURED SHIPPING`}
    </p>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1.1rem;">
      <span class="eyebrow">SUBTOTAL</span>
      <span style="font-family:var(--font-serif);font-size:1.65rem;color:var(--chrome-light);">${money(state.cart.subtotal_cents)}</span>
    </div>
    <a href="/checkout" data-link data-close-cart class="btn btn-chrome btn-full" style="margin-bottom:0.6rem;">PROCEED TO CHECKOUT ${arrowRightSvg}</a>
    <a href="/custom" data-link data-close-cart class="btn btn-outline btn-full btn-sm">START A CUSTOM ORDER</a>`;
}

export function openCartDrawer() {
  renderCartDrawer();
  const d = document.getElementById('cart-drawer');
  d?.classList.add('open');
  d?.setAttribute('aria-hidden', 'false');
}
export function closeCartDrawer() {
  const d = document.getElementById('cart-drawer');
  d?.classList.remove('open');
  d?.setAttribute('aria-hidden', 'true');
}

export function openAuthModal(tab = 'login', onSuccess = null) {
  state.pendingAuthCallback = onSuccess;
  switchAuthTab(tab);
  const m = document.getElementById('auth-modal');
  m?.classList.add('open');
  m?.setAttribute('aria-hidden', 'false');
}
export function closeAuthModal() {
  const m = document.getElementById('auth-modal');
  m?.classList.remove('open');
  m?.setAttribute('aria-hidden', 'true');
}
export function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((b) => {
    const active = b.dataset.authTab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('auth-login-form').hidden = tab !== 'login';
  document.getElementById('auth-register-form').hidden = tab !== 'register';
  document.getElementById('auth-login-error').textContent = '';
  document.getElementById('auth-register-error').textContent = '';
}

export function openLightbox(src, title = '', desc = '', tag = '') {
  document.getElementById('lightbox-img').src = src;
  document.getElementById('lightbox-img').alt = title || 'SLYR editorial photograph';
  document.getElementById('lightbox-title').textContent = title;
  document.getElementById('lightbox-desc').textContent = desc;
  document.getElementById('lightbox-tag').textContent = tag;
  const lb = document.getElementById('lightbox');
  lb?.classList.add('open');
  lb?.setAttribute('aria-hidden', 'false');
}
export function closeLightbox() {
  const lb = document.getElementById('lightbox');
  lb?.classList.remove('open');
  lb?.setAttribute('aria-hidden', 'true');
}

export function observeReveals(root = document) {
  const nodes = root.querySelectorAll('.reveal:not(.in-view)');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  nodes.forEach((n) => io.observe(n));
}

export function bindGlobalChrome(navigate) {
  // Cart drawer
  document.getElementById('btn-cart-open')?.addEventListener('click', openCartDrawer);
  document.querySelectorAll('[data-close-cart]').forEach((el) => el.addEventListener('click', closeCartDrawer));

  // Mobile drawer
  const mob = document.getElementById('mobile-drawer');
  document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
    mob?.classList.add('open'); mob?.setAttribute('aria-hidden', 'false');
  });
  document.querySelectorAll('[data-close-mobile]').forEach((el) => {
    el.addEventListener('click', () => { mob?.classList.remove('open'); mob?.setAttribute('aria-hidden', 'true'); });
  });

  // Lightbox
  document.querySelectorAll('[data-close-lightbox]').forEach((el) => el.addEventListener('click', closeLightbox));

  // Search overlay
  const searchModal = document.getElementById('search-overlay');
  const searchInput = document.getElementById('global-search-input');
  const searchResults = document.getElementById('global-search-results');
  const closeSearch = () => { searchModal?.classList.remove('open'); searchModal?.setAttribute('aria-hidden', 'true'); };
  document.getElementById('btn-search-open')?.addEventListener('click', () => {
    searchModal?.classList.add('open'); searchModal?.setAttribute('aria-hidden', 'false');
    setTimeout(() => searchInput?.focus(), 100);
  });
  document.querySelectorAll('[data-close-search]').forEach((el) => el.addEventListener('click', closeSearch));

  let searchTimer;
  const runSearch = async (q) => {
    const clean = q.trim();
    if (!clean) { searchResults.innerHTML = ''; return; }
    try {
      const res = await api(`/api/products?search=${encodeURIComponent(clean)}`);
      const list = res.products || [];
      if (!list.length) {
        searchResults.innerHTML = `<p class="muted" style="padding:1rem 0;">No pieces matched “${esc(clean)}”.</p>`;
        return;
      }
      searchResults.innerHTML = list.map((p) => `
        <a href="/product/${esc(p.slug)}" data-link data-close-search-hit class="search-hit">
          <img src="${esc(p.images?.[0] || '')}" alt="${esc(p.name)}">
          <div>
            <div class="product-cat">${esc(p.category)}</div>
            <div style="font-family:var(--font-serif);font-size:1.15rem;">${esc(p.name)}</div>
          </div>
          <div style="font-size:0.88rem;color:var(--chrome-light);">${money(p.price_cents)}</div>
        </a>`).join('');
      searchResults.querySelectorAll('[data-close-search-hit]').forEach((a) => a.addEventListener('click', closeSearch));
    } catch { /* ignore */ }
  };
  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(searchInput.value), 180);
  });
  document.querySelectorAll('[data-quick-search]').forEach((btn) => {
    btn.addEventListener('click', () => {
      searchInput.value = btn.dataset.quickSearch;
      runSearch(searchInput.value);
    });
  });

  // Auth modal
  document.querySelectorAll('[data-close-auth]').forEach((el) => el.addEventListener('click', closeAuthModal));
  document.querySelectorAll('.auth-tab').forEach((b) => b.addEventListener('click', () => switchAuthTab(b.dataset.authTab)));
  document.addEventListener('slyr:open-auth', (e) => openAuthModal(e.detail?.tab || 'login', e.detail?.onSuccess || null));

  document.getElementById('auth-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('auth-login-error');
    errEl.textContent = '';
    const fd = new FormData(e.target);
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: { email: fd.get('email'), password: fd.get('password') },
      });
      state.user = res.user;
      await Promise.all([refreshCart(), refreshWishlist()]);
      syncHeaderIndicators();
      closeAuthModal();
      toast(`Welcome back, ${res.user.full_name}.`, 'success');
      if (state.pendingAuthCallback) {
        const cb = state.pendingAuthCallback;
        state.pendingAuthCallback = null;
        cb(res.user);
      } else {
        navigate(window.location.pathname + window.location.search, false);
      }
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById('auth-register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('auth-register-error');
    errEl.textContent = '';
    const fd = new FormData(e.target);
    try {
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: {
          full_name: fd.get('full_name'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          password: fd.get('password'),
        },
      });
      state.user = res.user;
      await Promise.all([refreshCart(), refreshWishlist()]);
      syncHeaderIndicators();
      closeAuthModal();
      toast(`Account created. Welcome to SLYR®, ${res.user.full_name}.`, 'success');
      if (state.pendingAuthCallback) {
        const cb = state.pendingAuthCallback;
        state.pendingAuthCallback = null;
        cb(res.user);
      } else {
        navigate('/account');
      }
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  // Escape key closes overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCartDrawer(); closeAuthModal(); closeLightbox(); closeSearch();
      mob?.classList.remove('open'); mob?.setAttribute('aria-hidden', 'true');
    }
  });

  // Global delegated actions: Quick Add, Wishlist, Cart Qty, Lightbox
  document.addEventListener('click', async (e) => {
    const qa = e.target.closest('[data-quick-add]');
    if (qa) {
      e.preventDefault();
      qa.disabled = true;
      const ok = await addToCartQuick(qa.dataset.quickAdd);
      qa.disabled = false;
      if (ok) openCartDrawer();
      return;
    }
    const wb = e.target.closest('[data-wish]');
    if (wb) {
      e.preventDefault();
      const nowWished = await toggleWishlistItem(Number(wb.dataset.wish));
      wb.classList.toggle('active', nowWished);
      return;
    }
    const dec = e.target.closest('[data-cart-dec]');
    if (dec) {
      const q = Number(dec.dataset.qty) - 1;
      try {
        state.cart = q <= 0
          ? await api(`/api/cart/items/${dec.dataset.cartDec}`, { method: 'DELETE' })
          : await api(`/api/cart/items/${dec.dataset.cartDec}`, { method: 'PATCH', body: { quantity: q } });
        syncHeaderIndicators(); renderCartDrawer();
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    const inc = e.target.closest('[data-cart-inc]');
    if (inc) {
      try {
        state.cart = await api(`/api/cart/items/${inc.dataset.cartInc}`, { method: 'PATCH', body: { quantity: Number(inc.dataset.qty) + 1 } });
        syncHeaderIndicators(); renderCartDrawer();
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    const rm = e.target.closest('[data-cart-rm]');
    if (rm) {
      state.cart = await api(`/api/cart/items/${rm.dataset.cartRm}`, { method: 'DELETE' });
      syncHeaderIndicators(); renderCartDrawer();
      return;
    }
    const lb = e.target.closest('[data-lightbox]');
    if (lb) {
      openLightbox(lb.dataset.lightbox, lb.dataset.title || '', lb.dataset.desc || '', lb.dataset.tag || '');
    }
  });
}
