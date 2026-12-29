// SLYR® AI Creative Tools — digital product storefront
import { observeReveals } from '../ui.js';

export async function renderHome(app) {
  app.innerHTML = `
    <section class="slyr-seq-hero" style="min-height:92svh;display:grid;place-items:center;position:relative;overflow:hidden;background:radial-gradient(ellipse at 72% 38%,rgba(109,21,39,.52),transparent 38%),linear-gradient(135deg,#060405 12%,#19090e 58%,#060405 100%);">
      <div aria-hidden="true" style="position:absolute;inset:0;opacity:.24;background:repeating-linear-gradient(118deg,transparent 0 8%,rgba(255,255,255,.04) 8.1%,transparent 8.3%);mask-image:linear-gradient(90deg,transparent,#000);pointer-events:none"></div>
      <div class="container" style="position:relative;z-index:1;text-align:center;padding-block:8rem 5rem;">
        <p class="section-kicker reveal">SLYR — AI CREATIVE TOOLS</p>
        <h1 class="reveal" style="font-family:var(--font-display);font-size:clamp(3.2rem,10vw,9rem);font-weight:500;line-height:.92;letter-spacing:-.045em;margin:1.2rem 0 1.4rem;">STOP LEASING<br><em style="color:var(--chrome-mid)">YOUR RENDERING.</em></h1>
        <p class="section-subtitle reveal" style="max-width:640px;margin:0 auto 2rem;">Build cinematic AI films with a practical kit of workflows, prompts, and tools. Pay once. Keep your copy and its included resources for life.</p>
        <div class="reveal" style="display:flex;gap:1rem;justify-content:center;align-items:center;flex-wrap:wrap;">
          <a href="/product/ai-filmmaker-kit" data-link class="btn btn-chrome">EXPLORE THE AI FILMMAKER KIT</a>
          <span class="eyebrow muted">$25 · ONE-TIME PAYMENT</span>
        </div>
        <div class="reveal" style="margin:clamp(3rem,9vh,7rem) auto 0;max-width:960px;border:1px solid var(--border-strong);aspect-ratio:16/8;background:radial-gradient(ellipse at center,rgba(192,200,214,.17),transparent 38%),linear-gradient(145deg,#100a0e,#241018 52%,#090708);display:grid;place-items:center;position:relative;overflow:hidden;">
          <div style="position:absolute;inset:8%;border:1px solid rgba(255,255,255,.12);transform:perspective(700px) rotateX(12deg) rotateY(-8deg);box-shadow:0 0 90px rgba(170,180,200,.09),inset 0 0 55px rgba(170,180,200,.06)"></div>
          <div style="position:relative;text-align:center;padding:1rem"><span class="section-kicker">FROM IDEA TO FINAL CUT</span><div style="font-family:var(--font-display);font-size:clamp(2rem,6vw,5rem);line-height:1.05;margin:.6rem 0">MAKE THE<br><em>IMPOSSIBLE</em> MOVE.</div><span class="eyebrow muted">CINEMATIC AI WORKFLOWS · SLYR®</span></div>
          <span style="position:absolute;bottom:1rem;left:1rem" class="eyebrow muted">AI FILMMAKER KIT / 001</span><span style="position:absolute;bottom:1rem;right:1rem" class="eyebrow muted">PREVIEW</span>
        </div>
      </div>
    </section>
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
  return () => {};
}
