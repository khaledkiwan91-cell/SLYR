// SLYR® Shop / Collections & Product Detail Pages
import { api, esc, formatDate, money, toast } from '../api.js';
import { addToCartQuick, state, toggleWishlistItem } from '../store.js';
import { arrowRightSvg, heartSvg, observeReveals, openCartDrawer, productCardHtml } from '../ui.js';

const TABS = [
  { slug: 'all', label: 'All Products' },
  { slug: 'silver', label: 'Silver Grillz' },
  { slug: 'custom', label: 'Custom Grillz' },
  { slug: 'fang', label: 'Fang Grillz' },
  { slug: 'diamond', label: 'Diamond Grillz' },
  { slug: 'statement', label: 'Statement Pieces' },
  { slug: 'new', label: 'New Arrivals' },
  { slug: 'best', label: 'Best Sellers' },
];

export async function renderShop(app, query) {
  let collection = query.get('collection') || 'all';
  let sort = query.get('sort') || 'featured';
  let search = query.get('search') || '';

  const draw = async () => {
    const params = new URLSearchParams();
    if (collection && collection !== 'all') params.set('collection', collection);
    if (sort) params.set('sort', sort);
    if (search.trim()) params.set('search', search.trim());
    const res = await api(`/api/products?${params.toString()}`);
    const products = res.products || [];

    const heading = TABS.find((t) => t.slug === collection)?.label || 'All Products';
    app.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Shop</span></div>
          <span class="section-kicker">THE ARCHIVE</span>
          <h1>${esc(heading)}</h1>
          <p class="section-subtitle">
            Every piece is custom-fitted from your dental impression in .925 sterling silver, solid 14K/18K gold, or VVS1 micro-pavé diamonds.
          </p>
        </div>
      </section>

      <section class="section" style="padding-top:1.5rem;">
        <div class="container">
          <div class="filter-bar">
            <div class="filter-tabs" role="tablist" aria-label="Filter collections">
              ${TABS.map((t) => `
                <button type="button" class="filter-tab ${collection === t.slug ? 'active' : ''}" data-shop-col="${t.slug}" role="tab" aria-selected="${collection === t.slug}">
                  ${t.label}
                </button>`).join('')}
            </div>
            <div class="filter-tools">
              <input id="shop-search" type="search" class="input-minimal" placeholder="Filter by keyword..." value="${esc(search)}" aria-label="Filter products">
              <select id="shop-sort" class="select-minimal" aria-label="Sort products">
                <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
                <option value="best" ${sort === 'best' ? 'selected' : ''}>Sort: Best Sellers</option>
                <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Sort: Newest</option>
                <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low → High</option>
                <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High → Low</option>
              </select>
            </div>
          </div>

          <p class="eyebrow muted" style="margin-bottom:1.5rem;">${products.length} PIECE${products.length === 1 ? '' : 'S'}</p>

          ${products.length ? `
            <div class="products-grid cols-3">${products.map(productCardHtml).join('')}</div>
          ` : `
            <div class="empty-state">
              <h3>No Pieces Found</h3>
              <p>Try a different filter or commission something one-of-one.</p>
              <a href="/custom" data-link class="btn btn-chrome btn-sm">START CUSTOM ORDER</a>
            </div>
          `}
        </div>
      </section>
    `;

    app.querySelectorAll('[data-shop-col]').forEach((b) => {
      b.addEventListener('click', () => {
        collection = b.dataset.shopCol;
        history.replaceState(null, '', `/shop?collection=${collection}&sort=${sort}${search ? `&search=${encodeURIComponent(search)}` : ''}`);
        draw();
      });
    });
    document.getElementById('shop-sort')?.addEventListener('change', (e) => {
      sort = e.target.value;
      draw();
    });
    let t;
    document.getElementById('shop-search')?.addEventListener('input', (e) => {
      search = e.target.value;
      clearTimeout(t);
      t = setTimeout(draw, 260);
    });
    observeReveals(app);
  };

  await draw();
}

export async function renderProduct(app, slug, navigate) {
  let data;
  try {
    data = await api(`/api/products/${encodeURIComponent(slug)}`);
  } catch {
    app.innerHTML = `<section class="page-banner"><div class="container"><h1>Piece Not Found</h1><p class="section-subtitle">This edition may be archived or sold out.</p><br><a href="/shop" data-link class="btn btn-chrome">BACK TO SHOP</a></div></section>`;
    return;
  }

  const p = data.product;
  const related = data.related || [];
  const reviews = data.reviews || [];
  const images = p.images?.length ? p.images : ['/assets/images/prod-silver-star.jpg'];
  const designs = p.designs?.length ? p.designs : ['Signature'];
  const finishes = p.finishes?.length ? p.finishes : ['Mirror Chrome'];
  const teethOptions = ['1 Single Cap', '2 Canine Pair', '4 Top', '6 Top', '8 Top', '6 Bottom', '8 Top + Bottom'];

  let selDesign = designs[0];
  let selFinish = finishes[0];
  let selTeeth = p.name.includes('Pair') || p.name.includes('Fang') ? '2 Canine Pair' : p.name.includes('8') ? '8 Top' : p.name.includes('4') ? '4 Top' : p.name.includes('Single') ? '1 Single Cap' : p.name.includes('Bottom') ? '6 Bottom' : '6 Top';
  let selImg = images[0];
  const wished = state.wishlistIds.has(p.id);
  const onSale = p.compare_at_cents && p.compare_at_cents > p.price_cents;

  app.innerHTML = `
    <div class="container">
      <div class="pdp-grid">
        <div>
          <div class="pdp-main-img" id="pdp-main-wrap" data-lightbox="${esc(selImg)}" data-title="${esc(p.name)}" data-desc="${esc(p.material)}" data-tag="${esc(p.sku)}">
            <img id="pdp-main-img" src="${esc(selImg)}" alt="${esc(p.name)}">
          </div>
          <div class="pdp-thumbs">
            ${images.map((src, i) => `
              <button type="button" class="pdp-thumb ${i === 0 ? 'active' : ''}" data-thumb="${esc(src)}" aria-label="View image ${i + 1}">
                <img src="${esc(src)}" alt="">
              </button>`).join('')}
          </div>
        </div>

        <div>
          <div class="breadcrumb" style="margin-bottom:0.75rem;">
            <a href="/" data-link>Home</a><span>/</span>
            <a href="/shop?collection=${esc(p.collection_slug)}" data-link>${esc(p.category)}</a>
          </div>
          <span class="eyebrow muted">SKU: ${esc(p.sku)} · ${p.stock > 0 ? `${p.stock} AVAILABLE` : 'SOLD OUT'}</span>
          <h1 class="pdp-title">${esc(p.name)}</h1>
          <div class="pdp-price-row" style="flex-wrap:wrap;gap:12px;">
            <span class="pdp-price">${p.price_cents > 0 ? money(p.price_cents) : 'Price on Request'}</span>
            ${onSale ? `
              <span class="product-compare" style="font-size:1.05rem;">${money(p.compare_at_cents)}</span>
              <span class="badge badge-sale">${Math.round((1 - p.price_cents / p.compare_at_cents) * 100)}% OFF</span>
            ` : ''}
          </div>
          ${onSale ? `
            <p class="eyebrow" style="color:var(--status-paid);margin:-0.6rem 0 0.5rem;">
              YOU SAVE ${money(p.compare_at_cents - p.price_cents)}
            </p>
          ` : ''}
          ${p.price_cents > 0 ? `
            <p class="eyebrow muted" style="margin:0 0 1.4rem;">
              50% DEPOSIT TO START: <strong style="color:var(--chrome-light);">${money(Math.round(p.price_cents / 2))}</strong>
            </p>
          ` : ''}
          <p class="pdp-desc">${esc(p.description)}</p>

          <div class="option-group">
            <div class="option-label"><span>DESIGN</span><strong id="lbl-design">${esc(selDesign)}</strong></div>
            <div class="option-pills">
              ${designs.map((d, i) => `<button type="button" class="option-pill ${i === 0 ? 'active' : ''}" data-opt-design="${esc(d)}">${esc(d)}</button>`).join('')}
            </div>
          </div>

          <div class="option-group">
            <div class="option-label"><span>FINISH</span><strong id="lbl-finish">${esc(selFinish)}</strong></div>
            <div class="option-pills">
              ${finishes.map((f, i) => `<button type="button" class="option-pill ${i === 0 ? 'active' : ''}" data-opt-finish="${esc(f)}">${esc(f)}</button>`).join('')}
            </div>
          </div>

          <div class="option-group">
            <div class="option-label"><span>COVERAGE / TEETH</span><strong id="lbl-teeth">${esc(selTeeth)}</strong></div>
            <div class="option-pills">
              ${teethOptions.map((t) => `<button type="button" class="option-pill ${t === selTeeth ? 'active' : ''}" data-opt-teeth="${esc(t)}">${esc(t)}</button>`).join('')}
            </div>
          </div>

          <label class="field" style="margin-top:1.25rem;">
            <span>Optional Inner Engraving / Initials (Max 40 chars)</span>
            <input id="pdp-engraving" type="text" maxlength="40" placeholder="e.g., SLYR 26 / Private initials">
          </label>

          <div class="pdp-actions">
            <button type="button" id="btn-pdp-add" class="btn btn-chrome" ${p.stock === 0 ? 'disabled' : ''}>
              ${p.stock === 0 ? 'SOLD OUT' : 'ADD TO BAG'}
            </button>
            <button type="button" id="btn-pdp-buy" class="btn btn-burgundy" ${p.stock === 0 ? 'disabled' : ''}>
              BUY NOW ${arrowRightSvg}
            </button>
          </div>

          <div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:center;margin-bottom:1.5rem;">
            <button type="button" id="btn-pdp-wish" class="btn btn-ghost btn-sm" style="display:inline-flex;align-items:center;gap:8px;">
              ${heartSvg} <span>${wished ? 'SAVED TO WISHLIST' : 'SAVE TO WISHLIST'}</span>
            </button>
            <a href="/custom" data-link class="hairline-link">NEED 1-OF-1? CUSTOMIZE →</a>
          </div>

          <table class="specs-table" aria-label="Material specifications">
            <tr><td>Material</td><td>${esc(p.material)}</td></tr>
            ${Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}
          </table>
        </div>
      </div>

      ${reviews.length ? `
        <section class="section" style="border-top:1px solid var(--border-hairline);padding:3.5rem 0;">
          <h2 class="section-title" style="margin-bottom:2rem;">Collector <em>Reviews.</em></h2>
          <div class="reviews-grid">
            ${reviews.map((r) => `
              <article class="review-card">
                <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                <h4>“${esc(r.title)}”</h4>
                <p>${esc(r.body)}</p>
                <div class="review-foot">
                  <span>${esc(r.author_name)} · ${formatDate(r.created_at)}</span>
                  ${r.verified_purchase ? '<span class="status-pill status-paid">VERIFIED</span>' : ''}
                </div>
              </article>`).join('')}
          </div>
        </section>` : ''}

      <section class="section" style="border-top:1px solid var(--border-hairline);">
        <div class="section-header-row">
          <h2 class="section-title">Related <em>Pieces.</em></h2>
          <a href="/shop" data-link class="hairline-link">VIEW ALL ${arrowRightSvg}</a>
        </div>
        <div class="products-grid">${related.map(productCardHtml).join('')}</div>
      </section>
    </div>
  `;

  app.querySelectorAll('[data-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selImg = btn.dataset.thumb;
      document.getElementById('pdp-main-img').src = selImg;
      document.getElementById('pdp-main-wrap').dataset.lightbox = selImg;
      app.querySelectorAll('[data-thumb]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  app.querySelectorAll('[data-opt-design]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selDesign = btn.dataset.optDesign;
      document.getElementById('lbl-design').textContent = selDesign;
      app.querySelectorAll('[data-opt-design]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  app.querySelectorAll('[data-opt-finish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selFinish = btn.dataset.optFinish;
      document.getElementById('lbl-finish').textContent = selFinish;
      app.querySelectorAll('[data-opt-finish]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  app.querySelectorAll('[data-opt-teeth]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selTeeth = btn.dataset.optTeeth;
      document.getElementById('lbl-teeth').textContent = selTeeth;
      app.querySelectorAll('[data-opt-teeth]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const payloadOpts = () => ({
    selected_design: selDesign,
    selected_finish: selFinish,
    selected_teeth: selTeeth,
    engraving: document.getElementById('pdp-engraving')?.value || '',
  });
  document.getElementById('btn-pdp-add')?.addEventListener('click', async () => {
    const ok = await addToCartQuick(p.id, payloadOpts());
    if (ok) openCartDrawer();
  });
  document.getElementById('btn-pdp-buy')?.addEventListener('click', async () => {
    const ok = await addToCartQuick(p.id, payloadOpts());
    if (ok) navigate('/checkout');
  });
  document.getElementById('btn-pdp-wish')?.addEventListener('click', async (e) => {
    const now = await toggleWishlistItem(p.id);
    e.currentTarget.querySelector('span').textContent = now ? 'SAVED TO WISHLIST' : 'SAVE TO WISHLIST';
  });

  observeReveals(app);
}
