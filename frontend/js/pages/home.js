// SLYR® Home Page — Luxury Editorial Flagship Experience
import { api, esc, toast } from '../api.js';
import { state } from '../store.js';
import { arrowRightSvg, observeReveals, productCardHtml } from '../ui.js';
import { createLiquidGradient } from '../components/LiquidGradient.js';
import { initHeroSequence } from '../components/HeroSequence.js';

const HERO_SLIDES = [
  {
    img: '/assets/images/hero-1.jpg',
    alt: 'SLYR® Campaign 01 — Gothic star chrome sterling silver grillz',
    tagline: 'SILVER WITH AN ATTITUDE.',
    slogan: 'THE WORLD IS OURS.',
  },
  {
    img: '/assets/images/hero-2.jpg',
    alt: 'SLYR® Campaign 02 — 18K yellow gold and VVS diamond iced grillz',
    tagline: 'GOLD & ICE. UNAPOLOGETIC.',
    slogan: 'THE WORLD IS OURS.',
  },
  {
    img: '/assets/images/hero-3.jpg',
    alt: 'SLYR® Vault Study — Sterling silver star grillz on burgundy velvet and obsidian',
    tagline: 'CRAFTED FOR THE FEARLESS.',
    slogan: 'THE WORLD IS OURS.',
  },
];

export async function renderHome(app) {
  let gallery = [];
  let reviews = [];
  try {
    const [gRes, rRes] = await Promise.all([api('/api/gallery'), api('/api/reviews')]);
    gallery = gRes.items || [];
    reviews = (rRes.reviews || []).slice(0, 3);
  } catch { /* non-fatal */ }

  const bestSellers = state.products.filter((p) => p.is_best_seller).slice(0, 4);
  const newArrivals = state.products.filter((p) => p.is_new_arrival).slice(0, 4);
  const visibleCollections = state.collections.filter((c) => c.slug !== 'gold' && c.slug !== 'statement' && (c.product_count ?? 0) > 0);
  const igTiles = state.products.slice(0, 6).map((p) => ({
    src: p.images?.[0] || '/assets/images/products/slyr-prod-01-tribal-cast.jpg',
    title: p.name,
    category: p.category,
  }));

  app.innerHTML = `
    <!-- Full-Screen Scroll-Controlled Image Sequence Hero -->
    <section id="slyr-seq-hero" class="slyr-seq-hero" aria-label="SLYR Campaign Hero">
      <canvas id="slyr-seq-canvas" class="slyr-seq-canvas" aria-hidden="true"></canvas>
      <div class="slyr-seq-overlay" aria-hidden="true"></div>

      <div class="slyr-seq-content">
        <h1 class="slyr-seq-title">SLYR<sup>®</sup></h1>
        <p class="slyr-seq-tagline">SILVER WITH AN ATTITUDE.</p>
        <p class="slyr-seq-slogan">THE WORLD IS OURS.</p>
        <div class="slyr-seq-actions">
          <a href="/shop" data-link class="slyr-seq-btn-primary">SHOP NOW ${arrowRightSvg}</a>
          <a href="/custom" data-link class="slyr-seq-btn-secondary">CUSTOM ORDER</a>
        </div>
      </div>

      <div class="slyr-seq-footer">
        <span class="slyr-seq-scroll-cue">↓ SCROLL TO REVEAL</span>
        <span id="slyr-seq-progress" class="slyr-seq-progress">001 / 192 · 0%</span>
      </div>
    </section>

    <!-- Featured Collections (Only Active Collections With Real Products) -->
    <section id="collections" class="section liquid-host">
      <div id="collections-liquid-container" class="liquid-gradient-layer" aria-hidden="true"></div>
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">COLLECTIONS</span>
            <h2 class="section-title">Explore <em>SLYR®.</em></h2>
          </div>
          <a href="/shop" data-link class="hairline-link">VIEW ALL PIECES ${arrowRightSvg}</a>
        </div>
        <div class="collections-grid">
          ${visibleCollections.map((c) => `
            <a href="/shop?collection=${esc(c.slug)}" data-link class="col-card reveal">
              <img src="${esc(c.image_url)}" alt="${esc(c.name)}" loading="lazy">
              <div class="col-card-scrim" aria-hidden="true"></div>
              <div class="col-card-body">
                <p class="eyebrow muted">${esc(c.subtitle)}</p>
                <h3 class="col-card-title">${esc(c.name)}</h3>
                <p class="col-card-meta">${esc(c.description)}</p>
                <span class="hairline-link">EXPLORE (${c.product_count}) ${arrowRightSvg}</span>
              </div>
            </a>`).join('')}
        </div>
      </div>
    </section>

    <!-- Best Sellers -->
    <section class="section section-burgundy">
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">SIGNATURE ARMOR</span>
            <h2 class="section-title">Best <em>Sellers.</em></h2>
          </div>
          <a href="/shop?collection=best" data-link class="hairline-link">SHOP BEST SELLERS ${arrowRightSvg}</a>
        </div>
        <div class="products-grid">
          ${bestSellers.map(productCardHtml).join('')}
        </div>
      </div>
    </section>

    <!-- Custom Grillz Interactive Showcase -->
    <section class="section liquid-host">
      <div id="custom-liquid-container" class="liquid-gradient-layer" aria-hidden="true"></div>
      <div class="container">
        <div class="split-editorial">
          <div class="split-media reveal">
            <img src="/assets/images/products/slyr-prod-01-tribal-cast.jpg" alt="SLYR custom grillz sculpted on dental cast" loading="lazy">
            <span class="split-frame-tag">CUSTOM REQUESTS</span>
          </div>
          <div class="reveal">
            <span class="section-kicker">CUSTOM ORDERS</span>
            <h2 class="section-title">Your Design.<br><em>Your Fit.</em></h2>
            <p class="section-subtitle">
              Submit your custom grillz request directly through our online builder. Choose your style, number of teeth, finish, and attach reference images for review.
            </p>
            <div class="process-mini-list">
              <div class="process-mini-item">
                <span class="process-num">01</span>
                <div><h4>Choose Your Design</h4><p>Select style, arch, tooth count, and finish in the custom request builder.</p></div>
              </div>
              <div class="process-mini-item">
                <span class="process-num">02</span>
                <div><h4>Share References</h4><p>Upload inspiration images and add special requests for your piece.</p></div>
              </div>
              <div class="process-mini-item">
                <span class="process-num">03</span>
                <div><h4>Receive Your Quote</h4><p>Our team reviews your brief and follows up with confirmation details.</p></div>
              </div>
            </div>
            <div style="display:flex;gap:1rem;flex-wrap:wrap;">
              <a href="/custom" data-link class="btn btn-chrome">BUILD CUSTOM ORDER ${arrowRightSvg}</a>
              <a href="/how-it-works" data-link class="btn btn-outline">HOW IT WORKS</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- New Arrivals -->
    <section class="section section-burgundy">
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">DROP 04 / 2026</span>
            <h2 class="section-title">New <em>Arrivals.</em></h2>
          </div>
          <a href="/shop?collection=new" data-link class="hairline-link">VIEW NEW DROP ${arrowRightSvg}</a>
        </div>
        <div class="products-grid">
          ${newArrivals.map(productCardHtml).join('')}
        </div>
      </div>
    </section>

    <!-- Real Product Archive Gallery -->
    <section class="section">
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">ARCHIVE</span>
            <h2 class="section-title">The <em>SLYR®</em> Archive.</h2>
          </div>
          <a href="/shop" data-link class="hairline-link">VIEW ALL ${arrowRightSvg}</a>
        </div>
        <div class="campaign-grid">
          ${state.products.slice(0, 3).map((p, i) => `
            <div class="campaign-item ${i === 0 ? 'wide' : 'tall'} reveal"
                 data-lightbox="${esc(p.images?.[0] || '')}" data-title="${esc(p.name)}" data-desc="${esc(p.short_description)}" data-tag="${esc(p.category)}">
              <img src="${esc(p.images?.[0] || '')}" alt="${esc(p.name)}" loading="lazy">
              <div class="campaign-overlay">
                <span class="eyebrow muted">${esc(p.category)}</span>
                <h3 style="font-family:var(--font-serif);font-size:1.5rem;font-weight:400;margin:4px 0 0;">${esc(p.name)}</h3>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Client Testimonials -->
    ${reviews.length ? `
    <section class="section section-burgundy">
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">VERIFIED COLLECTORS</span>
            <h2 class="section-title">Voices Of <em>SLYR.</em></h2>
          </div>
          <a href="/reviews" data-link class="hairline-link">READ ALL REVIEWS ${arrowRightSvg}</a>
        </div>
        <div class="reviews-grid">
          ${reviews.map((r) => `
            <article class="review-card reveal">
              <div class="review-stars" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
              <h4>“${esc(r.title)}”</h4>
              <p>${esc(r.body)}</p>
              <div class="review-foot">
                <span>${esc(r.author_name)} · ${esc(r.location || 'Collector')}</span>
                ${r.verified_purchase ? '<span class="status-pill status-paid">VERIFIED</span>' : ''}
              </div>
            </article>`).join('')}
        </div>
      </div>
    </section>` : ''}

    <!-- Instagram / Product Look Feed (Real Uploaded Images Only) -->
    <section class="section">
      <div class="container">
        <div class="section-header-row reveal">
          <div>
            <span class="section-kicker">${esc(state.config?.instagram_handle || '@slyr.official')}</span>
            <h2 class="section-title">From The <em>Feed.</em></h2>
          </div>
          <a href="https://instagram.com" target="_blank" rel="noopener" class="hairline-link">FOLLOW ON INSTAGRAM ${arrowRightSvg}</a>
        </div>
        <div class="ig-grid">
          ${igTiles.map((it) => `
            <div class="ig-tile reveal" data-lightbox="${esc(it.src)}" data-title="${esc(it.title)}" data-desc="Follow ${esc(state.config?.instagram_handle || '@slyr.official')} for drops." data-tag="${esc(it.category)}">
              <img src="${esc(it.src)}" alt="${esc(it.title)}" loading="lazy">
              <div class="ig-tile-hover">VIEW LOOK</div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Editorial Brand Statement with Subtle Liquid Chrome -->
    <section class="liquid-band-brand" aria-label="SLYR Brand Statement">
      <div id="brand-liquid-container" class="liquid-gradient-layer" aria-hidden="true"></div>
      <div class="container brand-statement-inner reveal">
        <div class="footer-chrome-word" style="font-size:clamp(3.2rem,9vw,7.4rem);">SLYR<sup>®</sup></div>
        <p class="statement-tagline">SILVER WITH AN ATTITUDE.</p>
        <p class="statement-slogan">THE WORLD IS OURS.</p>
      </div>
    </section>

    <!-- Private Drop Newsletter -->
    <section class="section" style="padding-top:1rem;">
      <div class="container">
        <div class="newsletter-box reveal">
          <div>
            <span class="section-kicker">INNER CIRCLE</span>
            <h2 class="section-title">Private <em>Drops</em> &amp; Studio Slots.</h2>
            <p class="section-subtitle">
              Receive early access to numbered editions, seasonal silver runs, and use code <strong>ATTITUDE10</strong> for 10% off your first piece.
            </p>
          </div>
          <div>
            <form id="home-newsletter-form" class="newsletter-form">
              <input type="email" name="email" required placeholder="Enter your email address" aria-label="Email address for newsletter">
              <button type="submit" class="btn btn-chrome">JOIN</button>
            </form>
            <p id="home-newsletter-msg" class="eyebrow muted" style="margin-top:0.85rem;">NO NOISE. ONLY DROPS.</p>
          </div>
        </div>
      </div>
    </section>
  `;

  // Hero Carousel controller (pauses on hover/focus/reduced motion)
  let current = 0;
  let timer = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const showSlide = (idx) => {
    current = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    app.querySelectorAll('[data-hero-slide]').forEach((el) => el.classList.toggle('active', Number(el.dataset.heroSlide) === current));
    app.querySelectorAll('[data-hero-dot]').forEach((el) => el.classList.toggle('active', Number(el.dataset.heroDot) === current));
    const tEl = document.getElementById('hero-tagline');
    const sEl = document.getElementById('hero-slogan');
    const cEl = document.getElementById('hero-counter');
    if (tEl) tEl.textContent = HERO_SLIDES[current].tagline;
    if (sEl) sEl.textContent = HERO_SLIDES[current].slogan;
    if (cEl) cEl.textContent = `0${current + 1} / 0${HERO_SLIDES.length}`;
  };
  app.querySelectorAll('[data-hero-dot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showSlide(Number(btn.dataset.heroDot));
      if (timer) { clearInterval(timer); timer = setInterval(() => showSlide(current + 1), 6500); }
    });
  });
  const heroEl = app.querySelector('.slyr-hero');
  if (!reduced && heroEl) {
    timer = setInterval(() => showSlide(current + 1), 6500);
    heroEl.addEventListener('mouseenter', () => clearInterval(timer));
    heroEl.addEventListener('mouseleave', () => { timer = setInterval(() => showSlide(current + 1), 6500); });
  }

  // Initialize Scroll-Controlled Image Sequence Hero (GSAP ScrollTrigger + Canvas)
  const cleanupHeroSeq = initHeroSequence(
    document.getElementById('slyr-seq-hero'),
    document.getElementById('slyr-seq-canvas'),
    document.getElementById('slyr-seq-progress')
  );

  // Initialize Three.js Interactive Liquid Gradients on secondary sections
  const liquids = [
    createLiquidGradient('#collections-liquid-container', { intensity: 0.72, speed: 0.65, interactive: false }),
    createLiquidGradient('#custom-liquid-container', { intensity: 0.85, speed: 0.8, interactive: true }),
    createLiquidGradient('#brand-liquid-container', { intensity: 0.9, speed: 0.7, interactive: true }),
  ];

  // Newsletter submit
  document.getElementById('home-newsletter-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = new FormData(e.target).get('email');
    const msg = document.getElementById('home-newsletter-msg');
    try {
      const res = await api('/api/newsletter', { method: 'POST', body: { email } });
      msg.textContent = res.message;
      msg.style.color = 'var(--status-paid)';
      e.target.reset();
      toast('Subscribed to SLYR® private drops.', 'success');
    } catch (err) {
      msg.textContent = err.message;
      msg.style.color = 'var(--status-warn)';
    }
  });

  observeReveals(app);
  return () => {
    if (timer) clearInterval(timer);
    if (typeof cleanupHeroSeq === 'function') cleanupHeroSeq();
    liquids.forEach((lg) => lg?.destroy?.());
  };
}
