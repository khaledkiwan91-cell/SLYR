/**
 * SLYR® — Scroll-Controlled Image Sequence Hero (Canvas + GSAP ScrollTrigger)
 *
 * Plays 192 numerically ordered JPG frames as the user scrolls down.
 * - Initial state: frame 0001 (lips closed).
 * - Scroll down: progressively opens lips and reveals silver grillz.
 * - Scroll up: reverses smoothly.
 * - No autoplay, no crossfades, pins hero during reveal.
 * - Progressive loading: loads frame 1 immediately, then batches remaining frames.
 */

export function initHeroSequence(heroEl, canvasEl, progressEl) {
  if (!heroEl || !canvasEl) return () => {};

  const ctx = canvasEl.getContext('2d', { alpha: false });
  if (!ctx) return () => {};

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  let disposed = false;
  let trigger = null;
  let tween = null;
  let images = [];
  let frameCount = 0;
  let currentFrame = 0;
  let lastDrawn = -1;

  const drawCover = (img) => {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const cw = canvasEl.width;
    const ch = canvasEl.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  const renderFrame = (index) => {
    if (disposed || frameCount === 0) return;
    const idx = Math.max(0, Math.min(frameCount - 1, Math.round(index)));
    if (idx === lastDrawn) return;

    // Draw target frame if loaded, otherwise fall back to nearest loaded earlier frame
    let img = images[idx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let i = idx - 1; i >= 0; i--) {
        if (images[i] && images[i].complete && images[i].naturalWidth > 0) {
          img = images[i];
          break;
        }
      }
    }
    if (img) {
      drawCover(img);
      lastDrawn = idx;
    }

    if (progressEl) {
      const pct = Math.round((idx / Math.max(1, frameCount - 1)) * 100);
      progressEl.textContent = `${String(idx + 1).padStart(3, '0')} / ${frameCount} · ${pct}%`;
    }
  };

  const resizeCanvas = () => {
    if (disposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.25 : 1.75);
    const w = Math.max(1, Math.floor(heroEl.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.floor(heroEl.clientHeight || window.innerHeight));
    canvasEl.width = Math.floor(w * dpr);
    canvasEl.height = Math.floor(h * dpr);
    lastDrawn = -1;
    renderFrame(currentFrame);
  };

  const onResize = () => resizeCanvas();
  window.addEventListener('resize', onResize, { passive: true });
  resizeCanvas();

  const start = async () => {
    let urls = [];
    try {
      const res = await fetch('/assets/hero-sequence/manifest.json');
      if (!res.ok) throw new Error('Manifest missing');
      urls = await res.json();
    } catch {
      return;
    }
    if (disposed || !Array.isArray(urls) || urls.length === 0) return;

    // Ensure strict numeric sort by filename digits
    urls.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return na - nb;
    });

    frameCount = urls.length;
    images = new Array(frameCount);

    // 1. Load frame 0 immediately so initial render is instant (lips closed)
    const loadFrame = (i) =>
      new Promise((resolve) => {
        if (disposed) return resolve();
        const img = new Image();
        img.decoding = 'async';
        img.src = urls[i];
        img.onload = () => {
          images[i] = img;
          if (i === 0 || i === currentFrame) {
            lastDrawn = -1;
            renderFrame(currentFrame);
          }
          resolve();
        };
        img.onerror = () => resolve();
      });

    await loadFrame(0);

    // 2. Wire GSAP ScrollTrigger scrub & pin
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && gsap && ScrollTrigger) {
      const state = { frame: 0 };
      const scrollDistance = window.innerWidth < 640 ? '+=180%' : '+=240%';
      tween = gsap.to(state, {
        frame: frameCount - 1,
        ease: 'none',
        scrollTrigger: {
          trigger: heroEl,
          start: 'top top',
          end: scrollDistance,
          scrub: 0.35,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
        onUpdate: () => {
          currentFrame = Math.round(state.frame);
          renderFrame(currentFrame);
        },
      });
      trigger = tween.scrollTrigger;
    }

    // 3. Progressively preload remaining frames in small non-blocking batches
    const firstBatchEnd = Math.min(24, frameCount);
    for (let i = 1; i < firstBatchEnd; i++) {
      if (disposed) return;
      loadFrame(i);
    }
    const batchSize = 8;
    for (let startIdx = firstBatchEnd; startIdx < frameCount; startIdx += batchSize) {
      if (disposed) return;
      const chunk = [];
      for (let j = startIdx; j < Math.min(startIdx + batchSize, frameCount); j++) {
        chunk.push(loadFrame(j));
      }
      await Promise.all(chunk);
    }
  };

  start();

  return () => {
    disposed = true;
    window.removeEventListener('resize', onResize);
    if (trigger) trigger.kill();
    if (tween) tween.kill();
    images = [];
  };
}
