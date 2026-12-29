import { observeReveals } from '../ui.js';

export async function renderKit(app) {
  app.innerHTML = `
    <section class="page-banner" style="min-height:56vh;display:flex;align-items:end;background:radial-gradient(ellipse at 78% 24%,rgba(109,21,39,.5),transparent 34%),linear-gradient(120deg,#060405,#17090e 62%,#060405)">
      <div class="container" style="padding-bottom:4rem">
        <div class="breadcrumb"><a href="/" data-link>SLYR</a><span>/</span><span>AI Creative Tools</span></div>
        <span class="section-kicker">SLYR — AI FILMMAKER KIT</span>
        <h1 style="max-width:900px">Make cinematic AI films.<br><em>Own your workflow.</em></h1>
        <p class="section-subtitle" style="max-width:760px">One practical, A-to-Z video program covering cinematic AI filmmaking, Instagram content and account growth, and creating and selling a digital product through your own website. One payment of $25.</p>
      </div>
    </section>
    <section class="section"><div class="container"><div class="split-editorial">
      <div class="reveal" style="display:grid;place-items:center;align-self:center">
        <img src="/assets/images/slyr-ai-filmmaker-icon.png" alt="SLYR AI Filmmaker icon with a neon red frame, filmmaker portrait, and film controls." style="display:block;width:min(230px,70vw);height:min(230px,70vw);object-fit:contain">
      </div>
      <div class="reveal"><span class="section-kicker">TRACK 01 · AI FILMMAKING</span><h2 class="section-title">From first idea<br>to <em>final export.</em></h2>
        <p class="pdp-desc">Follow clear, step-by-step video tutorials that teach you how to use the kit from A to Z. Learn to shape a visual direction, create and animate images, guide the camera, and bring scenes together into a finished film.</p>
        <div class="pdp-price-row" style="margin:1.4rem 0"><span class="pdp-price">$25</span><span class="eyebrow muted">ONE-TIME PAYMENT</span></div>
        <a href="https://whop.com/slyr-944c/slyr-ai-filmmaker-kit/" target="_blank" rel="noopener noreferrer" class="btn btn-chrome">SHOP NOW — $25 →</a>
        <p class="eyebrow muted" style="margin-top:1rem">One-time payment · Secure checkout with Whop</p>
        <div class="process-mini-list" style="margin-top:2rem">
          <div class="process-mini-item"><span class="process-num">01</span><div><h4>Text-to-video with Seedance</h4><p>Shape a scene from a written idea with structured prompts and practical shot planning.</p></div></div>
          <div class="process-mini-item"><span class="process-num">02</span><div><h4>Image-to-video</h4><p>Create a visual first, then guide movement and action while keeping the composition intentional.</p></div></div>
          <div class="process-mini-item"><span class="process-num">03</span><div><h4>Character continuity</h4><p>Use references and a repeatable description system to keep a character recognizable across shots.</p></div></div>
          <div class="process-mini-item"><span class="process-num">04</span><div><h4>Camera and transitions</h4><p>Prompts and workflows for camera direction, motion, and connecting scenes.</p></div></div>
          <div class="process-mini-item"><span class="process-num">05</span><div><h4>Complete film workflow</h4><p>Move from concept and shot list through generation, editing, and export.</p></div></div>
        </div>
      </div>
    </div></div></section>
    <section class="section section-burgundy"><div class="container"><div class="section-header-row"><div><span class="section-kicker">WHAT'S INCLUDED · THREE STEP-BY-STEP TRACKS</span><h2 class="section-title">Create. Grow. <em>Sell.</em></h2><p class="section-subtitle" style="max-width:760px">Follow clear video lessons and practical workflows that take you through each stage, from making the content to building an offer around it.</p></div></div>
      <div class="kit-curriculum-grid">
        <article class="kit-curriculum-card reveal"><span class="section-kicker">TRACK 01</span><h3>Cinematic AI filmmaking</h3><p>Learn a repeatable production workflow and turn a rough idea into a polished short video.</p><ul class="kit-track-list"><li>Develop an idea, visual direction, shot list, and scene prompts.</li><li>Create images, then animate them with text-to-video and image-to-video workflows.</li><li>Maintain character continuity and direct camera motion, framing, and transitions.</li><li>Organize, edit, and export a finished video.</li></ul></article>
        <article class="kit-curriculum-card reveal"><span class="section-kicker">TRACK 02</span><h3>Instagram account and growth</h3><p>Set up a focused profile and create a consistent content system designed to improve discovery and reach.</p><ul class="kit-track-list"><li>Choose a niche, audience, profile direction, bio, and visual identity.</li><li>Plan Reels with clear hooks, story beats, and calls to action.</li><li>Build repeatable content pillars and a realistic publishing schedule.</li><li>Read engagement insights and refine future content based on what viewers respond to.</li></ul></article>
        <article class="kit-curriculum-card reveal"><span class="section-kicker">TRACK 03</span><h3>Build and sell a digital product</h3><p>Turn useful knowledge or a creative skill into an offer people can understand and buy online.</p><ul class="kit-track-list"><li>Choose a specific audience and problem, then shape a useful product.</li><li>Create a simple website and product page with clear pricing and messaging.</li><li>Set up checkout and digital delivery, then plan how to introduce the offer.</li><li>Promote it, review customer response, and improve the product over time.</li></ul></article>
      </div>
      <p class="kit-results-note">Reach, virality, and sales depend on your content, audience, execution, and other factors. The kit teaches practical methods but does not guarantee views or income.</p>
    </div></section>
    <section id="purchase" class="section"><div class="container" style="max-width:760px;text-align:center"><span class="section-kicker">OWN THE PROCESS</span><h2 class="section-title">SLYR — AI Filmmaker Kit</h2><p class="section-subtitle">$25 USD · one-time payment</p><p class="section-subtitle">Lifetime access applies to this version of the kit and its specifically included resources. Seedance and other third-party services set their own prices, plans, and availability; no lifetime access to those services is included.</p><div style="margin-top:1.5rem"><a class="btn btn-chrome" href="https://whop.com/slyr-944c/slyr-ai-filmmaker-kit/" target="_blank" rel="noopener noreferrer">BUY NOW — $25 →</a></div><p id="purchase-note" class="eyebrow muted" style="margin-top:.8rem">Secure one-time checkout hosted by Whop.</p></div></section>
  `;
  observeReveals(app);
}
