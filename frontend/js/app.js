// SLYR® Application Bootstrap & Clean History Router
import { hydrateStore } from './store.js';
import { bindGlobalChrome } from './ui.js';
import { createLiquidGradient } from './components/LiquidGradient.js';
import { renderHome } from './pages/home.js';
import { renderProduct, renderShop } from './pages/shop.js';
import { renderKit } from './pages/kit.js';
import { renderCustom } from './pages/custom.js';
import { renderAbout, renderContact, renderFaq, renderHowItWorks, renderPolicy, renderReviews, renderWork } from './pages/editorial.js';
import { renderAccount, renderCheckout, renderTrack } from './pages/commerce.js?v=2';
import { renderAdmin } from './pages/admin.js';

const appEl = document.getElementById('app');
const headerEl = document.getElementById('site-header');
const loaderEl = document.getElementById('route-loader');
let activeCleanup = null;

function setActiveNav(pathname) {
  let key = '';
  if (pathname === '/') key = 'home';
  else if (pathname.startsWith('/shop') || pathname.startsWith('/product')) key = 'shop';
  else if (pathname.startsWith('/custom')) key = 'custom';
  else if (pathname.startsWith('/work')) key = 'work';
  else if (pathname.startsWith('/about')) key = 'about';
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === key);
  });
}

function updateHeaderTransparency(pathname) {
  const isHome = pathname === '/';
  headerEl.classList.toggle('solid', !isHome);
  headerEl.classList.toggle('scrolled', !isHome || window.scrollY > 40);
}

export async function navigate(rawUrl, push = true) {
  const url = new URL(rawUrl, window.location.origin);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const query = url.searchParams;

  if (push && (window.location.pathname + window.location.search) !== (url.pathname + url.search)) {
    history.pushState(null, '', url.pathname + url.search + url.hash);
  }

  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  loaderEl.className = 'route-loader active';
  setActiveNav(path);
  updateHeaderTransparency(path);

  try {
    if (path === '/') {
      document.title = 'SLYR® — Stop Leasing Your Rendering. | AI Creative Tools';
      activeCleanup = await renderHome(appEl);
    } else if (path === '/shop') {
      document.title = 'Shop Collections — SLYR®';
      await renderShop(appEl, query);
    } else if (path === '/product/ai-filmmaker-kit') {
      document.title = 'AI Filmmaker Kit — SLYR®';
      await renderKit(appEl);
    } else if (path.startsWith('/product/')) {
      const slug = decodeURIComponent(path.replace('/product/', ''));
      document.title = `${slug.replace(/-/g, ' ')} — SLYR®`;
      await renderProduct(appEl, slug, navigate);
    } else if (path === '/custom') {
      document.title = 'Custom Grillz Order — SLYR®';
      await renderCustom(appEl);
    } else if (path === '/about') {
      document.title = 'About Us — SLYR®';
      await renderAbout(appEl);
    } else if (path === '/how-it-works') {
      document.title = 'How It Works — SLYR®';
      await renderHowItWorks(appEl);
    } else if (path === '/work') {
      document.title = 'Our Work & Gallery — SLYR®';
      await renderWork(appEl);
    } else if (path === '/reviews') {
      document.title = 'Client Reviews — SLYR®';
      await renderReviews(appEl);
    } else if (path === '/faq') {
      document.title = 'FAQ — SLYR®';
      await renderFaq(appEl);
    } else if (path === '/contact') {
      document.title = 'Contact Atelier — SLYR®';
      await renderContact(appEl);
    } else if (path === '/checkout') {
      document.title = 'Checkout — SLYR®';
      await renderCheckout(appEl, navigate);
    } else if (path === '/track') {
      document.title = 'Order Tracking — SLYR®';
      await renderTrack(appEl, query);
    } else if (path === '/account') {
      document.title = 'My Account — SLYR®';
      await renderAccount(appEl, navigate);
    } else if (path === '/admin') {
      document.title = 'Admin Dashboard — SLYR®';
      await renderAdmin(appEl, navigate);
    } else if (path.startsWith('/policies/')) {
      const key = path.replace('/policies/', '');
      document.title = `${key.toUpperCase()} Policy — SLYR®`;
      await renderPolicy(appEl, key);
    } else {
      document.title = 'Page Not Found — SLYR®';
      appEl.innerHTML = `<section class="page-banner" style="min-height:70vh;display:flex;align-items:center;"><div class="container"><h1>404 — Lost In <em>Shadow.</em></h1><p class="section-subtitle">The page you're looking for doesn't exist.</p><br><a href="/" data-link class="btn btn-chrome">RETURN HOME</a></div></section>`;
    }
  } catch (err) {
    console.error('Route render failed:', err);
    appEl.innerHTML = `<section class="page-banner"><div class="container"><h1>Something Went Wrong</h1><p class="section-subtitle">${err.message}</p><br><a href="/" data-link class="btn btn-chrome">RETURN HOME</a></div></section>`;
  } finally {
    loaderEl.className = 'route-loader done';
    setTimeout(() => { loaderEl.className = 'route-loader'; }, 240);
    if (!url.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
}

async function boot() {
  window.addEventListener('scroll', () => updateHeaderTransparency(window.location.pathname), { passive: true });
  window.addEventListener('popstate', () => navigate(window.location.href, false));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) return;
    e.preventDefault();
    navigate(href, true);
  });

  bindGlobalChrome(navigate);
  createLiquidGradient('#footer-liquid-container', { intensity: 0.65, speed: 0.5, interactive: false });
  await hydrateStore();
  await navigate(window.location.href, false);
}

boot();
