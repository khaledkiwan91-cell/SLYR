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
    <section class="section" style="padding-block:2rem"><div class="container"><div class="reveal" style="display:flex;align-items:center;justify-content:center;gap:1.5rem;flex-wrap:wrap;max-width:720px;margin:auto;padding:1.25rem 1.5rem;border:1px solid var(--border-strong);background:var(--bg-elevated)">
      <img src="/assets/images/slyr-ai-filmmaker-icon.png" alt="SLYR AI Filmmaker icon with a neon red frame, filmmaker portrait, and film controls." style="display:block;width:150px;height:150px;object-fit:contain;flex:0 0 150px">
      <div style="text-align:left"><span class="section-kicker">SLYR — AI FILMMAKER KIT</span><p class="eyebrow muted" style="margin:.7rem 0 1rem">$25 · ONE-TIME PAYMENT</p><a href="https://whop.com/slyr-944c/slyr-ai-filmmaker-kit/" target="_blank" rel="noopener noreferrer" class="btn btn-chrome">SHOP NOW →</a></div>
    </div></div></section>
    <section id="included" class="section section-burgundy"><div class="container">
      <div class="section-header-row reveal"><div><span class="section-kicker">THE DIGITAL PRODUCT</span><h2 class="section-title">SLYR — AI <em>Filmmaker Kit.</em></h2></div><span class="pdp-price">$25</span></div>
      <div class="split-editorial"><div class="reveal"><p class="section-subtitle">A practical guide, ready-to-use prompts, repeatable workflows, and step-by-step video tutorials that teach you how to use the kit from A to Z.</p><a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome">EXPLORE THE KIT →</a></div>
      <div class="reveal"><div class="process-mini-list">
        <div class="process-mini-item"><span class="process-num">01</span><div><h4>Build a visual story</h4><p>Plan shots and create images that establish a cinematic direction.</p></div></div>
        <div class="process-mini-item"><span class="process-num">02</span><div><h4>Bring scenes to life</h4><p>Use Seedance text-to-video and image-to-video workflows, with prompts for camera movement and transitions.</p></div></div>
        <div class="process-mini-item"><span class="process-num">03</span><div><h4>Keep characters consistent</h4><p>Use a repeatable process for references, character details, and shot continuity.</p></div></div>
        <div class="process-mini-item"><span class="process-num">04</span><div><h4>Finish and export</h4><p>Follow a start-to-finish workflow from the first idea through the final video export.</p></div></div>
      </div></div></div>
    </div></section>
    <section class="section"><div class="container" style="text-align:center"><span class="section-kicker reveal">OWN THE KIT</span><h2 class="section-title reveal">Pay once. <em>Create on your terms.</em></h2><p class="section-subtitle reveal" style="margin:0 auto 1.5rem;max-width:650px">Your purchase gives lifetime access to this version of the kit and its listed resources. Third-party tools such as Seedance have their own plans, pricing, and availability.</p><a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome reveal">EXPLORE THE KIT — $25</a></div></section>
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
