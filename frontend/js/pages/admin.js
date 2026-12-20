// SLYR® Full Admin Dashboard — Products, Orders, Customers, Custom Requests, Reviews, Discounts & Analytics
import { api, esc, formatDate, humanStatus, money, toast } from '../api.js';
import { refreshProducts, state, syncHeaderIndicators } from '../store.js';
import { openAuthModal } from '../ui.js';
import { drawPaymentManagement, drawPricingSettings, drawSilverRates } from './admin_custom.js';

export async function renderAdmin(app, navigate) {
  if (!state.user || state.user.role !== 'admin') {
    app.innerHTML = `
      <section class="page-banner" style="min-height:70vh;display:flex;align-items:center;">
        <div class="container" style="max-width:560px;text-align:center;">
          <span class="section-kicker" style="justify-content:center;">RESTRICTED ACCESS</span>
          <h1 style="font-size:3rem;">Atelier <em>Admin</em> Portal.</h1>
          <p class="section-subtitle" style="margin:0.75rem auto 2rem;">
            Sign in with an administrator account to manage inventory, orders, custom quotes, reviews, discounts, and sales analytics.
          </p>
          <button type="button" id="adm-signin" class="btn btn-chrome">SIGN IN AS ADMIN</button>
          <p class="muted" style="font-size:0.76rem;margin-top:1.5rem;">
            Default local admin (configured in <code>.env</code>): <code>admin@slyr.luxury</code> / <code>SlyrAdmin!2026</code>
          </p>
        </div>
      </section>`;
    document.getElementById('adm-signin')?.addEventListener('click', () => {
      openAuthModal('login', () => renderAdmin(app, navigate));
    });
    return;
  }

  let section = 'analytics';

  const draw = async () => {
    app.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar" aria-label="Admin navigation">
          <div style="padding:0 14px 1.2rem;border-bottom:1px solid var(--border-hairline);margin-bottom:0.75rem;">
            <span class="eyebrow muted">ATELIER OS</span>
            <div style="font-family:var(--font-serif);font-size:1.4rem;margin-top:2px;">SLYR® Control</div>
          </div>
          <button type="button" class="admin-nav-btn ${section === 'analytics' ? 'active' : ''}" data-adnav="analytics">Analytics</button>
          <button type="button" class="admin-nav-btn ${section === 'orders' ? 'active' : ''}" data-adnav="orders">Orders</button>
          <button type="button" class="admin-nav-btn ${section === 'products' ? 'active' : ''}" data-adnav="products">Products &amp; Stock</button>
          <button type="button" class="admin-nav-btn ${section === 'custom' ? 'active' : ''}" data-adnav="custom">Custom Requests</button>
          <button type="button" class="admin-nav-btn ${section === 'payments' ? 'active' : ''}" data-adnav="payments">Payment Management</button>
          <button type="button" class="admin-nav-btn ${section === 'rates' ? 'active' : ''}" data-adnav="rates">Silver Market Rates</button>
          <button type="button" class="admin-nav-btn ${section === 'pricing' ? 'active' : ''}" data-adnav="pricing">Custom Pricing Settings</button>
          <button type="button" class="admin-nav-btn ${section === 'customers' ? 'active' : ''}" data-adnav="customers">Customers</button>
          <button type="button" class="admin-nav-btn ${section === 'reviews' ? 'active' : ''}" data-adnav="reviews">Reviews</button>
          <button type="button" class="admin-nav-btn ${section === 'discounts' ? 'active' : ''}" data-adnav="discounts">Discounts</button>
          <button type="button" class="admin-nav-btn ${section === 'inquiries' ? 'active' : ''}" data-adnav="inquiries">Inbox &amp; Mailing</button>
          <div style="margin-top:auto;padding-top:1.5rem;border-top:1px solid var(--border-hairline);">
            <a href="/" data-link class="admin-nav-btn" style="display:block;">← View Storefront</a>
            <button type="button" id="adm-logout" class="admin-nav-btn" style="color:var(--status-warn);">Sign Out</button>
          </div>
        </aside>
        <div class="admin-main" id="admin-main"><p class="muted">Loading ${section}...</p></div>
      </div>`;

    app.querySelectorAll('[data-adnav]').forEach((b) => b.addEventListener('click', () => { section = b.dataset.adnav; draw(); }));
    document.getElementById('adm-logout')?.addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      state.user = null;
      syncHeaderIndicators();
      navigate('/');
    });

    const main = document.getElementById('admin-main');
    try {
      if (section === 'analytics') await drawAnalytics(main);
      else if (section === 'orders') await drawOrders(main);
      else if (section === 'products') await drawProducts(main);
      else if (section === 'custom') await drawCustomOrders(main);
      else if (section === 'payments') await drawPaymentManagement(main);
      else if (section === 'rates') await drawSilverRates(main);
      else if (section === 'pricing') await drawPricingSettings(main);
      else if (section === 'customers') await drawCustomers(main);
      else if (section === 'reviews') await drawReviews(main);
      else if (section === 'discounts') await drawDiscounts(main);
      else if (section === 'inquiries') await drawInquiries(main);
    } catch (err) {
      main.innerHTML = `<div class="form-error card-box">${esc(err.message)}</div>`;
    }
  };

  await draw();
}

async function drawAnalytics(main) {
  const data = await api('/api/admin/analytics');
  const s = data.summary;
  const maxDaily = Math.max(1, ...(data.daily || []).map((d) => d.revenue_cents || 0));

  main.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2rem;flex-wrap:wrap;gap:1rem;">
      <div>
        <span class="eyebrow muted">OVERVIEW</span>
        <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:4px 0 0;">Sales Analytics</h1>
      </div>
      <span class="status-pill status-paid">LIVE SQLITE DATA</span>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="label">Gross Order Volume</div><div class="value">${money(s.gross_revenue_cents)}</div><div class="sub">${s.total_orders} total orders</div></div>
      <div class="kpi-card"><div class="label">Verified Paid Revenue</div><div class="value" style="color:var(--status-paid);">${money(s.paid_revenue_cents)}</div><div class="sub">Pending: ${money(s.pending_revenue_cents)}</div></div>
      <div class="kpi-card"><div class="label">Avg Order Value</div><div class="value">${money(s.avg_order_cents)}</div><div class="sub">${s.customers_count} registered clients</div></div>
      <div class="kpi-card"><div class="label">Custom Queue</div><div class="value">${s.custom_new}</div><div class="sub">${s.custom_total} total commissions · ${s.subscribers_count} subscribers</div></div>
    </div>

    <div class="field-row" style="grid-template-columns:1.25fr 0.75fr;margin-bottom:1.5rem;align-items:stretch;">
      <div class="admin-panel-box">
        <span class="eyebrow muted">ORDER REVENUE BY DAY</span>
        <div class="chart-bars">
          ${(data.daily || []).length ? data.daily.map((d) => `
            <div class="chart-bar-col" title="${d.day}: ${money(d.revenue_cents)} (${d.orders} orders)">
              <span style="color:var(--chrome-light);font-size:0.62rem;">${money(d.revenue_cents)}</span>
              <div class="chart-bar" style="height:${Math.max(8, Math.round((d.revenue_cents / maxDaily) * 100))}%;"></div>
              <span>${d.day.slice(5)}</span>
            </div>`).join('') : '<p class="muted">No order activity yet.</p>'}
        </div>
      </div>

      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">PRODUCTION PIPELINE</span>
        ${(data.by_production || []).map((row) => `
          <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--border-hairline);font-size:0.84rem;">
            <span class="status-pill status-${esc(row.status)}">${humanStatus(row.status)}</span>
            <strong>${row.count}</strong>
          </div>`).join('')}
      </div>
    </div>

    <div class="field-row" style="align-items:start;">
      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">TOP PERFORMING PIECES</span>
        <table class="data-table" style="min-width:0;">
          <thead><tr><th>Piece</th><th>Units</th><th>Revenue</th></tr></thead>
          <tbody>
            ${(data.top_products || []).map((tp) => `<tr><td>${esc(tp.product_name)}</td><td>${tp.units}</td><td>${money(tp.revenue_cents)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">LOW STOCK ALERTS (≤ 6 UNITS)</span>
        ${(data.low_stock || []).length ? data.low_stock.map((ls) => `
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-hairline);font-size:0.84rem;">
            <div><strong>${esc(ls.name)}</strong><br><span class="muted" style="font-size:0.74rem;">${esc(ls.sku)}</span></div>
            <span class="status-pill ${ls.stock <= 3 ? 'status-cancelled' : 'status-pending'}">${ls.stock} LEFT</span>
          </div>`).join('') : '<p class="muted">All inventory levels healthy.</p>'}
      </div>
    </div>
  `;
}

async function drawOrders(main) {
  const res = await api('/api/admin/orders');
  const orders = res.orders || [];

  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Orders &amp; Fulfillment (${orders.length})</h1>
    <div style="display:grid;gap:1.25rem;">
      ${orders.map((o) => `
        <div class="admin-panel-box">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1rem;padding-bottom:0.85rem;border-bottom:1px solid var(--border-hairline);">
            <div>
              <strong style="font-family:var(--font-serif);font-size:1.5rem;">${esc(o.order_number)}</strong>
              <span class="muted" style="margin-left:10px;font-size:0.8rem;">${formatDate(o.created_at)} · ${esc(o.customer_name)} (${esc(o.customer_email)})</span>
            </div>
            <div style="display:flex;gap:0.6rem;align-items:center;">
              <strong>${money(o.total_cents)}</strong>
              <span class="status-pill status-${esc(o.payment_status)}">${humanStatus(o.payment_status)}</span>
            </div>
          </div>
          <p class="muted" style="font-size:0.82rem;margin:0 0 1rem;">
            Ship to: ${esc(o.shipping_address)}, ${esc(o.shipping_city)}, ${esc(o.shipping_country)} · Method: ${humanStatus(o.payment_method)}<br>
            Items: ${(o.items || []).map((i) => `${esc(i.product_name)} ×${i.quantity}`).join(', ')}
          </p>
          <form class="adm-order-form" data-oid="${o.id}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:0.75rem;align-items:end;">
            <label class="field" style="margin:0;"><span>Payment Status</span>
              <select name="payment_status">
                ${['pending','awaiting_verification','paid','refunded','failed'].map((s) => `<option value="${s}" ${o.payment_status === s ? 'selected' : ''}>${humanStatus(s)}</option>`).join('')}
              </select>
            </label>
            <label class="field" style="margin:0;"><span>Production Status</span>
              <select name="production_status">
                ${['received','impression_kit_sent','impression_received','wax_casting','finishing','quality_check','ready'].map((s) => `<option value="${s}" ${o.production_status === s ? 'selected' : ''}>${humanStatus(s)}</option>`).join('')}
              </select>
            </label>
            <label class="field" style="margin:0;"><span>Shipping Status</span>
              <select name="shipping_status">
                ${['not_shipped','preparing','in_transit','delivered'].map((s) => `<option value="${s}" ${o.shipping_status === s ? 'selected' : ''}>${humanStatus(s)}</option>`).join('')}
              </select>
            </label>
            <label class="field" style="margin:0;"><span>Tracking #</span><input name="tracking_number" value="${esc(o.tracking_number || '')}" placeholder="DHL-..."></label>
            <label class="field" style="margin:0;"><span>Est. Delivery</span><input name="estimated_delivery" type="date" value="${esc(o.estimated_delivery || '')}"></label>
            <label class="field" style="margin:0;"><span>Timeline Note</span><input name="event_note" placeholder="Optional customer update"></label>
            <button type="submit" class="btn btn-chrome btn-sm" style="height:44px;">UPDATE</button>
          </form>
        </div>`).join('')}
    </div>
  `;

  main.querySelectorAll('.adm-order-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        await api(`/api/admin/orders/${form.dataset.oid}`, { method: 'PATCH', body: Object.fromEntries(fd.entries()) });
        toast('Order updated & event logged.', 'success');
        await drawOrders(main);
      } catch (err) { toast(err.message, 'error'); }
    });
  });
}

async function drawProducts(main) {
  const res = await api('/api/admin/products');
  const products = res.products || [];

  main.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;flex-wrap:wrap;gap:1rem;">
      <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0;">Products &amp; Inventory (${products.length})</h1>
      <button type="button" id="adm-new-prod-btn" class="btn btn-chrome btn-sm">+ ADD PRODUCT</button>
    </div>

    <div id="adm-prod-form-box" class="admin-panel-box" style="margin-bottom:1.75rem;" hidden>
      <h3 id="adm-prod-form-title" style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1.2rem;">Add New Product</h3>
      <form id="adm-prod-form">
        <input type="hidden" name="edit_id" value="">
        <div class="field-row">
          <label class="field"><span>Product Name *</span><input name="name" required></label>
          <label class="field"><span>SKU *</span><input name="sku" required placeholder="SLYR-AG-010"></label>
        </div>
        <div class="field-row">
          <label class="field"><span>Collection *</span>
            <select name="collection_slug">
              <option value="silver">Silver Grillz</option>
              <option value="custom">Custom Grillz</option>
              <option value="fang">Fang Grillz</option>
              <option value="diamond">Diamond Grillz</option>
              <option value="statement">Statement Pieces</option>
            </select>
          </label>
          <label class="field"><span>Material *</span><input name="material" required placeholder="925 Sterling Silver"></label>
        </div>
        <div class="field-row">
          <label class="field"><span>Sale Price (EGP) *</span><input name="price_usd" type="number" step="1" min="0" required></label>
          <label class="field"><span>Original Price (EGP, before discount)</span><input name="compare_at_egp" type="number" step="1" min="0"></label>
        </div>
        <div class="field-row">
          <label class="field"><span>Stock Quantity *</span><input name="stock" type="number" min="0" required value="10"></label>
          <div></div>
        </div>
        <label class="field"><span>Short Description *</span><input name="short_description" required></label>
        <label class="field"><span>Full Description *</span><textarea name="description" rows="3" required></textarea></label>
        <div class="field-row">
          <label class="field"><span>Image URL</span><input name="image_url" placeholder="/assets/images/prod-silver-star.jpg"></label>
          <label class="field"><span>Or Upload Image (PNG/JPG/WebP)</span><input type="file" id="adm-prod-file" accept="image/png,image/jpeg,image/webp"></label>
        </div>
        <div style="display:flex;gap:1.5rem;margin-bottom:1.2rem;flex-wrap:wrap;font-size:0.84rem;">
          <label><input type="checkbox" name="is_featured"> Featured</label>
          <label><input type="checkbox" name="is_new_arrival"> NEW Badge</label>
          <label><input type="checkbox" name="is_best_seller"> BEST SELLER Badge</label>
          <label><input type="checkbox" name="is_drop"> DROP Badge</label>
          <label><input type="checkbox" name="is_active" checked> Available / Active</label>
        </div>
        <div style="display:flex;gap:0.75rem;">
          <button type="submit" class="btn btn-chrome btn-sm">SAVE PRODUCT</button>
          <button type="button" id="adm-prod-cancel" class="btn btn-ghost btn-sm">CANCEL</button>
        </div>
      </form>
    </div>

    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Piece</th><th>SKU</th><th>Collection</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${products.map((p) => `
            <tr>
              <td>
                <div style="display:flex;gap:0.75rem;align-items:center;">
                  <img src="${esc(p.images?.[0] || '')}" alt="" style="width:44px;height:52px;object-fit:cover;border:1px solid var(--border-hairline);">
                  <div><strong>${esc(p.name)}</strong><br><span class="muted" style="font-size:0.74rem;">${esc(p.material)}</span></div>
                </div>
              </td>
              <td><code>${esc(p.sku)}</code></td>
              <td>${esc(p.category)}</td>
              <td>${money(p.price_cents)}</td>
              <td><span class="status-pill ${p.stock <= 5 ? 'status-pending' : 'status-paid'}">${p.stock}</span></td>
              <td>${p.is_active ? 'Active' : 'Hidden'}</td>
              <td>
                <div style="display:flex;gap:0.4rem;">
                  <button type="button" class="btn btn-ghost btn-sm" data-edit-prod="${p.id}">Edit</button>
                  <button type="button" class="btn btn-danger" data-del-prod="${p.id}">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

  const box = document.getElementById('adm-prod-form-box');
  const form = document.getElementById('adm-prod-form');
  document.getElementById('adm-new-prod-btn')?.addEventListener('click', () => {
    form.reset(); form.edit_id.value = ''; form.sku.disabled = false;
    document.getElementById('adm-prod-form-title').textContent = 'Add New Product';
    box.hidden = false; box.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('adm-prod-cancel')?.addEventListener('click', () => { box.hidden = true; });

  main.querySelectorAll('[data-edit-prod]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = products.find((x) => x.id === Number(b.dataset.editProd));
      if (!p) return;
      document.getElementById('adm-prod-form-title').textContent = `Edit: ${p.name}`;
      form.edit_id.value = p.id;
      form.name.value = p.name;
      form.sku.value = p.sku; form.sku.disabled = true;
      form.collection_slug.value = p.collection_slug;
      form.material.value = p.material;
      form.price_usd.value = (p.price_cents / 100).toFixed(0);
      form.compare_at_egp.value = p.compare_at_cents ? (p.compare_at_cents / 100).toFixed(0) : '';
      form.stock.value = p.stock;
      form.short_description.value = p.short_description;
      form.description.value = p.description;
      form.image_url.value = p.images?.[0] || '';
      form.is_featured.checked = p.is_featured;
      form.is_best_seller.checked = p.is_best_seller;
      form.is_new_arrival.checked = p.is_new_arrival;
      form.is_drop.checked = Boolean(p.is_drop);
      form.is_active.checked = p.is_active;
      box.hidden = false; box.scrollIntoView({ behavior: 'smooth' });
    });
  });

  main.querySelectorAll('[data-del-prod]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Delete this product permanently?')) return;
      try {
        await api(`/api/admin/products/${b.dataset.delProd}`, { method: 'DELETE' });
        await refreshProducts();
        toast('Product deleted.', 'info');
        await drawProducts(main);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      let imgUrl = form.image_url.value.trim();
      const fileInput = document.getElementById('adm-prod-file');
      if (fileInput.files?.[0]) {
        const ufd = new FormData();
        ufd.append('file', fileInput.files[0]);
        const up = await api('/api/admin/upload', { method: 'POST', body: ufd });
        imgUrl = up.url;
      }
      const catMap = { silver: 'Silver Grillz', custom: 'Custom Grillz', fang: 'Fang Grillz', diamond: 'Diamond Grillz', statement: 'Statement Pieces' };
      const payload = {
        name: form.name.value.trim(),
        collection_slug: form.collection_slug.value,
        category: catMap[form.collection_slug.value] || 'Silver Grillz',
        material: form.material.value.trim(),
        price_cents: Math.round(Number(form.price_usd.value) * 100),
        compare_at_cents: form.compare_at_egp.value ? Math.round(Number(form.compare_at_egp.value) * 100) : null,
        stock: Number(form.stock.value),
        short_description: form.short_description.value.trim(),
        description: form.description.value.trim(),
        images: [imgUrl || '/assets/images/products/slyr-prod-01-tribal-cast.jpg'],
        is_featured: form.is_featured.checked,
        is_best_seller: form.is_best_seller.checked,
        is_new_arrival: form.is_new_arrival.checked,
        is_drop: form.is_drop.checked,
        is_active: form.is_active.checked,
      };
      if (form.edit_id.value) {
        await api(`/api/admin/products/${form.edit_id.value}`, { method: 'PATCH', body: payload });
        toast('Product updated.', 'success');
      } else {
        payload.sku = form.sku.value.trim();
        await api('/api/admin/products', { method: 'POST', body: payload });
        toast('Product created.', 'success');
      }
      await refreshProducts();
      await drawProducts(main);
    } catch (err) { toast(err.message, 'error'); }
  });
}

async function drawCustomOrders(main) {
  const res = await api('/api/admin/custom-orders');
  const list = res.custom_orders || [];
  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Custom Commissions (${list.length})</h1>
    <div style="display:grid;gap:1.25rem;">
      ${list.map((c) => `
        <div class="admin-panel-box">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:0.75rem;">
            <div>
              <strong style="font-family:var(--font-serif);font-size:1.5rem;">${esc(c.request_code)}</strong>
              <span class="muted" style="margin-left:10px;font-size:0.8rem;">${esc(c.customer_name)} · ${esc(c.customer_email)} · ${esc(c.customer_phone)}</span>
            </div>
            <span class="status-pill status-${esc(c.status)}">${humanStatus(c.status)}</span>
          </div>
          <p style="font-size:0.88rem;color:var(--text-secondary);margin:0 0 0.5rem;">
            <strong>${esc(c.material)}</strong> · ${esc(c.style)} · ${c.teeth_count} teeth (${esc(c.arch)}) · ${esc(c.finish)} · Stones: ${esc(c.stone_option)}
          </p>
          <p class="muted" style="font-size:0.82rem;margin:0 0 0.75rem;">
            Impression: ${esc(c.impression_method)} ${c.impression_notes ? `(${esc(c.impression_notes)})` : ''}<br>
            Special Requests: ${esc(c.special_requests || 'None')}<br>
            Auto-Estimate: ${money(c.estimated_min_cents)} – ${money(c.estimated_max_cents)}
          </p>
          ${(c.reference_images || []).length ? `<div class="upload-previews" style="margin-bottom:1rem;">${c.reference_images.map((u) => `<img src="${esc(u)}" alt="Ref" data-lightbox="${esc(u)}" data-title="${esc(c.request_code)} Reference" style="cursor:pointer;">`).join('')}</div>` : ''}
          <form class="adm-cst-form" data-cid="${c.id}" style="display:grid;grid-template-columns:180px 160px 1fr auto;gap:0.75rem;align-items:end;">
            <label class="field" style="margin:0;"><span>Status</span>
              <select name="status">
                ${['new','reviewing','quoted','approved','in_production','completed','cancelled'].map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${humanStatus(s)}</option>`).join('')}
              </select>
            </label>
            <label class="field" style="margin:0;"><span>Official Quote (USD)</span><input name="quoted_usd" type="number" step="0.01" value="${c.quoted_cents ? (c.quoted_cents / 100).toFixed(2) : ''}" placeholder="595.00"></label>
            <label class="field" style="margin:0;"><span>Atelier Notes</span><input name="admin_notes" value="${esc(c.admin_notes || '')}" placeholder="Sent CAD mockup..."></label>
            <button type="submit" class="btn btn-chrome btn-sm" style="height:44px;">SAVE</button>
          </form>
        </div>`).join('')}
    </div>
  `;
  main.querySelectorAll('.adm-cst-form').forEach((f) => {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = { status: f.status.value, admin_notes: f.admin_notes.value };
      if (f.quoted_usd.value) body.quoted_cents = Math.round(Number(f.quoted_usd.value) * 100);
      try {
        await api(`/api/admin/custom-orders/${f.dataset.cid}`, { method: 'PATCH', body });
        toast('Custom request updated.', 'success');
        await drawCustomOrders(main);
      } catch (err) { toast(err.message, 'error'); }
    });
  });
}

async function drawCustomers(main) {
  const res = await api('/api/admin/customers');
  const rows = res.customers || [];
  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Customers (${rows.length})</h1>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Location</th><th>Orders</th><th>Lifetime Spend</th><th>Joined</th></tr></thead>
        <tbody>
          ${rows.map((u) => `
            <tr>
              <td><strong>${esc(u.full_name)}</strong></td>
              <td>${esc(u.email)}</td>
              <td>${esc(u.phone || '—')}</td>
              <td>${esc([u.shipping_city, u.shipping_country].filter(Boolean).join(', ') || '—')}</td>
              <td>${u.order_count}</td>
              <td>${money(u.total_spent_cents)}</td>
              <td>${formatDate(u.created_at)}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

async function drawReviews(main) {
  const res = await api('/api/admin/reviews');
  const rows = res.reviews || [];
  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Reviews Moderation (${rows.length})</h1>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Author</th><th>Rating</th><th>Review</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr>
              <td><strong>${esc(r.author_name)}</strong><br><span class="muted" style="font-size:0.74rem;">${esc(r.location)}</span></td>
              <td>${'★'.repeat(r.rating)}</td>
              <td><strong>${esc(r.title)}</strong><br><span class="muted">${esc(r.body.slice(0, 120))}</span></td>
              <td>
                <span class="status-pill ${r.is_approved ? 'status-paid' : 'status-cancelled'}">${r.is_approved ? 'Live' : 'Hidden'}</span>
                ${r.is_featured ? '<span class="status-pill status-pending">Featured</span>' : ''}
              </td>
              <td>
                <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                  <button class="btn btn-ghost btn-sm" data-rev-tog="${r.id}" data-val="${!r.is_approved}">${r.is_approved ? 'Hide' : 'Approve'}</button>
                  <button class="btn btn-ghost btn-sm" data-rev-feat="${r.id}" data-val="${!r.is_featured}">${r.is_featured ? 'Unfeature' : 'Feature'}</button>
                  <button class="btn btn-danger" data-rev-del="${r.id}">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  main.querySelectorAll('[data-rev-tog]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/reviews/${b.dataset.revTog}`, { method: 'PATCH', body: { is_approved: b.dataset.val === 'true' } });
    await drawReviews(main);
  }));
  main.querySelectorAll('[data-rev-feat]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/reviews/${b.dataset.revFeat}`, { method: 'PATCH', body: { is_featured: b.dataset.val === 'true' } });
    await drawReviews(main);
  }));
  main.querySelectorAll('[data-rev-del]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/reviews/${b.dataset.revDel}`, { method: 'DELETE' });
    await drawReviews(main);
  }));
}

async function drawDiscounts(main) {
  const res = await api('/api/admin/discounts');
  const rows = res.discounts || [];
  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Discount Codes (${rows.length})</h1>
    <form id="adm-disc-form" class="admin-panel-box" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:0.75rem;align-items:end;margin-bottom:1.5rem;">
      <label class="field" style="margin:0;"><span>Code *</span><input name="code" required placeholder="SLYR20" style="text-transform:uppercase;"></label>
      <label class="field" style="margin:0;"><span>Type</span><select name="discount_type"><option value="percent">Percent (%)</option><option value="fixed">Fixed (USD)</option></select></label>
      <label class="field" style="margin:0;"><span>Value *</span><input name="value" type="number" min="1" required placeholder="20"></label>
      <label class="field" style="margin:0;"><span>Min Spend (USD)</span><input name="min_usd" type="number" min="0" value="0"></label>
      <label class="field" style="margin:0;"><span>Description</span><input name="description" placeholder="VIP drop code"></label>
      <button type="submit" class="btn btn-chrome btn-sm" style="height:44px;">CREATE</button>
    </form>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Code</th><th>Offer</th><th>Min Spend</th><th>Uses</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${rows.map((d) => `
            <tr>
              <td><code>${esc(d.code)}</code></td>
              <td>${d.discount_type === 'percent' ? `${d.value}% OFF` : `${money(d.value)} OFF`}<br><span class="muted" style="font-size:0.74rem;">${esc(d.description)}</span></td>
              <td>${money(d.min_subtotal_cents)}</td>
              <td>${d.uses_count}${d.max_uses ? ` / ${d.max_uses}` : ''}</td>
              <td><span class="status-pill ${d.is_active ? 'status-paid' : 'status-cancelled'}">${d.is_active ? 'Active' : 'Paused'}</span></td>
              <td>
                <div style="display:flex;gap:0.4rem;">
                  <button class="btn btn-ghost btn-sm" data-dtog="${d.id}" data-val="${!d.is_active}">${d.is_active ? 'Pause' : 'Enable'}</button>
                  <button class="btn btn-danger" data-ddel="${d.id}">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  document.getElementById('adm-disc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const type = f.discount_type.value;
    try {
      await api('/api/admin/discounts', {
        method: 'POST',
        body: {
          code: f.code.value.trim().toUpperCase(),
          discount_type: type,
          value: type === 'percent' ? Number(f.value.value) : Math.round(Number(f.value.value) * 100),
          min_subtotal_cents: Math.round(Number(f.min_usd.value || 0) * 100),
          description: f.description.value.trim(),
        },
      });
      toast('Discount code created.', 'success');
      await drawDiscounts(main);
    } catch (err) { toast(err.message, 'error'); }
  });
  main.querySelectorAll('[data-dtog]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/discounts/${b.dataset.dtog}`, { method: 'PATCH', body: { is_active: b.dataset.val === 'true' } });
    await drawDiscounts(main);
  }));
  main.querySelectorAll('[data-ddel]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/discounts/${b.dataset.ddel}`, { method: 'DELETE' });
    await drawDiscounts(main);
  }));
}

async function drawInquiries(main) {
  const res = await api('/api/admin/inquiries');
  const msgs = res.messages || [];
  const subs = res.subscribers || [];
  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 1.5rem;">Inbox (${msgs.length}) &amp; Subscribers (${subs.length})</h1>
    <div class="data-table-wrap" style="margin-bottom:2rem;">
      <table class="data-table">
        <thead><tr><th>From</th><th>Subject</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${msgs.map((m) => `
            <tr>
              <td><strong>${esc(m.name)}</strong><br><span class="muted" style="font-size:0.74rem;">${esc(m.email)}</span></td>
              <td>${esc(m.subject)}</td>
              <td style="max-width:340px;">${esc(m.message)}</td>
              <td><span class="status-pill status-${esc(m.status === 'new' ? 'new' : 'paid')}">${humanStatus(m.status)}</span></td>
              <td><button class="btn btn-ghost btn-sm" data-mrep="${m.id}">Mark Replied</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="admin-panel-box">
      <span class="eyebrow muted" style="display:block;margin-bottom:0.85rem;">NEWSLETTER SUBSCRIBERS</span>
      <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
        ${subs.map((s) => `<span class="chip-btn" style="text-transform:none;">${esc(s.email)}</span>`).join('')}
      </div>
    </div>`;
  main.querySelectorAll('[data-mrep]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/inquiries/${b.dataset.mrep}`, { method: 'PATCH', body: { status: 'replied' } });
    await drawInquiries(main);
  }));
}
