// SLYR® Editorial Pages: About, How It Works, Work/Gallery, Reviews, FAQ, Contact, Policies
import { api, esc, formatDate, toast } from '../api.js';
import { state } from '../store.js';
import { arrowRightSvg, observeReveals } from '../ui.js';

export async function renderAbout(app) {
  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>About Us</span></div>
        <span class="section-kicker">THE MAISON</span>
        <h1>Silver With An <em>Attitude.</em></h1>
        <p class="section-subtitle">
          Born at the intersection of hip-hop defiance, gothic metallurgy, and high-fashion couture. SLYR® sculpts permanent presence for those who refuse to blend in.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="split-editorial reveal">
          <div class="split-media">
            <img src="/assets/images/lookbook-2.jpg" alt="SLYR editorial campaign portrait">
            <span class="split-frame-tag">EST. 2024 · ATELIER</span>
          </div>
          <div>
            <span class="section-kicker">OUR STORY</span>
            <h2 class="section-title">Rebellion Cast In <em>Sterling.</em></h2>
            <p class="section-subtitle">
              SLYR® started with a simple frustration: grillz were either disposable costume plating or inaccessible back-room commissions. We rebuilt the craft from the ground up with fine-jewelry precision, surgical dental margins, and an editorial visual language inspired by luxury fashion houses.
            </p>
            <p class="section-subtitle">
              Every piece is individually lost-wax cast—never hollow stamped, never mass-produced—finished by hand with platinum-grade rhodium, solid 14K/18K gold, or VVS1 stones.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-burgundy">
      <div class="container">
        <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));">
          <div class="card-box reveal">
            <span class="eyebrow muted">01 · OUR IDENTITY</span>
            <h3 style="font-family:var(--font-serif);font-size:1.8rem;font-weight:400;margin:0.6rem 0;">Bold. Seductive. Unapologetic.</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.7;margin:0;">Rooted in hip-hop sovereignty and underground runway aesthetics. Jewelry designed to command low-lit rooms and flash lenses alike.</p>
          </div>
          <div class="card-box reveal">
            <span class="eyebrow muted">02 · OUR VISION</span>
            <h3 style="font-family:var(--font-serif);font-size:1.8rem;font-weight:400;margin:0.6rem 0;">The World Is Ours.</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.7;margin:0;">Elevating custom dental jewelry into a recognized luxury house standard—shipped globally, fitted seamlessly, worn by icons.</p>
          </div>
          <div class="card-box reveal">
            <span class="eyebrow muted">03 · OUR PHILOSOPHY</span>
            <h3 style="font-family:var(--font-serif);font-size:1.8rem;font-weight:400;margin:0.6rem 0;">Form Meets Anatomy.</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.7;margin:0;">True luxury never compromises comfort. Feathered 0.6mm walls let you speak, perform, and shoot for hours without friction.</p>
          </div>
          <div class="card-box reveal">
            <span class="eyebrow muted">04 · THE DIFFERENCE</span>
            <h3 style="font-family:var(--font-serif);font-size:1.8rem;font-weight:400;margin:0.6rem 0;">Zero Shortcuts.</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.7;margin:0;">Nickel-free hallmarked metals, verified impression approval before casting, 40× stone setting optics, and 14-day complimentary fit adjustment.</p>
          </div>
        </div>
        <div style="text-align:center;margin-top:3.5rem;">
          <a href="/custom" data-link class="btn btn-chrome">COMMISSION YOUR PIECE ${arrowRightSvg}</a>
        </div>
      </div>
    </section>
  `;
  observeReveals(app);
}

export async function renderHowItWorks(app) {
  const steps = [
    ['01', 'Choose Your Design', 'Select from our ready-to-customize Silver, Gold, or Diamond editions—or design a completely 1-of-1 commission using our interactive Custom Order builder.'],
    ['02', 'Receive & Verify Measurements', 'Choose our worldwide Two-Putty At-Home Impression Kit or upload a 3D STL intraoral scan from your dentist. Our technicians visually approve every margin before casting begins.'],
    ['03', '3D Sculpt & Wax Prototyping', 'For custom engravings, fangs, and diamond pavé builds, we sculpt digital CAD wax proofs and share previews for your approval.'],
    ['04', 'Lost-Wax Casting & Stone Setting', 'Your piece is cast in hallmarked nickel-free .925 sterling silver, 14K/18K solid gold, or platinum—then hand-lapped to mirror chrome and set under 40× magnification.'],
    ['05', 'Insured Delivery & Vault Care', 'Passed quality inspection, sealed inside our signature burgundy velvet vault box with microfiber care cloth, and shipped worldwide via tracked insured express courier.'],
  ];
  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>How It Works</span></div>
        <span class="section-kicker">FROM CONCEPT TO CROWN</span>
        <h1>The Custom <em>Process.</em></h1>
        <p class="section-subtitle">Precision jewelry engineering, made seamless worldwide in five verified stages.</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div style="display:grid;gap:1.5rem;max-width:960px;margin:0 auto;">
          ${steps.map(([num, title, desc]) => `
            <div class="card-box reveal" style="display:grid;grid-template-columns:80px 1fr;gap:1.5rem;align-items:start;">
              <div style="font-family:var(--font-display);font-style:italic;font-size:2.8rem;line-height:1;" class="chrome-text">${num}</div>
              <div>
                <h2 style="font-family:var(--font-serif);font-size:1.9rem;font-weight:400;margin:0 0 0.6rem;">${title}</h2>
                <p style="font-size:0.94rem;color:var(--text-secondary);line-height:1.75;margin:0;">${desc}</p>
              </div>
            </div>`).join('')}
        </div>
        <div style="text-align:center;margin-top:3.5rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
          <a href="/custom" data-link class="btn btn-chrome">START CUSTOM ORDER ${arrowRightSvg}</a>
          <a href="/faq" data-link class="btn btn-outline">READ FAQ</a>
        </div>
      </div>
    </section>
  `;
  observeReveals(app);
}

export async function renderWork(app) {
  let category = 'all';
  const cats = [
    { id: 'all', label: 'All Archive' },
    { id: 'custom', label: 'Custom Grillz' },
    { id: 'previous', label: 'Previous Designs' },
    { id: 'editorial', label: 'Editorial Campaigns' },
    { id: 'customer', label: 'Customer Looks' },
    { id: 'bts', label: 'Behind The Scenes' },
  ];

  const draw = async () => {
    const res = await api(`/api/gallery?category=${category}`);
    const items = res.items || [];
    app.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Our Work</span></div>
          <span class="section-kicker">ARCHIVE &amp; CAMPAIGNS</span>
          <h1>Our Work &amp; <em>Gallery.</em></h1>
          <p class="section-subtitle">Click any frame to inspect macro detail, finishes, and past studio commissions.</p>
        </div>
      </section>
      <section class="section" style="padding-top:1.5rem;">
        <div class="container">
          <div class="filter-bar">
            <div class="filter-tabs">
              ${cats.map((c) => `<button type="button" class="filter-tab ${category === c.id ? 'active' : ''}" data-gal="${c.id}">${c.label}</button>`).join('')}
            </div>
          </div>
          <div class="gallery-grid">
            ${items.map((g) => `
              <div class="gallery-card reveal" data-lightbox="${esc(g.image_url)}" data-title="${esc(g.title)}" data-desc="${esc(g.caption)}" data-tag="${esc(g.material_tag)}">
                <img src="${esc(g.image_url)}" alt="${esc(g.title)}" loading="lazy">
                <div class="gallery-meta">
                  <span class="eyebrow muted">${esc(g.material_tag)}</span>
                  <h3>${esc(g.title)}</h3>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </section>
    `;
    app.querySelectorAll('[data-gal]').forEach((b) => b.addEventListener('click', () => { category = b.dataset.gal; draw(); }));
    observeReveals(app);
  };
  await draw();
}

export async function renderReviews(app) {
  let verifiedOnly = false;
  const draw = async () => {
    const res = await api(`/api/reviews${verifiedOnly ? '?verified_only=true' : ''}`);
    const reviews = res.reviews || [];
    const stats = res.stats || { count: 0, avg_rating: 0, verified_count: 0 };

    app.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Reviews</span></div>
          <span class="section-kicker">VERIFIED COLLECTORS</span>
          <h1>Client <em>Reviews.</em></h1>
          <div style="display:flex;gap:2.5rem;flex-wrap:wrap;margin-top:1.5rem;align-items:baseline;">
            <div><span style="font-family:var(--font-serif);font-size:3rem;" class="chrome-text">${stats.avg_rating || '5.0'}</span><span class="muted"> / 5.0</span></div>
            <div class="eyebrow muted">${stats.count} TOTAL REVIEWS</div>
            <div class="eyebrow" style="color:var(--status-paid);">${stats.verified_count} VERIFIED PURCHASES</div>
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:2rem;">
        <div class="container">
          <div class="filter-bar">
            <div class="filter-tabs">
              <button type="button" class="filter-tab ${!verifiedOnly ? 'active' : ''}" id="rev-all">All Reviews</button>
              <button type="button" class="filter-tab ${verifiedOnly ? 'active' : ''}" id="rev-ver">Verified Purchases</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-review-form">WRITE A REVIEW</button>
          </div>

          <div id="review-form-wrap" class="card-box" style="margin-bottom:2.5rem;" hidden>
            <h3 style="font-family:var(--font-serif);font-size:1.7rem;font-weight:400;margin:0 0 1.2rem;">Share Your Experience</h3>
            <form id="new-review-form">
              <div class="field-row">
                <label class="field"><span>Your Name *</span><input name="author_name" required value="${esc(state.user?.full_name || '')}"></label>
                <label class="field"><span>City / Country</span><input name="location" placeholder="New York, NY"></label>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>Product (Optional)</span>
                  <select name="product_id">
                    <option value="">General Studio Experience</option>
                    ${state.products.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
                  </select>
                </label>
                <label class="field">
                  <span>Rating *</span>
                  <select name="rating" required>
                    <option value="5">5 Stars — Exceptional</option>
                    <option value="4">4 Stars — Great</option>
                    <option value="3">3 Stars — Solid</option>
                    <option value="2">2 Stars — Fair</option>
                    <option value="1">1 Star — Poor</option>
                  </select>
                </label>
              </div>
              <label class="field"><span>Headline *</span><input name="title" required placeholder="e.g., Flawless fit and mirror finish"></label>
              <label class="field"><span>Your Review *</span><textarea name="body" rows="3" required placeholder="Tell us about fit, finish, packaging, and delivery..."></textarea></label>
              <label class="field"><span>Upload Customer Photo (Optional, PNG/JPG/WebP)</span><input type="file" name="photo" accept="image/png,image/jpeg,image/webp"></label>
              <p class="muted" style="font-size:0.75rem;margin-bottom:1rem;">Verified Purchase badge is automatically assigned server-side when a signed-in buyer reviews a product from their order history.</p>
              <button type="submit" class="btn btn-chrome btn-sm">SUBMIT REVIEW</button>
            </form>
          </div>

          <div class="reviews-grid">
            ${reviews.map((r) => `
              <article class="review-card reveal">
                <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                ${r.photo_url ? `<img class="review-photo" src="${esc(r.photo_url)}" alt="${esc(r.title)}" data-lightbox="${esc(r.photo_url)}" data-title="${esc(r.title)}" data-desc="${esc(r.body)}" data-tag="CLIENT PHOTO">` : ''}
                <h4>“${esc(r.title)}”</h4>
                <p>${esc(r.body)}</p>
                ${r.product_name ? `<a href="/product/${esc(r.product_slug)}" data-link class="eyebrow muted">${esc(r.product_name)}</a>` : ''}
                <div class="review-foot">
                  <span>${esc(r.author_name)} · ${esc(r.location || formatDate(r.created_at))}</span>
                  ${r.verified_purchase ? '<span class="status-pill status-paid">VERIFIED</span>' : ''}
                </div>
              </article>`).join('')}
          </div>
        </div>
      </section>
    `;

    document.getElementById('rev-all')?.addEventListener('click', () => { verifiedOnly = false; draw(); });
    document.getElementById('rev-ver')?.addEventListener('click', () => { verifiedOnly = true; draw(); });
    document.getElementById('btn-toggle-review-form')?.addEventListener('click', () => {
      const f = document.getElementById('review-form-wrap');
      f.hidden = !f.hidden;
    });
    document.getElementById('new-review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!fd.get('product_id')) fd.delete('product_id');
      try {
        await api('/api/reviews', { method: 'POST', body: fd });
        toast('Thank you — your review is live.', 'success');
        draw();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
    observeReveals(app);
  };
  await draw();
}

export async function renderFaq(app) {
  const res = await api('/api/faq');
  const items = res.items || [];
  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>FAQ</span></div>
        <span class="section-kicker">CLIENT CARE</span>
        <h1>Frequently Asked <em>Questions.</em></h1>
        <p class="section-subtitle">Everything you need to know about precious metals, dental impressions, care, and insured worldwide delivery.</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="faq-list">
          ${items.map((it, i) => `
            <div class="faq-item ${i === 0 ? 'open' : ''}">
              <button type="button" class="faq-trigger" aria-expanded="${i === 0}">
                <span>${esc(it.question)}</span>
                <span class="plus" aria-hidden="true">+</span>
              </button>
              <div class="faq-answer" style="${i === 0 ? 'max-height:500px;' : ''}">
                <div class="faq-answer-inner">${esc(it.answer)}</div>
              </div>
            </div>`).join('')}
        </div>
        <div style="text-align:center;margin-top:3.5rem;">
          <p class="muted" style="margin-bottom:1rem;">Still have a question for our bench jewelers?</p>
          <a href="/contact" data-link class="btn btn-outline">CONTACT CONCIERGE ${arrowRightSvg}</a>
        </div>
      </div>
    </section>
  `;
  app.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const ans = item.querySelector('.faq-answer');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      ans.style.maxHeight = open ? `${ans.scrollHeight + 40}px` : '0px';
    });
  });
}

export async function renderContact(app) {
  const email = state.config?.support_email || 'atelier@slyr.luxury';
  const wa = (state.config?.whatsapp_number || '+12125550199').replace(/[^0-9]/g, '');
  const ig = state.config?.instagram_handle || '@slyr.official';

  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Contact</span></div>
        <span class="section-kicker">CONCIERGE &amp; SUPPORT</span>
        <h1>Speak To The <em>Atelier.</em></h1>
        <p class="section-subtitle">Questions about custom commissions, dental scans, styling loans, or an existing order.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="custom-layout" style="grid-template-columns:1.15fr 0.85fr;">
          <div class="card-box">
            <h2 style="font-family:var(--font-serif);font-size:1.9rem;font-weight:400;margin:0 0 1.4rem;">Send A Message</h2>
            <div id="contact-status"></div>
            <form id="contact-form">
              <div class="field-row">
                <label class="field"><span>Full Name *</span><input name="name" required value="${esc(state.user?.full_name || '')}"></label>
                <label class="field"><span>Email *</span><input type="email" name="email" required value="${esc(state.user?.email || '')}"></label>
              </div>
              <div class="field-row">
                <label class="field"><span>Phone / WhatsApp</span><input name="phone" value="${esc(state.user?.phone || '')}"></label>
                <label class="field"><span>Subject *</span><input name="subject" required placeholder="Custom quote, order help, press..."></label>
              </div>
              <label class="field"><span>Message *</span><textarea name="message" rows="5" required placeholder="How can our studio assist you?"></textarea></label>
              <button type="submit" class="btn btn-chrome">SEND MESSAGE ${arrowRightSvg}</button>
            </form>
          </div>

          <div style="display:grid;gap:1rem;">
            <div class="card-box">
              <span class="eyebrow muted">WHATSAPP CONCIERGE</span>
              <h3 style="font-family:var(--font-serif);font-size:1.5rem;font-weight:400;margin:0.4rem 0;">${esc(state.config?.whatsapp_number || '+201095452431')}</h3>
              <p class="muted" style="font-size:0.86rem;margin:0 0 1rem;">Fastest replies for impression photos and rush dates.</p>
              <a href="https://wa.me/${wa}" target="_blank" rel="noopener" class="hairline-link">OPEN WHATSAPP ${arrowRightSvg}</a>
            </div>
            <div class="card-box">
              <span class="eyebrow muted">EMAIL SUPPORT</span>
              <h3 style="font-family:var(--font-serif);font-size:1.5rem;font-weight:400;margin:0.4rem 0;">${esc(email)}</h3>
              <p class="muted" style="font-size:0.86rem;margin:0 0 1rem;">Mon – Sat · 10:00 – 19:00 EST · Typical reply within 12 hours.</p>
              <a href="mailto:${esc(email)}" class="hairline-link">EMAIL ATELIER ${arrowRightSvg}</a>
            </div>
            <div class="card-box">
              <span class="eyebrow muted">INSTAGRAM</span>
              <h3 style="font-family:var(--font-serif);font-size:1.5rem;font-weight:400;margin:0.4rem 0;">${esc(ig)}</h3>
              <p class="muted" style="font-size:0.86rem;margin:0 0 1rem;">Campaign releases, live studio casts, and collector tags.</p>
              <a href="https://instagram.com" target="_blank" rel="noopener" class="hairline-link">FOLLOW ${esc(ig)} ${arrowRightSvg}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const box = document.getElementById('contact-status');
    try {
      const res = await api('/api/contact', {
        method: 'POST',
        body: Object.fromEntries(fd.entries()),
      });
      box.innerHTML = `<div class="form-success">${esc(res.message)}</div>`;
      e.target.reset();
      toast('Message sent to SLYR® Atelier.', 'success');
    } catch (err) {
      box.innerHTML = `<div class="form-error">${esc(err.message)}</div>`;
    }
  });
}

export async function renderPolicy(app, key) {
  const map = {
    shipping: {
      title: 'Shipping Policy',
      body: [
        'All SLYR® orders dispatch worldwide via insured express courier (DHL Express / FedEx Priority) with mandatory signature confirmation.',
        'Orders of $350+ qualify for complimentary insured express shipping. Standard flat-rate insured shipping is $25 on orders under $350. Studio pickup at the SLYR® Atelier is always free.',
        'Production begins once your dental impression or 3D STL scan is approved: 10–14 business days for sterling silver, 14–21 business days for solid gold and custom commissions, and 21–28 business days for VVS1 micro-pavé diamond sets.',
      ],
    },
    returns: {
      title: 'Return & Refit Policy',
      body: [
        'Because every grillz set is custom lost-wax cast exclusively to your dental anatomy, all custom orders are final sale once casting begins.',
        'Fit Guarantee: If your piece requires minor adjustment, smoothing, or tightening upon delivery, contact our atelier within 14 days for a complimentary refit and mirror re-polish.',
        'Damaged in transit? Every parcel is fully insured. Send unboxing photos within 48 hours and we will repair or remake your piece at zero charge.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'SLYR® collects only the information necessary to fulfill orders, verify dental impressions, manage customer accounts, and communicate order status.',
        'Uploaded reference images and dental notes are stored securely on our studio server and are never sold or shared with third-party advertisers.',
        'Passwords are stored exclusively using salted scrypt cryptographic hashing, and session cookies are HttpOnly and SameSite protected.',
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      body: [
        'SLYR® grillz are removable cosmetic jewelry designed for temporary wear. Do not eat, sleep, smoke, or chew with grillz installed.',
        'Consult a licensed dentist prior to taking impressions if you have loose teeth, active orthodontic hardware, or untreated dental conditions.',
        'All prices are listed in USD unless stated otherwise. Bank transfer orders remain reserved until manually verified by our atelier team.',
      ],
    },
  };
  const p = map[key] || map.shipping;
  app.innerHTML = `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a><span>/</span><span>Policy</span></div>
        <span class="section-kicker">LEGAL &amp; CLIENT CARE</span>
        <h1>${esc(p.title)}</h1>
      </div>
    </section>
    <section class="section">
      <div class="container" style="max-width:820px;">
        <div class="card-box" style="display:grid;gap:1.3rem;">
          ${p.body.map((para) => `<p style="font-size:0.96rem;color:var(--text-secondary);line-height:1.85;margin:0;">${esc(para)}</p>`).join('')}
        </div>
      </div>
    </section>
  `;
}
