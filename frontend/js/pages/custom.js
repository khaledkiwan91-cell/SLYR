// SLYR® — 925 Sterling Silver Custom Grillz Builder, Quote Lookup & Vodafone Cash 50% Deposit
import { api, esc, humanStatus, money, toast } from '../api.js';
import { state } from '../store.js';
import { arrowRightSvg } from '../ui.js';

const STYLES = [
  { name: 'Classic', desc: 'Clean, smooth sculptural contour.' },
  { name: 'Gothic', desc: 'Sharp relief, arches, and engraved detail.' },
  { name: 'Fang', desc: 'Tapered canine silhouette.' },
  { name: 'Open Face', desc: 'Minimal perimeter frame outlining enamel.' },
  { name: 'Custom Design', desc: 'Bespoke motif based on your references.' },
];
const FINISHES = [
  { name: 'Mirror Polish', desc: 'High-shine reflective chrome finish.' },
  { name: 'Brushed Finish', desc: 'Soft directional satin texture.' },
  { name: 'Oxidized Finish', desc: 'Darkened recessed detail with bright edges.' },
];
const STONES = [
  { name: 'No Stones', desc: 'Pure 925 sterling silver.' },
  { name: 'Stone Accents', desc: 'Selective pinpoint or accent stones.' },
  { name: 'Full Stone Setting', desc: 'Full-surface stone arrangement.' },
];
const VODAFONE_NUMBER = '01095452431';
const WHATSAPP_INTL = '201095452431';

export async function renderCustom(app) {
  const qs = new URLSearchParams(window.location.search);
  const initCode = qs.get('code') || '';
  const initEmail = qs.get('email') || state.user?.email || '';
  let activeTab = initCode ? 'quote' : 'build';

  let sel = {
    style: 'Classic',
    arch: 'Top',
    teeth_top: 6,
    teeth_bottom: 6,
    finish: 'Mirror Polish',
    stone_option: 'No Stones',
    thickness: 'standard',
  };
  let files = [];

  const renderPage = () => {
    app.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Custom Order</span></div>
          <span class="section-kicker">925 STERLING SILVER</span>
          <h1>Custom <em>Grillz.</em></h1>
          <p class="section-subtitle">
            Crafted in premium sterling silver. Configure your piece below to request a custom quote, or check an approved quote to complete your 50% Vodafone Cash deposit.
          </p>
          <div class="dash-tabs" style="margin-top:2rem;margin-bottom:0;border-bottom:none;">
            <button type="button" class="dash-tab ${activeTab === 'build' ? 'active' : ''}" data-ctab="build">Build Custom Request</button>
            <button type="button" class="dash-tab ${activeTab === 'quote' ? 'active' : ''}" data-ctab="quote">Check Quote / Pay 50% Deposit</button>
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:2.5rem;">
        <div class="container" id="custom-view-body"></div>
      </section>
    `;

    app.querySelectorAll('[data-ctab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.ctab;
        renderPage();
      });
    });

    const body = document.getElementById('custom-view-body');
    if (activeTab === 'build') mountBuilder(body);
    else mountQuoteLookup(body, initCode, initEmail);
  };

  function mountBuilder(body) {
    body.innerHTML = `
      <div id="custom-confirmation" hidden></div>
      <form id="custom-order-form" class="custom-layout">
        <div>
          <!-- Fixed Material Banner -->
          <div class="builder-card" style="padding:1.25rem 1.75rem;border-color:var(--border-burgundy);background:linear-gradient(120deg,rgba(59,7,21,0.42),var(--bg-elevated));display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
            <div>
              <span class="eyebrow" style="color:var(--chrome-light);">925 STERLING SILVER</span>
              <p class="muted" style="font-size:0.84rem;margin:4px 0 0;">Crafted in premium sterling silver.</p>
            </div>
            <span class="badge">SILVER ONLY</span>
          </div>

          <!-- 01 — Grillz Style -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">01</span><h3>Grillz Style</h3></div>
            <div class="choice-grid">
              ${STYLES.map((s) => `
                <button type="button" class="choice-card ${sel.style === s.name ? 'active' : ''}" data-c-style="${esc(s.name)}">
                  <strong>${esc(s.name)}</strong><small>${esc(s.desc)}</small>
                </button>`).join('')}
            </div>
          </div>

          <!-- 02 — Number of Teeth & Arch -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">02</span><h3>Number of Teeth &amp; Arch</h3></div>
            <div class="option-pills" style="margin-bottom:1.4rem;">
              ${['Top', 'Bottom', 'Top & Bottom'].map((a) => `
                <button type="button" class="option-pill ${sel.arch === a ? 'active' : ''}" data-c-arch="${a}">${a}</button>
              `).join('')}
            </div>

            <div id="arch-top-wrap" class="teeth-slider-wrap" ${sel.arch === 'Bottom' ? 'hidden' : ''}>
              <div class="option-label"><span>TOP ARCH TEETH</span><strong id="c-top-label">${sel.teeth_top} Teeth</strong></div>
              <input id="c-top-slider" type="range" min="1" max="10" value="${sel.teeth_top}" step="1" aria-label="Top arch teeth">
              <div class="teeth-visual" id="c-top-visual" aria-hidden="true"></div>
            </div>

            <div id="arch-bottom-wrap" class="teeth-slider-wrap" style="margin-top:1.25rem;" ${sel.arch === 'Top' ? 'hidden' : ''}>
              <div class="option-label"><span>BOTTOM ARCH TEETH</span><strong id="c-bottom-label">${sel.teeth_bottom} Teeth</strong></div>
              <input id="c-bottom-slider" type="range" min="1" max="10" value="${sel.teeth_bottom}" step="1" aria-label="Bottom arch teeth">
              <div class="teeth-visual" id="c-bottom-visual" aria-hidden="true"></div>
            </div>
          </div>

          <!-- 03 — Surface Finish -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">03</span><h3>Surface Finish</h3></div>
            <div class="choice-grid">
              ${FINISHES.map((f) => `
                <button type="button" class="choice-card ${sel.finish === f.name ? 'active' : ''}" data-c-finish="${esc(f.name)}">
                  <strong>${esc(f.name)}</strong><small>${esc(f.desc)}</small>
                </button>`).join('')}
            </div>
          </div>

          <!-- 04 — Stone Options -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">04</span><h3>Stone Options</h3></div>
            <div class="choice-grid">
              ${STONES.map((s) => `
                <button type="button" class="choice-card ${sel.stone_option === s.name ? 'active' : ''}" data-c-stone="${esc(s.name)}">
                  <strong>${esc(s.name)}</strong><small>${esc(s.desc)}</small>
                </button>`).join('')}
            </div>
          </div>

          <!-- 05 — Reference Images & Special Requests -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">05</span><h3>Reference Images &amp; Special Requests</h3></div>
            <label class="upload-dropzone" style="display:block;margin-bottom:1.25rem;">
              <input id="c-ref-input" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>
              <p class="eyebrow" style="margin-bottom:6px;">UPLOAD UP TO 4 REFERENCE IMAGES (PNG / JPG / WEBP · MAX 5 MB)</p>
              <p class="muted" style="font-size:0.84rem;margin:0;">Tap to attach inspiration photos or sketches</p>
            </label>
            <div id="c-ref-previews" class="upload-previews" style="margin-bottom:1.25rem;"></div>
            <label class="field">
              <span>Special Requests &amp; Design Notes</span>
              <textarea name="special_requests" rows="3" placeholder="Share preferred shapes, engraving ideas, thickness preference, or inspiration details..."></textarea>
            </label>
          </div>

          <!-- 06 — Measurement Method & Contact -->
          <div class="builder-card">
            <div class="builder-step-head"><span class="num">06</span><h3>Measurement &amp; Your Details</h3></div>
            <div style="border:1px solid var(--border-hairline);padding:1rem 1.25rem;margin-bottom:1.4rem;background:rgba(255,255,255,0.02);">
              <span class="eyebrow muted">MEASUREMENT &amp; FITTING</span>
              <p style="margin:6px 0 0;font-size:0.9rem;">Measurement &amp; Fitting — To Be Confirmed</p>
              <p class="muted" style="margin:4px 0 0;font-size:0.8rem;">Our team will confirm the appropriate measurement method with you after reviewing your request.</p>
            </div>
            <div class="field-row">
              <label class="field"><span>Full Name *</span><input type="text" name="customer_name" required value="${esc(state.user?.full_name || '')}"></label>
              <label class="field"><span>Email Address *</span><input type="email" name="customer_email" required value="${esc(state.user?.email || '')}"></label>
            </div>
            <div class="field-row">
              <label class="field"><span>WhatsApp / Phone *</span><input type="tel" name="customer_phone" required value="${esc(state.user?.phone || '')}" placeholder="+20 10..."></label>
              <label class="field"><span>Measurement Notes (Optional)</span><input type="text" name="impression_notes" placeholder="Any fitting notes..."></label>
            </div>
          </div>
        </div>

        <!-- Sticky SLYR CUSTOM ESTIMATE Panel -->
        <aside class="summary-sticky">
          <span class="eyebrow muted">SLYR CUSTOM ESTIMATE</span>
          <div class="quote-range" id="c-quote-total" style="font-size:2.1rem;margin-top:0.5rem;">Calculating...</div>
          <div id="c-estimate-breakdown" style="margin:1rem 0;"></div>
          <p style="font-size:0.74rem;color:var(--text-muted);line-height:1.55;margin:1rem 0 1.4rem;padding:0.85rem;border:1px solid var(--border-hairline);background:rgba(255,255,255,0.02);">
            <strong>PRELIMINARY ESTIMATE</strong> — Your final price will be confirmed after reviewing your design and estimating the required silver weight.
          </p>
          <div id="custom-error" class="form-error" role="alert"></div>
          <button type="submit" id="custom-submit-btn" class="btn btn-chrome btn-full">SUBMIT CUSTOM REQUEST ${arrowRightSvg}</button>
          <p class="eyebrow muted" style="text-align:center;margin-top:0.9rem;">NO DEPOSIT CHARGED UNTIL QUOTE APPROVED</p>
        </aside>
      </form>
    `;

    const drawTeeth = (elId, count) => {
      const wrap = document.getElementById(elId);
      if (!wrap) return;
      const total = 10;
      const start = Math.floor((total - count) / 2);
      wrap.innerHTML = Array.from({ length: total }, (_, i) =>
        `<div class="tooth-cap ${i >= start && i < start + count ? 'active' : ''}"></div>`
      ).join('');
    };

    const refreshEstimate = async () => {
      document.getElementById('arch-top-wrap').hidden = sel.arch === 'Bottom';
      document.getElementById('arch-bottom-wrap').hidden = sel.arch === 'Top';
      document.getElementById('c-top-label').textContent = `${sel.teeth_top} ${sel.teeth_top === 1 ? 'Tooth' : 'Teeth'}`;
      document.getElementById('c-bottom-label').textContent = `${sel.teeth_bottom} ${sel.teeth_bottom === 1 ? 'Tooth' : 'Teeth'}`;
      drawTeeth('c-top-visual', sel.teeth_top);
      drawTeeth('c-bottom-visual', sel.teeth_bottom);

      const totalEl = document.getElementById('c-quote-total');
      const bkEl = document.getElementById('c-estimate-breakdown');
      try {
        const est = await api('/api/custom-orders/estimate', { method: 'POST', body: sel });
        if (!est.can_estimate) {
          totalEl.textContent = 'REQUEST YOUR CUSTOM QUOTE';
          bkEl.innerHTML = '';
          return;
        }
        totalEl.textContent = money(est.estimated_total_cents);
        bkEl.innerHTML = `
          <div class="summary-row"><span>Material</span><strong>925 Sterling Silver</strong></div>
          <div class="summary-row"><span>Design</span><strong>${esc(est.style)}</strong></div>
          <div class="summary-row"><span>Arch &amp; Teeth</span><strong>${esc(est.arch)} · ${est.total_teeth}</strong></div>
          <div class="summary-row"><span>Est. Weight</span><strong>~${est.estimated_weight_g} g</strong></div>
          <div class="summary-row"><span>Est. Metal Cost</span><strong>${money(est.metal_cost_egp * 100)}</strong></div>
          <div class="summary-row"><span>Craftsmanship</span><strong>${money(est.manufacturing_cost_egp * 100)}</strong></div>
          <div class="summary-row"><span>Customization &amp; Finish</span><strong>${money((est.style_fee_egp + est.finishing_cost_egp) * 100)}</strong></div>
          <div class="summary-row"><span>Stone Setting</span><strong>${money(est.stone_cost_egp * 100)}</strong></div>
          <div class="summary-row" style="border-bottom:none;"><span>Estimated Total</span><strong>${money(est.estimated_total_cents)}</strong></div>
        `;
      } catch {
        totalEl.textContent = 'REQUEST YOUR CUSTOM QUOTE';
      }
    };

    const bind = (attr, key) => {
      body.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          sel[key] = btn.getAttribute(attr);
          body.querySelectorAll(`[${attr}]`).forEach((b) => b.classList.toggle('active', b === btn));
          refreshEstimate();
        });
      });
    };
    bind('data-c-style', 'style');
    bind('data-c-arch', 'arch');
    bind('data-c-finish', 'finish');
    bind('data-c-stone', 'stone_option');

    document.getElementById('c-top-slider')?.addEventListener('input', (e) => {
      sel.teeth_top = Number(e.target.value);
      refreshEstimate();
    });
    document.getElementById('c-bottom-slider')?.addEventListener('input', (e) => {
      sel.teeth_bottom = Number(e.target.value);
      refreshEstimate();
    });
    document.getElementById('c-ref-input')?.addEventListener('change', (e) => {
      files = Array.from(e.target.files || []).slice(0, 4);
      const prev = document.getElementById('c-ref-previews');
      prev.innerHTML = '';
      files.forEach((f) => {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(f);
        img.alt = f.name;
        prev.appendChild(img);
      });
    });

    document.getElementById('custom-order-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('custom-error');
      const btn = document.getElementById('custom-submit-btn');
      errEl.textContent = '';
      btn.disabled = true;

      const fd = new FormData(e.target);
      Object.entries(sel).forEach(([k, v]) => fd.set(k, String(v)));
      fd.delete('reference_images');
      files.forEach((f) => fd.append('reference_images', f));

      try {
        const res = await api('/api/custom-orders', { method: 'POST', body: fd });
        const co = res.custom_order;
        const conf = document.getElementById('custom-confirmation');
        conf.hidden = false;
        conf.innerHTML = `
          <div class="card-box" style="margin-bottom:2rem;border-color:rgba(127,212,168,0.45);">
            <span class="status-pill status-paid" style="margin-bottom:0.8rem;">CUSTOM REQUEST SUBMITTED</span>
            <h2 class="section-title" style="font-size:2.2rem;margin-bottom:0.6rem;">Request <em>${esc(co.request_code)}</em></h2>
            <p class="section-subtitle" style="margin-bottom:1.25rem;">
              Preliminary estimate: <strong>${money(co.estimated_min_cents)}</strong> (~${co.estimated_weight_g} g 925 Sterling Silver). Your final price will be confirmed by our team after reviewing your design. No deposit is due until your quote is approved.
            </p>
            <div style="display:flex;gap:1rem;flex-wrap:wrap;">
              <a href="/custom?code=${encodeURIComponent(co.request_code)}&email=${encodeURIComponent(co.customer_email)}" data-link class="btn btn-chrome btn-sm">VIEW STATUS / PAY LATER</a>
              <a href="/shop" data-link class="btn btn-outline btn-sm">BACK TO SHOP</a>
            </div>
          </div>`;
        e.target.reset();
        files = [];
        document.getElementById('c-ref-previews').innerHTML = '';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast(`Request ${co.request_code} submitted.`, 'success');
      } catch (err) {
        errEl.textContent = err.message;
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });

    refreshEstimate();
  }

  function mountQuoteLookup(body, defaultCode, defaultEmail) {
    body.innerHTML = `
      <div style="max-width:860px;margin:0 auto;">
        <form id="quote-lookup-form" class="card-box" style="display:grid;grid-template-columns:1fr 1fr auto;gap:1rem;align-items:end;margin-bottom:2rem;">
          <label class="field" style="margin:0;"><span>Custom Request ID</span><input name="code" required value="${esc(defaultCode)}" placeholder="SLYR-CST-..."></label>
          <label class="field" style="margin:0;"><span>Email Address</span><input type="email" name="email" required value="${esc(defaultEmail)}" placeholder="you@email.com"></label>
          <button type="submit" class="btn btn-chrome" style="height:46px;">CHECK STATUS</button>
        </form>
        <div id="quote-lookup-result"></div>
      </div>
    `;

    const copyText = async (txt, label) => {
      try {
        await navigator.clipboard.writeText(txt);
        toast(`${label} copied.`, 'success');
      } catch {
        toast(`${label}: ${txt}`, 'info');
      }
    };

    const loadQuote = async (code, email) => {
      const out = document.getElementById('quote-lookup-result');
      try {
        const res = await api(`/api/custom-orders/lookup?code=${encodeURIComponent(code)}&email=${encodeURIComponent(email)}`);
        const co = res.custom_order;
        const hasQuote = co.quoted_cents && co.quoted_cents > 0;
        const depCents = hasQuote ? Math.round(co.quoted_cents * 0.5) : 0;
        const remCents = hasQuote ? Math.max(0, co.quoted_cents - (co.deposit_received_cents || 0)) : 0;
        const remDisplay = hasQuote ? Math.max(0, co.quoted_cents - depCents) : 0;

        const waMessage = [
          'Hello SLYR,',
          '',
          'I have transferred the 50% deposit for my custom Grillz order.',
          '',
          `Order ID: ${co.request_code}`,
          `Customer Name: ${co.customer_name}`,
          'Product: Custom Grillz',
          `Final Approved Price: ${money(co.quoted_cents)}`,
          `Deposit Transferred: ${money(depCents)}`,
          `Remaining Balance: ${money(remDisplay)}`,
          '',
          'I am attaching my Vodafone Cash transaction screenshot for verification.',
          '',
          'Thank you.',
        ].join('\n');
        const waUrl = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(waMessage)}`;

        out.innerHTML = `
          <div class="card-box">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border-hairline);">
              <div>
                <span class="eyebrow muted">REQUEST ID</span>
                <h2 style="font-family:var(--font-serif);font-size:2rem;font-weight:400;margin:4px 0 0;">${esc(co.request_code)}</h2>
              </div>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
                <span class="status-pill status-new">${humanStatus(co.order_status || co.status)}</span>
                <span class="status-pill ${co.payment_status === 'deposit_confirmed' || co.payment_status === 'fully_paid' ? 'status-paid' : 'status-pending'}">${humanStatus(co.payment_status || 'awaiting_quote')}</span>
              </div>
            </div>

            <div style="margin:1.25rem 0;font-size:0.9rem;color:var(--text-secondary);">
              <strong>925 Sterling Silver</strong> · ${esc(co.style)} · ${esc(co.arch)} (${co.teeth_count} teeth) · ${esc(co.finish)} · ${esc(co.stone_option)}
              <br>Est. Weight: ~${co.estimated_weight_g || '—'} g · Preliminary Estimate: ${money(co.estimated_min_cents)}
            </div>

            ${!hasQuote ? `
              <div style="padding:1.25rem;border:1px solid var(--border-hairline);background:rgba(255,255,255,0.02);">
                <strong>Awaiting Quote Review</strong>
                <p class="muted" style="font-size:0.86rem;margin:6px 0 0;">Our team is reviewing your design and required silver weight. Once approved, your final price and Vodafone Cash 50% deposit instructions will appear here.</p>
              </div>
            ` : `
              <div class="kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:1.5rem 0;">
                <div class="kpi-card"><div class="label">Final Approved Price</div><div class="value" style="font-size:1.8rem;">${money(co.quoted_cents)}</div></div>
                <div class="kpi-card"><div class="label">Required 50% Deposit</div><div class="value" style="font-size:1.8rem;color:var(--status-paid);">${money(depCents)}</div></div>
                <div class="kpi-card"><div class="label">Remaining Balance</div><div class="value" style="font-size:1.8rem;">${money(remCents)}</div></div>
              </div>

              ${co.payment_status === 'deposit_confirmed' || co.payment_status === 'fully_paid' ? `
                <div class="form-success">
                  <strong>Deposit Confirmed${co.payment_reference ? ` (Ref: ${esc(co.payment_reference)})` : ''}</strong> — Your order is eligible for production. Remaining balance timing: ${esc(co.remaining_balance_timing || 'Before delivery handover.')}
                </div>
              ` : `
                <div style="border:1px solid var(--border-burgundy);background:linear-gradient(135deg,rgba(59,7,21,0.35),var(--bg-elevated));padding:1.75rem;">
                  <span class="eyebrow muted">PAYMENT METHOD</span>
                  <h3 style="font-family:var(--font-serif);font-size:1.8rem;font-weight:400;margin:4px 0 1.25rem;">Vodafone Cash</h3>

                  <div class="field-row" style="margin-bottom:1.25rem;">
                    <div class="card-box" style="padding:1rem;">
                      <span class="eyebrow muted">WALLET NUMBER</span>
                      <div style="font-size:1.3rem;margin:6px 0 10px;letter-spacing:0.06em;">${VODAFONE_NUMBER}</div>
                      <button type="button" id="btn-copy-wallet" class="btn btn-outline btn-sm">Copy Wallet Number</button>
                    </div>
                    <div class="card-box" style="padding:1rem;">
                      <span class="eyebrow muted">AMOUNT TO TRANSFER</span>
                      <div style="font-size:1.3rem;margin:6px 0 10px;color:var(--status-paid);">${money(depCents)}</div>
                      <button type="button" id="btn-copy-deposit" class="btn btn-outline btn-sm">Copy Deposit Amount</button>
                    </div>
                  </div>

                  <ol style="font-size:0.88rem;color:var(--text-secondary);line-height:1.8;margin:0 0 1.5rem;padding-left:1.2rem;">
                    <li>Transfer the required 50% deposit to Vodafone Cash number <strong>${VODAFONE_NUMBER}</strong>.</li>
                    <li>Take a screenshot of the successful transfer.</li>
                    <li>Open WhatsApp using the confirmation button below.</li>
                    <li>Send the prepared message and manually attach your transfer screenshot.</li>
                  </ol>

                  <button type="button" id="btn-wa-confirm" class="btn btn-chrome btn-full">CONFIRM PAYMENT VIA WHATSAPP ${arrowRightSvg}</button>
                  <p class="muted" style="font-size:0.74rem;margin:0.85rem 0 0;text-align:center;">
                    Clicking marks your order as <strong>Payment Verification</strong>. Production begins only after our team manually verifies receipt of your deposit.
                  </p>
                </div>
              `}
            `}
          </div>
        `;

        document.getElementById('btn-copy-wallet')?.addEventListener('click', () => copyText(VODAFONE_NUMBER, 'Wallet number'));
        document.getElementById('btn-copy-deposit')?.addEventListener('click', () => copyText(String(Math.round(depCents / 100)), 'Deposit amount'));
        document.getElementById('btn-wa-confirm')?.addEventListener('click', async () => {
          try {
            await api(`/api/custom-orders/${encodeURIComponent(co.request_code)}/confirm-whatsapp`, {
              method: 'POST',
              body: { email: co.customer_email },
            });
            window.open(waUrl, '_blank', 'noopener');
            toast('Status set to Payment Verification. Attach your screenshot in WhatsApp.', 'info');
            await loadQuote(co.request_code, co.customer_email);
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      } catch (err) {
        out.innerHTML = `<div class="form-error card-box">${esc(err.message)}</div>`;
      }
    };

    document.getElementById('quote-lookup-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      loadQuote(fd.get('code'), fd.get('email'));
    });

    if (defaultCode && defaultEmail) loadQuote(defaultCode, defaultEmail);
  }

  renderPage();
}
