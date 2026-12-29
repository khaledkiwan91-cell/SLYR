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
    <section class="section" style="padding-bottom:0"><div class="container" style="display:grid;place-items:center"><div class="reveal" style="max-width:640px;width:100%;border:1px solid var(--border-strong);aspect-ratio:9/10;background:#100a0e;position:relative;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.42)">
      <img src="/assets/images/slyr-ai-filmmaker-kit-poster.png" alt="SLYR AI Filmmaker Kit cover: Stop Leasing Your Rendering, with the $25 one-time price and included Seedance guide, workflows, prompts, and resources." style="display:block;width:100%;height:100%;object-fit:contain;">
    </div></div></section>
    <section id="included" class="section section-burgundy"><div class="container">
      <div class="section-header-row reveal"><div><span class="section-kicker">THE DIGITAL PRODUCT</span><h2 class="section-title">SLYR — AI <em>Filmmaker Kit.</em></h2></div><span class="pdp-price">$25</span></div>
      <div class="split-editorial"><div class="reveal"><p class="section-subtitle">A practical guide, ready-to-use prompts, and repeatable workflows for turning an idea into a finished cinematic AI video.</p><a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome">EXPLORE THE KIT →</a></div>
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
