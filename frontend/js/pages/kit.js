import { observeReveals } from '../ui.js';

export async function renderKit(app) {
  app.innerHTML = `
    <section class="page-banner" style="min-height:56vh;display:flex;align-items:end;background:radial-gradient(ellipse at 78% 24%,rgba(109,21,39,.5),transparent 34%),linear-gradient(120deg,#060405,#17090e 62%,#060405)">
      <div class="container" style="padding-bottom:4rem">
        <div class="breadcrumb"><a href="/" data-link>SLYR</a><span>/</span><span>AI Creative Tools</span></div>
        <span class="section-kicker">SLYR — AI FILMMAKER KIT</span>
        <h1 style="max-width:900px">Make cinematic AI films.<br><em>Own your workflow.</em></h1>
        <p class="section-subtitle" style="max-width:680px">A practical guide, tools, prompts, and workflows to take your film from concept to export. One payment of $25.</p>
      </div>
    </section>
    <section class="section"><div class="container"><div class="split-editorial">
      <div class="reveal" style="aspect-ratio:4/5;max-height:650px;display:grid;place-items:center;text-align:center;padding:2rem;background:radial-gradient(ellipse at 50% 42%,rgba(180,190,210,.2),transparent 28%),linear-gradient(145deg,#171116,#310d19 50%,#070608);border:1px solid var(--border-strong);position:relative;overflow:hidden">
        <div style="position:absolute;inset:7%;border:1px solid rgba(255,255,255,.16);transform:perspective(800px) rotateY(-12deg) rotateX(6deg);box-shadow:0 0 100px rgba(191,201,220,.12),inset 0 0 70px rgba(191,201,220,.08)"></div>
        <div style="position:relative"><span class="section-kicker">SLYR® / DIGITAL EDITION 001</span><div style="font:500 clamp(2.8rem,7vw,5.5rem)/.94 var(--font-display);margin:1rem 0">AI<br><em>FILMMAKER</em><br>KIT</div><span class="eyebrow muted">GUIDE · PROMPTS · WORKFLOWS</span></div>
      </div>
      <div class="reveal"><span class="section-kicker">THE COMPLETE CREATIVE WORKFLOW</span><h2 class="section-title">From first idea<br>to <em>final export.</em></h2>
        <p class="pdp-desc">Learn a repeatable approach to making cinematic videos with AI. Build a visual direction, create and animate images, guide the camera, and bring scenes together into a finished film.</p>
        <div class="pdp-price-row" style="margin:1.4rem 0"><span class="pdp-price">$25</span><span class="eyebrow muted">ONE-TIME PAYMENT</span></div>
        <a href="#purchase" class="btn btn-chrome">BUY NOW — $25 →</a>
        <p class="eyebrow muted" style="margin-top:1rem">Instant access after confirmed payment · No SLYR subscription</p>
        <div class="process-mini-list" style="margin-top:2rem">
          <div class="process-mini-item"><span class="process-num">01</span><div><h4>Text-to-video with Seedance</h4><p>Shape a scene from a written idea with structured prompts and practical shot planning.</p></div></div>
          <div class="process-mini-item"><span class="process-num">02</span><div><h4>Image-to-video</h4><p>Create a visual first, then guide movement and action while keeping the composition intentional.</p></div></div>
          <div class="process-mini-item"><span class="process-num">03</span><div><h4>Character continuity</h4><p>Use references and a repeatable description system to keep a character recognizable across shots.</p></div></div>
          <div class="process-mini-item"><span class="process-num">04</span><div><h4>Camera and transitions</h4><p>Prompts and workflows for camera direction, motion, and connecting scenes.</p></div></div>
          <div class="process-mini-item"><span class="process-num">05</span><div><h4>Complete film workflow</h4><p>Move from concept and shot list through generation, editing, and export.</p></div></div>
        </div>
      </div>
    </div></div></section>
    <section class="section section-burgundy"><div class="container"><div class="section-header-row"><div><span class="section-kicker">WHAT'S INCLUDED</span><h2 class="section-title">Your creative <em>toolkit.</em></h2></div></div>
      <div class="collections-grid">
        <article class="review-card reveal"><span class="process-num">A</span><h3>Practical guide</h3><p>Clear instruction for designing a cinematic AI video workflow from concept through export.</p></article>
        <article class="review-card reveal"><span class="process-num">B</span><h3>Ready-to-use prompts</h3><p>Prompt frameworks for scenes, characters, camera movement, and visual consistency.</p></article>
        <article class="review-card reveal"><span class="process-num">C</span><h3>Workflow resources</h3><p>Helpful files and repeatable steps to plan, generate, organize, and finish your work.</p></article>
      </div>
    </div></section>
    <section id="purchase" class="section"><div class="container" style="max-width:760px;text-align:center"><span class="section-kicker">OWN THE PROCESS</span><h2 class="section-title">SLYR — AI Filmmaker Kit</h2><p class="section-subtitle">$25 USD · one-time payment</p><p class="section-subtitle">Lifetime access applies to this version of the kit and its specifically included resources. Seedance and other third-party services set their own prices, plans, and availability; no lifetime access to those services is included.</p><div style="margin-top:1.5rem"><button type="button" class="btn btn-chrome" disabled aria-describedby="purchase-note">PAYMENT SETUP IN PROGRESS</button></div><p id="purchase-note" class="eyebrow muted" style="margin-top:.8rem">Checkout will open when the payment provider and product files are connected.</p></div></section>
  `;
  observeReveals(app);
}
