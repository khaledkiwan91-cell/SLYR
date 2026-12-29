// SLYR® AI Creative Tools — digital product storefront
import { observeReveals } from '../ui.js';
import { initHeroSequence } from '../components/HeroSequence.js';

export async function renderHome(app) {
  app.innerHTML = `
    <section id="slyr-seq-hero" class="slyr-seq-hero" aria-label="SLYR AI Creative Tools cinematic hero">
      <canvas id="slyr-seq-canvas" class="slyr-seq-canvas" aria-hidden="true"></canvas>
      <div class="slyr-seq-overlay" aria-hidden="true"></div>
      <div class="slyr-seq-content">
        <h1 class="slyr-seq-title">SLYR<sup>®</sup></h1>
        <p class="slyr-seq-tagline">STOP LEASING YOUR RENDERING.</p>
        <p class="slyr-seq-slogan">AI CREATIVE TOOLS · AI FILMMAKER KIT</p>
        <div class="slyr-seq-actions">
          <a href="/product/ai-filmmaker-kit" data-link class="slyr-seq-btn-primary">EXPLORE THE KIT · $25 →</a>
        </div>
      </div>
      <div class="slyr-seq-footer">
        <span class="slyr-seq-scroll-cue">↓ SCROLL TO REVEAL</span>
        <span id="slyr-seq-progress" class="slyr-seq-progress">001 / 192 · 0%</span>
      </div>
    </section>
    <section class="section" style="padding-block:2rem"><div class="container"><div class="reveal" style="display:flex;align-items:center;justify-content:space-between;gap:2rem;flex-wrap:wrap;width:100%;margin:auto">
      <img src="/assets/images/slyr-ai-filmmaker-icon.png" alt="SLYR AI Filmmaker icon with a neon red frame, filmmaker portrait, and film controls." style="display:block;width:210px;height:210px;object-fit:contain;flex:0 0 210px">
      <div style="text-align:left"><span class="section-kicker">SLYR — AI FILMMAKER KIT</span><p class="eyebrow muted" style="margin:.7rem 0 1rem">$25 · ONE-TIME PAYMENT</p><a href="https://whop.com/slyr-944c/slyr-ai-filmmaker-kit/" target="_blank" rel="noopener noreferrer" class="btn btn-chrome">SHOP NOW →</a></div>
    </div></div></section>
    <section id="included" class="section section-burgundy"><div class="container">
      <div class="section-header-row reveal"><div><span class="section-kicker">THE DIGITAL PRODUCT</span><h2 class="section-title">SLYR — AI <em>Filmmaker Kit.</em></h2></div><span class="pdp-price">$25</span></div>
      <div class="split-editorial"><div class="reveal"><p class="section-subtitle">Step-by-step video lessons across three tracks: create cinematic AI films, build an Instagram account and content plan for reach, then create a digital product and launch it through your own website.</p><a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome">EXPLORE THE KIT →</a></div>
      <div class="reveal"><div class="process-mini-list">
        <div class="process-mini-item"><span class="process-num">01</span><div><h4>Make cinematic AI videos</h4><p>Plan scenes, create and animate images, guide camera movement, and finish a video from idea to export.</p></div></div>
        <div class="process-mini-item"><span class="process-num">02</span><div><h4>Prepare an Instagram account to grow</h4><p>Clarify your niche and profile, plan Reels with strong hooks, and build a consistent content schedule.</p></div></div>
        <div class="process-mini-item"><span class="process-num">03</span><div><h4>Create and sell a digital product</h4><p>Shape an offer, make a simple website, set up checkout and delivery, then promote and improve it.</p></div></div>
      </div></div></div>
    </div></section>
    <section class="section"><div class="container" style="text-align:center"><span class="section-kicker reveal">OWN THE KIT</span><h2 class="section-title reveal">Pay once. <em>Create on your terms.</em></h2><p class="section-subtitle reveal" style="margin:0 auto 1.5rem;max-width:650px">Your purchase gives lifetime access to this version of the kit and its listed resources. Third-party tools such as Seedance have their own plans, pricing, and availability. No specific reach, virality, or income is guaranteed.</p><a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome reveal">EXPLORE THE KIT — $25</a></div></section>
  `;
  observeReveals(app);
  const cleanupHeroSeq = initHeroSequence(
    document.getElementById('slyr-seq-hero'),
    document.getElementById('slyr-seq-canvas'),
    document.getElementById('slyr-seq-progress')
  );
  return () => {
    if (typeof cleanupHeroSeq === 'function') cleanupHeroSeq();
  };
}
