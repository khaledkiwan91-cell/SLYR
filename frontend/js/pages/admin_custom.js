// SLYR® Admin Modules: Silver Market Rates, Custom Pricing Settings, Custom Orders & Vodafone Cash Payment Management
import { api, esc, formatDate, humanStatus, money, toast } from '../api.js';

const ORDER_STATUSES = [
  'custom_request_submitted',
  'awaiting_quote_review',
  'quote_approved',
  'awaiting_deposit',
  'payment_verification',
  'deposit_confirmed',
  'in_production',
  'ready_for_delivery',
  'shipped',
  'delivered',
  'remaining_balance_due',
  'fully_paid',
];

export async function drawSilverRates(main) {
  const res = await api('/api/admin/silver-rates');
  const current = res.current;
  const history = res.history || [];

  main.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1.75rem;flex-wrap:wrap;gap:1rem;">
      <div>
        <span class="eyebrow muted">MANUAL PRICING INPUT</span>
        <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:4px 0 0;">Silver Market Rates</h1>
      </div>
      <span class="status-pill status-pending">MANUAL 925 RATE</span>
    </div>

    <div class="kpi-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:1.75rem;">
      <div class="kpi-card">
        <div class="label">Current 925 Silver Price / Gram</div>
        <div class="value">${current ? `${current.price_per_gram_egp} EGP` : '—'}</div>
        <div class="sub">Manually entered — not an automated live feed.</div>
      </div>
      <div class="kpi-card">
        <div class="label">Last Updated</div>
        <div class="value" style="font-size:1.5rem;">${current ? formatDate(current.created_at) : '—'}</div>
        <div class="sub">${current ? esc(current.note || '') : ''}</div>
      </div>
    </div>

    <form id="adm-rate-form" class="admin-panel-box" style="display:grid;grid-template-columns:220px 1fr auto;gap:0.85rem;align-items:end;margin-bottom:1.75rem;">
      <label class="field" style="margin:0;"><span>New 925 Price / Gram (EGP) *</span><input name="price_per_gram_egp" type="number" step="0.5" min="1" required value="${current ? current.price_per_gram_egp : 65}"></label>
      <label class="field" style="margin:0;"><span>Update Note</span><input name="note" placeholder="e.g., Local market update"></label>
      <button type="submit" class="btn btn-chrome btn-sm" style="height:44px;">UPDATE RATE</button>
    </form>

    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Price / Gram (EGP)</th><th>Note</th><th>Updated By</th><th>Date</th></tr></thead>
        <tbody>
          ${history.map((h) => `
            <tr>
              <td><strong>${h.price_per_gram_egp} EGP</strong></td>
              <td>${esc(h.note || '—')}</td>
              <td>${esc(h.updated_by || 'admin')}</td>
              <td>${esc(h.created_at.replace('T', ' ').slice(0, 19))}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('adm-rate-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('/api/admin/silver-rates', {
        method: 'POST',
        body: { price_per_gram_egp: Number(f.price_per_gram_egp.value), note: f.note.value },
      });
      toast('925 silver rate updated & logged.', 'success');
      await drawSilverRates(main);
    } catch (err) { toast(err.message, 'error'); }
  });
}

export async function drawPricingSettings(main) {
  const res = await api('/api/admin/pricing-settings');
  const s = res.settings;

  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 0.5rem;">Custom Pricing Settings</h1>
    <p class="muted" style="font-size:0.86rem;margin:0 0 1.75rem;">Formula: (Weight × 925 Silver Rate) + Manufacturing + Style Complexity + Finishing + Stone Setting + Business Margin %.</p>

    <form id="adm-pricing-form" style="display:grid;gap:1.5rem;">
      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">CORE FEES &amp; MARGIN</span>
        <div class="field-row" style="grid-template-columns:repeat(3,1fr);">
          <label class="field"><span>Manufacturing Fee (EGP)</span><input name="manufacturing_fee_egp" type="number" step="1" value="${s.manufacturing_fee_egp}"></label>
          <label class="field"><span>Business Margin (%)</span><input name="margin_percent" type="number" step="0.5" value="${s.margin_percent}"></label>
          <label class="field"><span>Minimum Order Price (EGP)</span><input name="min_order_egp" type="number" step="1" value="${s.min_order_egp}"></label>
        </div>
        <label class="field"><span>Remaining 50% Balance Timing Message</span><input name="remaining_balance_timing" value="${esc(s.remaining_balance_timing)}"></label>
      </div>

      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">ESTIMATED WEIGHT PER TOOTH (GRAMS) BY STYLE</span>
        <div class="field-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));">
          ${Object.entries(s.style_weights || {}).map(([k, v]) => `
            <label class="field"><span>${esc(k)} (g/tooth)</span><input data-sw="${esc(k)}" type="number" step="0.05" value="${v}"></label>
          `).join('')}
        </div>
      </div>

      <div class="admin-panel-box">
        <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">DESIGN COMPLEXITY FEES (EGP)</span>
        <div class="field-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));">
          ${Object.entries(s.style_fees || {}).map(([k, v]) => `
            <label class="field"><span>${esc(k)}</span><input data-sf="${esc(k)}" type="number" step="1" value="${v}"></label>
          `).join('')}
        </div>
      </div>

      <div class="field-row" style="align-items:start;">
        <div class="admin-panel-box">
          <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">FINISHING FEES (EGP)</span>
          ${Object.entries(s.finishing_fees || {}).map(([k, v]) => `
            <label class="field"><span>${esc(k)}</span><input data-ff="${esc(k)}" type="number" step="1" value="${v}"></label>
          `).join('')}
        </div>
        <div class="admin-panel-box">
          <span class="eyebrow muted" style="display:block;margin-bottom:1rem;">STONE SETTING FEES (EGP)</span>
          ${Object.entries(s.stone_fees || {}).map(([k, v]) => `
            <label class="field"><span>${esc(k)}</span><input data-stf="${esc(k)}" type="number" step="1" value="${v}"></label>
          `).join('')}
        </div>
      </div>

      <div>
        <button type="submit" class="btn btn-chrome">SAVE PRICING SETTINGS</button>
      </div>
    </form>
  `;

  document.getElementById('adm-pricing-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const readMap = (attr) => {
      const out = {};
      f.querySelectorAll(`[${attr}]`).forEach((inp) => { out[inp.getAttribute(attr)] = Number(inp.value || 0); });
      return out;
    };
    try {
      await api('/api/admin/pricing-settings', {
        method: 'PUT',
        body: {
          manufacturing_fee_egp: Number(f.manufacturing_fee_egp.value || 0),
          margin_percent: Number(f.margin_percent.value || 0),
          min_order_egp: Number(f.min_order_egp.value || 0),
          remaining_balance_timing: f.remaining_balance_timing.value.trim(),
          style_weights: readMap('data-sw'),
          style_fees: readMap('data-sf'),
          finishing_fees: readMap('data-ff'),
          stone_fees: readMap('data-stf'),
        },
      });
      toast('Custom pricing settings saved.', 'success');
      await drawPricingSettings(main);
    } catch (err) { toast(err.message, 'error'); }
  });
}

export async function drawPaymentManagement(main) {
  const res = await api('/api/admin/custom-orders');
  const list = res.custom_orders || [];

  main.innerHTML = `
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 0.5rem;">Payment Management (Vodafone Cash)</h1>
    <p class="muted" style="font-size:0.86rem;margin:0 0 1.75rem;">Wallet: <strong>01095452431</strong> · WhatsApp: <strong>+201095452431</strong>. Deposits are manually verified only — never auto-approved.</p>

    <div style="display:grid;gap:1.25rem;">
      ${list.map((c) => {
        const quoted = c.quoted_cents || 0;
        const depReq = c.deposit_required_cents || (quoted ? Math.round(quoted * 0.5) : 0);
        const depRec = c.deposit_received_cents || 0;
        const rem = quoted ? Math.max(0, quoted - depRec) : 0;
        return `
          <div class="admin-panel-box">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:0.85rem;">
              <div>
                <strong style="font-family:var(--font-serif);font-size:1.5rem;">${esc(c.request_code)}</strong>
                <span class="muted" style="margin-left:10px;font-size:0.8rem;">${esc(c.customer_name)} · ${esc(c.customer_email)}</span>
              </div>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                <span class="status-pill status-new">${humanStatus(c.order_status || c.status)}</span>
                <span class="status-pill ${c.payment_status === 'deposit_confirmed' || c.payment_status === 'fully_paid' ? 'status-paid' : 'status-pending'}">${humanStatus(c.payment_status || 'awaiting_quote')}</span>
              </div>
            </div>

            <div class="kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:1rem;">
              <div class="kpi-card" style="padding:0.9rem;"><div class="label">Approved Price</div><div style="font-size:1.15rem;margin-top:4px;">${quoted ? money(quoted) : 'Not Quoted'}</div></div>
              <div class="kpi-card" style="padding:0.9rem;"><div class="label">50% Deposit Req</div><div style="font-size:1.15rem;margin-top:4px;">${depReq ? money(depReq) : '—'}</div></div>
              <div class="kpi-card" style="padding:0.9rem;"><div class="label">Received</div><div style="font-size:1.15rem;margin-top:4px;color:var(--status-paid);">${money(depRec)}</div></div>
              <div class="kpi-card" style="padding:0.9rem;"><div class="label">Remaining</div><div style="font-size:1.15rem;margin-top:4px;">${quoted ? money(rem) : '—'}</div></div>
            </div>

            ${c.whatsapp_clicked_at ? `<p class="muted" style="font-size:0.78rem;margin:0 0 0.75rem;">WhatsApp confirmation clicked: ${esc(c.whatsapp_clicked_at.replace('T', ' ').slice(0, 19))}</p>` : ''}

            <form class="adm-pay-form" data-cid="${c.id}" style="display:grid;grid-template-columns:160px 1fr 1fr auto;gap:0.75rem;align-items:end;margin-bottom:0.75rem;">
              <label class="field" style="margin:0;"><span>Final Price (EGP)</span><input name="quoted_egp" type="number" step="1" value="${quoted ? Math.round(quoted / 100) : ''}" placeholder="1250"></label>
              <label class="field" style="margin:0;"><span>Transaction Reference</span><input name="payment_reference" value="${esc(c.payment_reference || '')}" placeholder="VF-Cash ref..."></label>
              <label class="field" style="margin:0;"><span>Payment Note</span><input name="payment_note" value="${esc(c.payment_note || '')}" placeholder="Verified via WhatsApp screenshot"></label>
              <button type="submit" class="btn btn-outline btn-sm" style="height:44px;">SAVE QUOTE</button>
            </form>

            <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn btn-chrome btn-sm" data-paction="approve_deposit" data-cid="${c.id}">Approve 50% Deposit</button>
              <button type="button" class="btn btn-danger" data-paction="reject_deposit" data-cid="${c.id}">Reject / Flag</button>
              <button type="button" class="btn btn-burgundy btn-sm" data-paction="mark_fully_paid" data-cid="${c.id}">Mark Fully Paid</button>
              <select class="select-minimal" data-pstatus="${c.id}" aria-label="Order status">
                ${ORDER_STATUSES.map((st) => `<option value="${st}" ${(c.order_status || 'custom_request_submitted') === st ? 'selected' : ''}>${humanStatus(st)}</option>`).join('')}
              </select>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  main.querySelectorAll('.adm-pay-form').forEach((f) => {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/admin/custom-orders/${f.dataset.cid}/review`, {
          method: 'PATCH',
          body: {
            quoted_egp: f.quoted_egp.value || null,
            payment_reference: f.payment_reference.value,
            payment_note: f.payment_note.value,
          },
        });
        toast('Quote & payment record updated.', 'success');
        await drawPaymentManagement(main);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  main.querySelectorAll('[data-paction]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/admin/custom-orders/${btn.dataset.cid}/review`, {
          method: 'PATCH',
          body: { action: btn.dataset.paction },
        });
        toast(`Updated: ${humanStatus(btn.dataset.paction)}.`, 'success');
        await drawPaymentManagement(main);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  main.querySelectorAll('[data-pstatus]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await api(`/api/admin/custom-orders/${sel.dataset.pstatus}/review`, {
          method: 'PATCH',
          body: { order_status: sel.value },
        });
        toast(`Order status → ${humanStatus(sel.value)}.`, 'success');
        await drawPaymentManagement(main);
      } catch (err) {
        toast(err.message, 'error');
        await drawPaymentManagement(main);
      }
    });
  });
}
