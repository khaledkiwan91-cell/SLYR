// SLYR® Reactive Client Store
import { api, toast } from './api.js';

export const state = {
  config: null,
  user: null,
  cart: { items: [], count: 0, subtotal_cents: 0 },
  wishlistIds: new Set(),
  collections: [],
  products: [],
  pendingAuthCallback: null,
};

export async function hydrateStore() {
  const [cfg, me, cart, cols, prods] = await Promise.all([
    api('/api/config'),
    api('/api/auth/me').catch(() => ({ user: null })),
    api('/api/cart').catch(() => ({ items: [], count: 0, subtotal_cents: 0 })),
    api('/api/collections').catch(() => ({ collections: [] })),
    api('/api/products').catch(() => ({ products: [] })),
  ]);
  state.config = cfg;
  state.user = me.user;
  state.cart = cart;
  state.collections = cols.collections || [];
  state.products = prods.products || [];
  if (state.user) {
    await refreshWishlist();
  } else {
    state.wishlistIds = new Set();
  }
  syncHeaderIndicators();
}

export async function refreshCart() {
  state.cart = await api('/api/cart');
  syncHeaderIndicators();
  return state.cart;
}

export async function refreshWishlist() {
  if (!state.user) {
    state.wishlistIds = new Set();
    return [];
  }
  try {
    const res = await api('/api/wishlist');
    state.wishlistIds = new Set((res.items || []).map((p) => p.id));
    return res.items || [];
  } catch {
    return [];
  }
}

export async function refreshProducts() {
  const res = await api('/api/products');
  state.products = res.products || [];
  return state.products;
}

export function syncHeaderIndicators() {
  const badge = document.getElementById('header-cart-count');
  if (badge) {
    const count = state.cart.count || 0;
    badge.textContent = String(count);
    badge.hidden = count <= 0;
  }
  const acct = document.getElementById('btn-account-link');
  if (acct) {
    acct.setAttribute('aria-label', state.user ? `Account (${state.user.full_name})` : 'Sign in or Account');
    acct.title = state.user ? `${state.user.full_name}` : 'Account';
  }
  const mobileAdmin = document.getElementById('mobile-admin-link');
  if (mobileAdmin) {
    mobileAdmin.hidden = !(state.user && state.user.role === 'admin');
  }
}

export async function toggleWishlistItem(productId) {
  if (!state.user) {
    toast('Sign in to save pieces to your wishlist.', 'info');
    document.dispatchEvent(new CustomEvent('slyr:open-auth', { detail: { tab: 'login' } }));
    return false;
  }
  try {
    if (state.wishlistIds.has(productId)) {
      await api(`/api/wishlist/${productId}`, { method: 'DELETE' });
      state.wishlistIds.delete(productId);
      toast('Removed from wishlist.', 'info');
    } else {
      await api(`/api/wishlist/${productId}`, { method: 'POST' });
      state.wishlistIds.add(productId);
      toast('Saved to your wishlist.', 'success');
    }
    return state.wishlistIds.has(productId);
  } catch (err) {
    toast(err.message, 'error');
    return state.wishlistIds.has(productId);
  }
}

export async function addToCartQuick(productId, opts = {}) {
  try {
    state.cart = await api('/api/cart/items', {
      method: 'POST',
      body: {
        product_id: Number(productId),
        quantity: Number(opts.quantity || 1),
        selected_design: opts.selected_design || '',
        selected_finish: opts.selected_finish || '',
        selected_teeth: opts.selected_teeth || '6 Top',
        engraving: opts.engraving || '',
      },
    });
    syncHeaderIndicators();
    toast('Added to your SLYR® vault bag.', 'success');
    return true;
  } catch (err) {
    toast(err.message, 'error');
    return false;
  }
}
