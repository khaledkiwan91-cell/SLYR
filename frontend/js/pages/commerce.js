// SLYR® Commerce Pages: Checkout, Order Confirmation, Order Tracking & Customer Account
import { api, esc, formatDate, humanStatus, money, toast } from '../api.js';
import { refreshCart, refreshWishlist, state, syncHeaderIndicators } from '../store.js';
import { arrowRightSvg, openAuthModal, productCardHtml } from '../ui.js';

const PROD_STEPS = [
  { id: 'received', label: 'Received' },
  { id: 'impression_kit_sent', label: 'Kit Sent' },
  { id: 'impression_received', label: 'Mold OK' },
  { id: 'wax_casting', label: 'Casting' },
  { id: 'finishing', label: 'Finishing' },
  { id: 'quality_check', label: 'QC Pass' },
  { id: 'ready', label: 'Ready' },
];

export async function renderCheckout(app, navigate) {
  await refreshCart();
  const items = state.cart.items || [];
  if (!items.length) {
    app.innerHTML = `
      <section class="page-banner"><div class="container">
        <h1>Checkout</h1>
        <div class="empty-state" style="margin-top:2rem;">
          <h3>Your Vault Bag Is Empty</h3>
          <p>Add a piece from our collection before checking out.</p>
          <a href="/shop" data-link class="btn btn-chrome">SHOP COLLECTIONS</a>
        </div>
      </div></section>`;
    return;
  }

  const methods = state.config?.payment_methods || [];
  let selectedMethod = methods.find((m) => m.enabled)?.id || 'bank_transfer';
  let appliedDiscount = null;

  const subtotal = state.cart.subtotal_cents;
  const computeTotals = () => {
    const disc = appliedDiscount ? appliedDiscount.discount_cents : 0;
    const afterDisc = Math.max(0, subtotal - disc);
    const ship = selectedMethod === 'studio_pickup' ? 0 : afterDisc >= (state.config?.free_shipping_threshold_cents || 35000) ? 0 : (state.config?.standard_shipping_cents || 2500);
    return { disc, ship, total: afterDisc + ship };
  };

  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Checkout</span></div>
        <span class="section-kicker">SECURE ORDER RESERVATION</span>
        <h1>Complete Your <em>Order.</em></h1>
      </div>
    </section>

    <section class="section" style="padding-top:2.5rem;">
      <div class="container">
        <div id="checkout-result"></div>
        <form id="checkout-form" class="custom-layout" style="grid-template-columns:1.15fr 0.85fr;">
          <div>
            <div class="builder-card">
              <div class="builder-step-head"><span class="num">01</span><h3>Contact &amp; Shipping Information</h3></div>
              <div class="field-row">
                <label class="field"><span>Full Name *</span><input name="customer_name" required value="${esc(state.user?.full_name || '')}"></label>
                <label class="field"><span>Email Address *</span><input type="email" name="customer_email" required value="${esc(state.user?.email || '')}"></label>
              </div>
              <label class="field"><span>Phone / WhatsApp (+20 Egypt)</span><input name="customer_phone" type="tel" value="${esc(state.user?.phone || '')}" placeholder="01012345678" aria-describedby="phone-hint"></label>
              <label class="field"><span>Street Address *</span><input name="shipping_address" required value="${esc(state.user?.shipping_address || '')}" placeholder="12 Abbas El Akkad St., Nasr City"></label>
              <div class="field-row">
                <label class="field"><span>City *</span><input name="shipping_city" list="cairo-areas" required value="${esc(state.user?.shipping_city || '')}" placeholder="Cairo"></label>
                <label class="field"><span>Country *</span><input name="shipping_country" required value="${esc(state.user?.shipping_country || 'Egypt')}" placeholder="Egypt"></label>
              </div>
              <datalist id="cairo-areas">
                <option value="Cairo">
                <option value="Nasr City">
                <option value="Heliopolis">
                <option value="New Cairo">
                <option value="Maadi">
                <option value="Zamalek">
                <option value="Dokki">
                <option value="Mohandessin">
                <option value="6th of October">
                <option value="Sheikh Zayed">
                <option value="Downtown Cairo">
              </datalist>
              <label class="field"><span>Postal / ZIP Code</span><input name="shipping_postal" value="${esc(state.user?.shipping_postal || '')}" placeholder="11765" inputmode="numeric" pattern="[0-9]{5}" title="Enter a 5-digit Egyptian postal code (e.g., 11765)"></label>
              <label class="field"><span>Order Notes (Optional)</span><textarea name="notes" rows="2" placeholder="Delivery instructions, event deadline, or studio fit note..."></textarea></label>
            </div>

            <div class="builder-card">
              <div class="builder-step-head"><span class="num">02</span><h3>Payment Method</h3></div>
              <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 1.2rem;line-height:1.6;">
                SLYR® never simulates fake card payments. Select an active reservation method below (Stripe live checkout activates automatically once <code>STRIPE_SECRET_KEY</code> is added to <code>.env</code>).
              </p>
              ${methods.map((m) => `
                <label class="pay-option ${m.id === selectedMethod ? 'active' : ''} ${!m.enabled ? 'disabled' : ''}" data-pay-opt="${m.id}">
                  <input type="radio" name="payment_method" value="${m.id}" ${m.id === selectedMethod ? 'checked' : ''} ${!m.enabled ? 'disabled' : ''} style="display:none;">
                  <div class="pay-option-head">
                    <strong>${esc(m.label)}</strong>
                    <span class="status-pill ${m.enabled ? 'status-paid' : 'status-cancelled'}">${esc(m.badge)}</span>
                  </div>
                  <small style="color:var(--text-muted);font-size:0.78rem;line-height:1.5;display:block;">${esc(m.description)}</small>
                </label>`).join('')}
            </div>
          </div>

          <aside class="summary-sticky">
            <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">ORDER SUMMARY (${state.cart.count})</span>
            <div style="display:grid;gap:0.85rem;margin-bottom:1.25rem;max-height:280px;overflow-y:auto;">
              ${items.map((it) => `
                <div style="display:grid;grid-template-columns:56px 1fr auto;gap:0.85rem;align-items:center;">
                  <img src="${esc(it.image)}" alt="" style="width:56px;height:68px;object-fit:cover;border:1px solid var(--border-hairline);">
                  <div>
                    <div style="font-family:var(--font-serif);font-size:1.05rem;">${esc(it.name)}</div>
                    <div class="muted" style="font-size:0.72rem;">Qty ${it.quantity} · ${esc(it.selected_finish)} · ${esc(it.selected_teeth)}</div>
                  </div>
                  <div style="font-size:0.84rem;font-variant-numeric:tabular-nums;">${money(it.line_total_cents)}</div>
                </div>`).join('')}
            </div>

            <div style="display:flex;gap:0.5rem;margin-bottom:1.2rem;">
              <input id="ck-discount-input" type="text" class="input-minimal" style="flex:1;text-transform:uppercase;" placeholder="Discount code (e.g. ATTITUDE10)">
              <button type="button" id="ck-apply-disc" class="btn btn-outline btn-sm">APPLY</button>
            </div>
            <div id="ck-disc-msg" style="font-size:0.78rem;margin-bottom:0.8rem;"></div>

            <div class="summary-row"><span>Subtotal</span><strong id="ck-sub">${money(subtotal)}</strong></div>
            <div class="summary-row"><span>Discount</span><strong id="ck-disc">—</strong></div>
            <div class="summary-row"><span>Insured Shipping</span><strong id="ck-ship">—</strong></div>
            <div class="summary-row" style="border-bottom:none;padding-top:1rem;">
              <span style="color:#fff;letter-spacing:0.18em;text-transform:uppercase;font-size:0.74rem;">Total</span>
              <strong id="ck-total" style="font-family:var(--font-serif);font-size:1.9rem;color:var(--chrome-light);"></strong>
            </div>
            <div class="summary-row" style="border-top:1px solid var(--border-hairline);border-bottom:none;padding-top:0.75rem;margin-bottom:0.75rem;">
              <span style="color:var(--status-paid);letter-spacing:0.16em;text-transform:uppercase;font-size:0.7rem;">50% Deposit Due</span>
              <strong id="ck-deposit" style="color:var(--status-paid);font-size:1.05rem;"></strong>
            </div>

            <div id="ck-error" class="form-error" role="alert"></div>
            <button type="submit" id="ck-submit-btn" class="btn btn-chrome btn-full">PLACE ORDER ${arrowRightSvg}</button>
          </aside>
        </form>
      </div>
    </section>
  `;

  const syncTotals = () => {
    const { disc, ship, total } = computeTotals();
    document.getElementById('ck-disc').textContent = disc ? `−${money(disc)}` : '—';
    document.getElementById('ck-ship').textContent = ship === 0 ? 'Complimentary' : money(ship);
    document.getElementById('ck-total').textContent = money(total);
    const depEl = document.getElementById('ck-deposit');
    if (depEl) depEl.textContent = money(Math.round(total / 2));
  };
  syncTotals();

  app.querySelectorAll('[data-pay-opt]').forEach((lbl) => {
    if (lbl.classList.contains('disabled')) return;
    lbl.addEventListener('click', () => {
      selectedMethod = lbl.dataset.payOpt;
      app.querySelectorAll('[data-pay-opt]').forEach((l) => l.classList.toggle('active', l === lbl));
      syncTotals();
    });
  });

  document.getElementById('ck-apply-disc')?.addEventListener('click', async () => {
    const code = document.getElementById('ck-discount-input').value.trim();
    const msg = document.getElementById('ck-disc-msg');
    if (!code) return;
    try {
      const r = await api('/api/discounts/validate', { method: 'POST', body: { code, subtotal_cents: subtotal } });
      appliedDiscount = r;
      msg.textContent = `Applied ${r.code}: −${money(r.discount_cents)} (${r.description})`;
      msg.style.color = 'var(--status-paid)';
      syncTotals();
    } catch (err) {
      appliedDiscount = null;
      msg.textContent = err.message;
      msg.style.color = 'var(--status-warn)';
      syncTotals();
    }
  });

  document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('ck-error');
    const btn = document.getElementById('ck-submit-btn');
    errEl.textContent = '';
    btn.disabled = true;

    const fd = new FormData(e.target);
    const rawPhone = String(fd.get('customer_phone') || '').trim().replace(/[\s\-()]/g, '');
    if (rawPhone && !/^(?:\+20|0)1[0125]\d{8}$/.test(rawPhone)) {
      errEl.textContent = 'Please enter a valid Egyptian mobile number starting with 010, 011, 012, or 015 (e.g., 01012345678 or +201012345678).';
      btn.disabled = false;
      return;
    }
    try {
      const res = await api('/api/orders', {
        method: 'POST',
        body: {
          customer_name: fd.get('customer_name'),
          customer_email: fd.get('customer_email'),
          customer_phone: fd.get('customer_phone'),
          shipping_address: fd.get('shipping_address'),
          shipping_city: fd.get('shipping_city'),
          shipping_country: fd.get('shipping_country'),
          shipping_postal: fd.get('shipping_postal'),
          payment_method: selectedMethod,
          discount_code: appliedDiscount?.code || '',
          notes: fd.get('notes'),
        },
      });
      await refreshCart();
      syncHeaderIndicators();
      if (res.stripe_checkout_url) {
        window.location.href = res.stripe_checkout_url;
        return;
      }
      const o = res.order;
      e.target.hidden = true;
      document.getElementById('checkout-result').innerHTML = `
        <div class="card-box" style="max-width:760px;margin:0 auto;border-color:rgba(127,212,168,0.4);">
          <span class="status-pill status-paid" style="margin-bottom:0.85rem;">ORDER RESERVED</span>
          <h2 class="section-title" style="font-size:2.6rem;margin-bottom:0.5rem;">Thank You, <em>${esc(o.customer_name)}.</em></h2>
          <p class="section-subtitle" style="margin-bottom:1.5rem;">
            Your order <strong>${esc(o.order_number)}</strong> has been recorded in our database. Payment status is honestly marked <strong>${humanStatus(o.payment_status)}</strong> — no online card was charged.
          </p>
          <div class="summary-row"><span>Order Number</span><strong>${esc(o.order_number)}</strong></div>
          <div class="summary-row"><span>Payment Method</span><strong>${humanStatus(o.payment_method)}</strong></div>
          <div class="summary-row"><span>Payment Status</span><span class="status-pill status-${esc(o.payment_status)}">${humanStatus(o.payment_status)}</span></div>
          <div class="summary-row"><span>Production Status</span><span class="status-pill status-${esc(o.production_status)}">${humanStatus(o.production_status)}</span></div>
          <div class="summary-row"><span>Estimated Delivery</span><strong>${esc(o.estimated_delivery || 'TBD')}</strong></div>
          <div class="summary-row" style="border-bottom:none;"><span>Total</span><strong style="font-family:var(--font-serif);font-size:1.6rem;">${money(o.total_cents)}</strong></div>
          <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:1.75rem;">
            <a href="/track?order=${encodeURIComponent(o.order_number)}&email=${encodeURIComponent(o.customer_email)}" data-link class="btn btn-chrome">TRACK THIS ORDER ${arrowRightSvg}</a>
            <a href="/shop" data-link class="btn btn-outline">CONTINUE SHOPPING</a>
          </div>
        </div>`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast(`Order ${o.order_number} reserved.`, 'success');
    } catch (err) {
      errEl.textContent = err.message;
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

export async function renderTrack(app, query) {
  const initOrder = query.get('order') || '';
  const initEmail = query.get('email') || state.user?.email || '';

  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Order Tracking</span></div>
        <span class="section-kicker">LIVE ATELIER STATUS</span>
        <h1>Track Your <em>Order.</em></h1>
        <p class="section-subtitle">Enter your order number and email to view real-time payment, casting, shipping status, and tracking number.</p>
      </div>
    </section>
    <section class="section" style="padding-top:2.5rem;">
      <div class="container" style="max-width:960px;">
        <form id="track-form" class="card-box" style="display:grid;grid-template-columns:1fr 1fr auto;gap:1rem;align-items:end;margin-bottom:2rem;">
          <label class="field" style="margin:0;"><span>Order Number</span><input name="order_number" required value="${esc(initOrder)}" placeholder="e.g., SLYR-2026-NV82K"></label>
          <label class="field" style="margin:0;"><span>Email Address</span><input type="email" name="email" required value="${esc(initEmail)}" placeholder="naya@example.com"></label>
          <button type="submit" class="btn btn-chrome" style="height:46px;">TRACK</button>
        </form>
        <p class="eyebrow muted" style="margin-bottom:1.5rem;">SAMPLE TRACKING: <code>SLYR-2026-NV82K</code> · <code>naya@example.com</code></p>
        <div id="track-output"></div>
      </div>
    </section>
  `;

  const lookup = async (num, email) => {
    const out = document.getElementById('track-output');
    try {
      const res = await api(`/api/track?order_number=${encodeURIComponent(num)}&email=${encodeURIComponent(email)}`);
      const o = res.order;
      const curIdx = PROD_STEPS.findIndex((s) => s.id === o.production_status);
      out.innerHTML = `
        <div class="card-box">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;padding-bottom:1.25rem;border-bottom:1px solid var(--border-hairline);">
            <div>
              <span class="eyebrow muted">ORDER NUMBER</span>
              <h2 style="font-family:var(--font-serif);font-size:2.2rem;font-weight:400;margin:4px 0 0;">${esc(o.order_number)}</h2>
            </div>
            <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;">
              <span class="status-pill status-${esc(o.payment_status)}">PAY: ${humanStatus(o.payment_status)}</span>
              <span class="status-pill status-${esc(o.production_status)}">${humanStatus(o.production_status)}</span>
              <span class="status-pill status-${esc(o.shipping_status)}">SHIP: ${humanStatus(o.shipping_status)}</span>
            </div>
          </div>

          <div class="kpi-grid" style="margin:1.5rem 0;">
            <div class="kpi-card"><div class="label">Tracking Number</div><div style="font-size:1.05rem;margin-top:8px;">${esc(o.tracking_number || 'Assigned on Dispatch')}</div></div>
            <div class="kpi-card"><div class="label">Est. Delivery</div><div style="font-size:1.05rem;margin-top:8px;">${esc(o.estimated_delivery || 'TBD')}</div></div>
            <div class="kpi-card"><div class="label">Order Total</div><div style="font-size:1.15rem;margin-top:8px;">${money(o.total_cents)}</div></div>
            <div class="kpi-card"><div class="label">Destination</div><div style="font-size:0.95rem;margin-top:8px;">${esc(o.shipping_city)}, ${esc(o.shipping_country)}</div></div>
          </div>

          <span class="eyebrow muted">PRODUCTION PIPELINE</span>
          <div class="track-steps">
            ${PROD_STEPS.map((s, i) => `
              <div class="track-step ${i < curIdx ? 'done' : i === curIdx ? 'current' : ''}">
                <div style="font-family:var(--font-serif);font-size:1.25rem;">0${i + 1}</div>
                <small>${s.label}</small>
              </div>`).join('')}
          </div>

          <h3 style="font-family:var(--font-serif);font-size:1.45rem;font-weight:400;margin:1.5rem 0 0.5rem;">Order Timeline</h3>
          <div class="timeline">
            ${(o.events || []).map((ev) => `
              <div class="timeline-item">
                <h4>${esc(ev.title)} <span class="muted" style="font-weight:400;font-size:0.75rem;margin-left:8px;">${formatDate(ev.created_at)}</span></h4>
                ${ev.detail ? `<p>${esc(ev.detail)}</p>` : ''}
              </div>`).join('')}
          </div>

          <h3 style="font-family:var(--font-serif);font-size:1.45rem;font-weight:400;margin:1.5rem 0 0.75rem;">Pieces In This Order</h3>
          ${(o.items || []).map((it) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.75rem 0;border-top:1px solid var(--border-hairline);font-size:0.88rem;">
              <div><strong>${esc(it.product_name)}</strong> × ${it.quantity} <span class="muted">(${esc(it.selected_design)} · ${esc(it.selected_finish)} · ${esc(it.selected_teeth)})</span></div>
              <div>${money(it.unit_price_cents * it.quantity)}</div>
            </div>`).join('')}
        </div>`;
    } catch (err) {
      out.innerHTML = `<div class="form-error card-box">${esc(err.message)}</div>`;
    }
  };

  document.getElementById('track-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    lookup(fd.get('order_number'), fd.get('email'));
  });
  if (initOrder && initEmail) await lookup(initOrder, initEmail);
}

export async function renderAccount(app, navigate) {
  if (!state.user) {
    app.innerHTML = `
      <section class="page-banner"><div class="container">
        <span class="section-kicker">MEMBER VAULT</span>
        <h1>Sign In To <em>SLYR®.</em></h1>
        <p class="section-subtitle">Access your order history, live tracking, custom quotes, saved wishlist, and shipping profile.</p>
        <div style="display:flex;gap:1rem;margin-top:2rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-chrome" id="acct-login-btn">SIGN IN</button>
          <button type="button" class="btn btn-outline" id="acct-reg-btn">CREATE ACCOUNT</button>
        </div>
      </div></section>`;
    document.getElementById('acct-login-btn')?.addEventListener('click', () => openAuthModal('login', () => renderAccount(app, navigate)));
    document.getElementById('acct-reg-btn')?.addEventListener('click', () => openAuthModal('register', () => renderAccount(app, navigate)));
    return;
  }

  let tab = 'orders';
  const [ordersRes, customRes, wishItems] = await Promise.all([
    api('/api/orders/mine').catch(() => ({ orders: [] })),
    api('/api/custom-orders/mine').catch(() => ({ custom_orders: [] })),
    refreshWishlist(),
  ]);
  const orders = ordersRes.orders || [];
  const customOrders = customRes.custom_orders || [];

  const draw = () => {
    app.innerHTML = `
      <section class="page-banner">
        <div class="container" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1.5rem;">
          <div>
            <span class="section-kicker">${state.user.role === 'admin' ? 'ATELIER ADMINISTRATOR' : 'MEMBER ACCOUNT'}</span>
            <h1>Welcome, <em>${esc(state.user.full_name.split(' ')[0])}.</em></h1>
            <p class="muted" style="margin:0;">${esc(state.user.email)}</p>
          </div>
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
            ${state.user.role === 'admin' ? `<a href="/admin" data-link class="btn btn-burgundy btn-sm">OPEN ADMIN DASHBOARD</a>` : ''}
            <button type="button" id="btn-logout" class="btn btn-outline btn-sm">SIGN OUT</button>
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:2rem;">
        <div class="container">
          <div class="dash-tabs">
            <button type="button" class="dash-tab ${tab === 'orders' ? 'active' : ''}" data-atab="orders">Orders (${orders.length})</button>
            <button type="button" class="dash-tab ${tab === 'custom' ? 'active' : ''}" data-atab="custom">Custom Requests (${customOrders.length})</button>
            <button type="button" class="dash-tab ${tab === 'wishlist' ? 'active' : ''}" data-atab="wishlist">Wishlist (${wishItems.length})</button>
            <button type="button" class="dash-tab ${tab === 'profile' ? 'active' : ''}" data-atab="profile">Profile &amp; Security</button>
          </div>

          <div id="acct-tab-body"></div>
        </div>
      </section>
    `;

    const body = document.getElementById('acct-tab-body');
    if (tab === 'orders') {
      body.innerHTML = orders.length ? orders.map((o) => `
        <div class="card-box" style="margin-bottom:1.25rem;">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1rem;">
            <div>
              <strong style="font-family:var(--font-serif);font-size:1.5rem;">${esc(o.order_number)}</strong>
              <span class="muted" style="margin-left:10px;font-size:0.8rem;">${formatDate(o.created_at)}</span>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <span class="status-pill status-${esc(o.payment_status)}">${humanStatus(o.payment_status)}</span>
              <span class="status-pill status-${esc(o.production_status)}">${humanStatus(o.production_status)}</span>
              <span class="status-pill status-${esc(o.shipping_status)}">${humanStatus(o.shipping_status)}</span>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;">
            <span style="font-size:0.88rem;color:var(--text-secondary);">${o.items.map((i) => `${esc(i.product_name)} ×${i.quantity}`).join(', ')}</span>
            <div style="display:flex;gap:1.2rem;align-items:center;">
              <strong>${money(o.total_cents)}</strong>
              <a href="/track?order=${encodeURIComponent(o.order_number)}&email=${encodeURIComponent(o.customer_email)}" data-link class="hairline-link">TRACK ${arrowRightSvg}</a>
            </div>
          </div>
        </div>`).join('') : `<div class="empty-state"><h3>No Orders Yet</h3><p>When you place an order, it will appear here with live tracking.</p><a href="/shop" data-link class="btn btn-chrome btn-sm">EXPLORE SHOP</a></div>`;
    } else if (tab === 'custom') {
      body.innerHTML = customOrders.length ? customOrders.map((c) => `
        <div class="card-box" style="margin-bottom:1.25rem;">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:0.75rem;">
            <strong style="font-family:var(--font-serif);font-size:1.5rem;">${esc(c.request_code)}</strong>
            <span class="status-pill status-${esc(c.status)}">${humanStatus(c.status)}</span>
          </div>
          <p style="font-size:0.88rem;color:var(--text-secondary);margin:0 0 0.6rem;">${esc(c.material)} · ${esc(c.style)} · ${c.teeth_count} teeth (${esc(c.arch)}) · ${esc(c.finish)}</p>
          <div style="font-size:0.84rem;">
            Estimate: ${money(c.estimated_min_cents)} – ${money(c.estimated_max_cents)}
            ${c.quoted_cents ? ` · <strong style="color:var(--status-paid);">Official Quote: ${money(c.quoted_cents)}</strong>` : ''}
          </div>
          ${c.admin_notes ? `<p class="muted" style="font-size:0.8rem;margin:0.5rem 0 0;">Atelier Note: ${esc(c.admin_notes)}</p>` : ''}
        </div>`).join('') : `<div class="empty-state"><h3>No Custom Requests</h3><p>Start a 1-of-1 commission with our interactive builder.</p><a href="/custom" data-link class="btn btn-chrome btn-sm">CUSTOM BUILDER</a></div>`;
    } else if (tab === 'wishlist') {
      body.innerHTML = wishItems.length
        ? `<div class="products-grid cols-3">${wishItems.map(productCardHtml).join('')}</div>`
        : `<div class="empty-state"><h3>Your Wishlist Is Empty</h3><p>Tap the heart icon on any piece to save it here.</p><a href="/shop" data-link class="btn btn-chrome btn-sm">BROWSE COLLECTION</a></div>`;
    } else {
      body.innerHTML = `
        <div class="field-row" style="align-items:start;">
          <form id="acct-profile-form" class="card-box">
            <h3 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1.2rem;">Shipping &amp; Contact</h3>
            <label class="field"><span>Full Name</span><input name="full_name" value="${esc(state.user.full_name)}"></label>
            <label class="field"><span>Phone</span><input name="phone" value="${esc(state.user.phone)}"></label>
            <label class="field"><span>Address</span><input name="shipping_address" value="${esc(state.user.shipping_address)}"></label>
            <div class="field-row">
              <label class="field"><span>City</span><input name="shipping_city" value="${esc(state.user.shipping_city)}"></label>
              <label class="field"><span>Country</span><input name="shipping_country" value="${esc(state.user.shipping_country)}"></label>
            </div>
            <label class="field"><span>Postal Code</span><input name="shipping_postal" value="${esc(state.user.shipping_postal)}"></label>
            <button type="submit" class="btn btn-chrome btn-sm">SAVE PROFILE</button>
          </form>
          <form id="acct-pw-form" class="card-box">
            <h3 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1.2rem;">Update Password</h3>
            <label class="field"><span>Current Password</span><input type="password" name="current_password" required></label>
            <label class="field"><span>New Password (min 8 chars)</span><input type="password" name="new_password" required minlength="8"></label>
            <button type="submit" class="btn btn-outline btn-sm">UPDATE PASSWORD</button>
          </form>
        </div>`;
      document.getElementById('acct-profile-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/auth/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.target).entries()) });
          state.user = res.user;
          toast('Profile updated.', 'success');
        } catch (err) { toast(err.message, 'error'); }
      });
      document.getElementById('acct-pw-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('/api/auth/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target).entries()) });
          e.target.reset();
          toast('Password updated successfully.', 'success');
        } catch (err) { toast(err.message, 'error'); }
      });
    }

    app.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.atab; draw(); }));
    document.getElementById('btn-logout')?.addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      state.user = null;
      state.wishlistIds = new Set();
      syncHeaderIndicators();
      toast('Signed out.', 'info');
      navigate('/');
    });
  };
  draw();
}
