/**
 * BAMBOOLUME Main Application Controller
 * Handcrafted Botanical Solar Lanterns
 */

class App {
  constructor() {
    this.products = window.PRODUCTS_DATA || [];
    this.wishlist = this.loadWishlist();
    this.activeCategory = 'all';
    this.activeSort = 'featured';
    this.searchQuery = '';
    this.currentSimulatorMode = 'night';
    this.selectedCardSizes = {}; // Maps productId -> sizeId
    this.selectedCardCombos = {}; // Maps productId -> comboQty (1 to 5)
    this.modalActiveProductId = null;
    this.modalSelectedSizeId = null;
    this.modalSelectedComboQty = 1;

    this.init();
  }

  getComboDetails(product, qty = 1, sizeId = null) {
    let basePrice = product.price;
    let originalUnit = product.originalPrice || product.price;
    if (sizeId && product.variants?.sizes) {
      const s = product.variants.sizes.find(x => x.id === sizeId);
      if (s) {
        basePrice = s.price;
        originalUnit = s.originalPrice || s.price;
      }
    }
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
    const matchedPack = product.comboOffers?.find(c => c.qty === cleanQty);
    let discountPct = 0;
    let label = '1 Lamp (Single Unit)';
    if (cleanQty >= 12) {
      discountPct = 25;
      label = cleanQty === 12 ? '12-Pack (Full Terrace / Venue)' : `${cleanQty} Lamps (Full Terrace 25% OFF)`;
    } else if (cleanQty >= 6) {
      discountPct = 15;
      label = cleanQty === 6 ? '6-Pack (Small Lounge / Pergola)' : `${cleanQty} Lamps (Venue Starter 15% OFF)`;
    } else if (cleanQty >= 4) {
      discountPct = 12;
      label = cleanQty === 4 ? '4-Pack (Home Patio)' : `${cleanQty} Lamps (Home Patio 12% OFF)`;
    } else if (matchedPack) {
      discountPct = matchedPack.discountPct || 0;
      label = matchedPack.title || '1 Lamp (Single Unit)';
    } else if (cleanQty > 1) {
      label = `${cleanQty} Lamps`;
    }

    const pricing = window.BAMBOOLUME_PRICING.calcUnitDiscountTotal(basePrice, cleanQty, discountPct);
    const regularTotal = pricing.regularTotal;
    const discountedTotal = pricing.netTotal;
    const savedAmount = pricing.discountAmount;
    const perUnit = (discountedTotal / cleanQty).toFixed(2);

    return {
      qty: cleanQty,
      discountPct,
      label,
      basePrice,
      regularTotal,
      discountedTotal,
      savedAmount,
      perUnit
    };
  }

  async syncShopifyStock() {
    if (!window.shopifyIntegration?.fetchLiveInventory) return;
    await window.shopifyIntegration.fetchLiveInventory();
    this.renderProducts();
  }

  getProductStockInfo(product, sizeId = null) {
    if (window.shopifyIntegration?.getStockForProduct) {
      return window.shopifyIntegration.getStockForProduct(product, sizeId);
    }
    const fallback = product?.stockCount ?? 0;
    return {
      inStock: product?.inStock !== false && fallback > 0,
      stockCount: fallback,
      isLiveCount: false
    };
  }

  renderStockPillMarkup(stockInfo) {
    if (!stockInfo.inStock) {
      return '<span class="stock-status-pill sold-out">SOLD OUT</span>';
    }
    const label = stockInfo.isLiveCount && typeof stockInfo.stockCount === 'number' && stockInfo.stockCount <= 10
      ? `IN STOCK (${stockInfo.stockCount} LEFT)`
      : 'IN STOCK — SHIPS IN 2–3 DAYS';
    return `<span class="stock-status-pill in-stock">${label}</span>`;
  }

  ensureInStock(product, sizeId = null) {
    if (this.getProductStockInfo(product, sizeId).inStock) return true;
    this.showToast('This item is currently sold out.', 'info');
    return false;
  }

  init() {
    this.initTheme();
    this.initHero();
    this.initSimulatorVideo();
    this.bindEvents();
    this.renderProducts();
    this.renderSceneKits();
    this.syncShopifyStock();
    this.updateWishlistCount();
    this.handleUrlProductParam();

    if (window.lucide) window.lucide.createIcons();
  }

  /** Render curated multi-lamp scene kits below #products-grid with Shopify-exact tier math. */
  renderSceneKits() {
    const mount = document.getElementById('scene-kits-section');
    const kits = window.SCENE_KITS || [];
    if (!mount || !kits.length || !window.BAMBOOLUME_PRICING?.calcMixedKitTotals) return;

    const cardsHtml = kits.map(kit => {
      const totals = window.BAMBOOLUME_PRICING.calcMixedKitTotals(kit.items, this.products);
      const thumbsHtml = kit.items.map(item => {
        const product = this.products.find(p => p.id === item.productId);
        const size = item.sizeId && product?.variants?.sizes
          ? product.variants.sizes.find(s => s.id === item.sizeId)
          : null;
        const imgSrc = size?.image || product?.image || '';
        return `<div class="scene-kit-thumb"><img src="${imgSrc}" alt="${item.shortLabel}" loading="lazy"><span>${item.shortLabel}</span></div>`;
      }).join('');

      return `
        <article class="scene-kit-card" data-kit-id="${kit.id}">
          <div class="scene-kit-top">
            <span class="scene-kit-badge">${kit.badge}</span>
            <span class="scene-kit-save">Save $${totals.discountAmount.toFixed(2)}</span>
          </div>
          <h3 class="scene-kit-title">${kit.name}</h3>
          <p class="scene-kit-subtitle">${kit.subtitle}</p>
          <div class="scene-kit-thumbs">${thumbsHtml}</div>
          <p class="scene-kit-specs">${kit.specNote}</p>
          <div class="scene-kit-footer">
            <div class="scene-kit-price-block">
              <span class="scene-kit-net">$${totals.netTotal.toFixed(2)}</span>
              <span class="scene-kit-reg">$${totals.regularTotal.toFixed(2)}</span>
              <span class="scene-kit-per">($${(totals.netTotal / totals.totalUnits).toFixed(2)}/lamp)</span>
            </div>
            <button type="button" class="btn-primary-gold scene-kit-btn" onclick="window.app.addSceneKit('${kit.id}')">
              Add ${totals.totalUnits}-Lamp Kit
            </button>
          </div>
        </article>
      `;
    }).join('');

    mount.innerHTML = `
      <div class="scene-kits-header">
        <div>
          <span class="section-eyebrow">CURATED SCENE SETS</span>
          <h3 class="scene-kits-heading">Or Add a Ready-Made Multi-Lamp Scene</h3>
          <p class="scene-kits-lead">One click loads the full layered setup into your bag with automatic 12%–15% Hospitality Tier savings matched to checkout.</p>
        </div>
      </div>
      <div class="scene-kits-grid">${cardsHtml}</div>
    `;
  }

  /** Add all items in a curated Scene Kit into CartManager and open the Cart Drawer. */
  addSceneKit(kitId) {
    const kit = (window.SCENE_KITS || []).find(k => k.id === kitId);
    if (!kit || !window.cart) return;

    for (const item of kit.items) {
      const product = this.products.find(p => p.id === item.productId);
      if (!product) continue;
      const size = item.sizeId && product.variants?.sizes
        ? product.variants.sizes.find(s => s.id === item.sizeId)
        : null;
      if (!this.ensureInStock(product, size?.id || null)) return;
    }

    for (const item of kit.items) {
      const product = this.products.find(p => p.id === item.productId);
      if (!product) continue;
      const size = item.sizeId && product.variants?.sizes
        ? product.variants.sizes.find(s => s.id === item.sizeId)
        : null;
      const sizeLabel = size ? `${size.label} (${size.dimension})` : null;
      const sizeImage = size ? size.image : product.image;
      const unitPrice = size ? size.price : product.price;
      window.cart.addItem(product, item.qty, null, sizeLabel, unitPrice, sizeImage);
    }

    const totals = window.BAMBOOLUME_PRICING?.calcMixedKitTotals?.(kit.items, this.products);
    if (totals) {
      this.showToast(`${kit.name} added — $${totals.netTotal.toFixed(2)} (${totals.discountPct}% OFF unlocked)`, 'success');
    }
    window.cart.openCartDrawer();
  }

  handleUrlProductParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const target = params.get('product');
      if (!target) return;
      const matched = this.products.find(p => p.id === target || p.slug === target);
      if (matched) {
        this.openProductModal(matched.id);
      }
    } catch (_) {}
  }

  copyProductLink(productId) {
    const product = this.getProductById(productId);
    if (!product) return;
    const shareUrl = `${window.location.origin}${product.url || `/?product=${product.id}`}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        this.showToast('Product link copied!', 'success');
      }).catch(() => {
        this.showToast(shareUrl, 'info');
      });
    } else {
      this.showToast(shareUrl, 'info');
    }
  }

  /* ================= THEME TOGGLE ================= */
  initTheme() {
    const saved = localStorage.getItem('bamboolume_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);

    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('bamboolume_theme', next);
      this.showToast(`Switched to ${next} theme mode`, 'info');
    });
  }

  /* ================= HERO CONTROLLER ================= */
  initHero() {
    const featured = this.products.find(p => p.id === 'lantern-1');
    const heroImg = document.getElementById('hero-image');
    if (heroImg && featured) {
      heroImg.src = featured.image;
    }
  }

  quickAddFeatured(id) {
    const product = this.products.find(p => p.id === id);
    if (!product || !window.cart) return;

    const activeSizeId = this.selectedCardSizes[id] || (product.variants?.sizes ? product.variants.sizes[0].id : null);
    if (!this.ensureInStock(product, activeSizeId)) return;
    const size = product.variants?.sizes ? (product.variants.sizes.find(s => s.id === activeSizeId) || product.variants.sizes[0]) : null;
    const sizeLabel = size ? `${size.label} (${size.dimension})` : null;
    const sizeImage = size ? size.image : product.image;

    const comboQty = this.selectedCardCombos[id] || 1;
    const comboDetails = this.getComboDetails(product, comboQty, activeSizeId);

    if (comboQty > 1) {
      window.cart.addItem(product, 1, null, sizeLabel, comboDetails.discountedTotal, sizeImage, comboDetails);
    } else {
      window.cart.addItem(product, 1, null, sizeLabel, size ? size.price : product.price, sizeImage);
    }
    window.cart.openCartDrawer();
  }

  /* ================= DAY-TO-NIGHT GARDEN SIMULATOR ================= */
  ensureSimulatorVideoSrc(video) {
    if (!video) return false;
    if (!video.getAttribute('src') && video.dataset.src) {
      video.src = video.dataset.src;
      return true;
    }
    return false;
  }

  initSimulatorVideo() {
    const video = document.getElementById('sim-video');
    const viewport = document.getElementById('sim-viewport');
    if (!video) return;

    video.addEventListener('error', () => {
      viewport?.classList.add('video-fallback');
    });

    video.addEventListener('loadeddata', () => {
      viewport?.classList.remove('video-fallback');
    });

    video.muted = true;
    const startPlayback = () => {
      this.ensureSimulatorVideoSrc(video);
      video.play().catch(() => {});
    };

    if ('IntersectionObserver' in window && viewport) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect();
          startPlayback();
        }
      }, { rootMargin: '250px 0px' });
      observer.observe(viewport);
    } else {
      startPlayback();
    }
  }

  setSimulatorMode(mode) {
    this.currentSimulatorMode = mode;
    const viewport = document.getElementById('sim-viewport');
    const video = document.getElementById('sim-video');
    const btnDay = document.getElementById('sim-btn-day');
    const btnNight = document.getElementById('sim-btn-night');
    const badge = document.getElementById('sim-state-badge');
    const title = document.getElementById('sim-state-title');
    const desc = document.getElementById('sim-state-desc');
    const playBtn = document.getElementById('sim-vid-play-btn');

    if (mode === 'day') {
      viewport?.classList.remove('mode-night');
      viewport?.classList.add('mode-day');
      btnDay?.classList.add('active');
      btnNight?.classList.remove('active');

      if (badge) badge.innerHTML = `<i data-lucide="sun" style="color: var(--bamboo-gold);"></i> <span>Midday Solar Charging Active</span>`;
      if (title) title.textContent = 'Daylight Polycrystalline Solar Harvest';
      if (desc) desc.textContent = 'During daytime hours, the top-mounted polycrystalline solar collector absorbs sunlight, recharging the replaceable Ni-MH solar cell in 6–8 hours of direct sun.';

      if (video) {
        this.ensureSimulatorVideoSrc(video);
        video.playbackRate = 1.0;
        if (video.readyState >= 1) {
          video.currentTime = 0.2;
        }
        video.pause();
        if (playBtn) playBtn.innerHTML = `<i data-lucide="play"></i>`;
      }
    } else {
      viewport?.classList.remove('mode-day');
      viewport?.classList.add('mode-night');
      btnNight?.classList.add('active');
      btnDay?.classList.remove('active');

      if (badge) badge.innerHTML = `<i data-lucide="moon" style="color: var(--bamboo-gold);"></i> <span>Enchanted Twilight Mode (Active)</span>`;
      if (title) title.textContent = 'Automated Twilight Light Sensor';
      if (desc) desc.textContent = 'As dusk settles, the built-in optical sensor automatically turns on the warm 2700K LED for 6–10 hours of relaxing patio & garden glow.';

      if (video) {
        this.ensureSimulatorVideoSrc(video);
        video.playbackRate = 1.0;
        if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 3) {
          video.currentTime = Math.min(video.duration * 0.45, video.duration - 1);
        }
        video.play().catch(() => {});
        if (playBtn) playBtn.innerHTML = `<i data-lucide="pause"></i>`;
      }
    }

    if (window.lucide) window.lucide.createIcons();
  }

  switchSimulatorVideo(src, title, btnElement) {
    const video = document.getElementById('sim-video');
    const viewport = document.getElementById('sim-viewport');
    const titleEl = document.getElementById('sim-vid-title');
    if (!video) return;

    viewport?.classList.remove('video-fallback');
    video.pause();
    video.src = src;
    video.load();
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });

    if (titleEl) titleEl.textContent = title;

    document.querySelectorAll('.sim-vid-tab').forEach(t => t.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');

    const playBtn = document.getElementById('sim-vid-play-btn');
    if (playBtn) playBtn.innerHTML = `<i data-lucide="pause"></i>`;
    if (window.lucide) window.lucide.createIcons();

    this.showToast(`Active footage: ${title}`, 'info');
  }

  toggleSimulatorVideoPlay() {
    const video = document.getElementById('sim-video');
    const playBtn = document.getElementById('sim-vid-play-btn');
    if (!video) return;

    if (video.paused) {
      this.ensureSimulatorVideoSrc(video);
      video.play().catch(() => {});
      if (playBtn) playBtn.innerHTML = `<i data-lucide="pause"></i>`;
      this.showToast('Playing twilight video', 'info');
    } else {
      video.pause();
      if (playBtn) playBtn.innerHTML = `<i data-lucide="play"></i>`;
      this.showToast('Paused twilight video', 'info');
    }
    if (window.lucide) window.lucide.createIcons();
  }

  toggleSimulatorVideoMute() {
    const video = document.getElementById('sim-video');
    const muteBtn = document.getElementById('sim-vid-mute-btn');
    if (!video) return;

    video.muted = !video.muted;
    if (muteBtn) {
      muteBtn.innerHTML = video.muted ? `<i data-lucide="volume-x"></i>` : `<i data-lucide="volume-2"></i>`;
    }
    if (window.lucide) window.lucide.createIcons();
    this.showToast(video.muted ? 'Audio muted' : 'Audio unmuted', 'info');
  }

  toggleSimulatorFullscreen() {
    const viewport = document.getElementById('sim-viewport');
    if (!viewport) return;

    if (!document.fullscreenElement) {
      if (viewport.requestFullscreen) {
        viewport.requestFullscreen().catch(() => {});
      } else if (viewport.webkitRequestFullscreen) {
        viewport.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  }

  /* ================= WISHLIST ENGINE ================= */
  loadWishlist() {
    try {
      const data = localStorage.getItem('bamboolume_wishlist_v1');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  toggleWishlist(productId) {
    const index = this.wishlist.indexOf(productId);
    const product = this.products.find(p => p.id === productId);

    if (index > -1) {
      this.wishlist.splice(index, 1);
      this.showToast(`Removed "${product?.name}" from Wishlist`, 'info');
    } else {
      this.wishlist.push(productId);
      this.showToast(`Saved "${product?.name}" to Wishlist ♡`, 'success');
    }

    try {
      localStorage.setItem('bamboolume_wishlist_v1', JSON.stringify(this.wishlist));
    } catch (e) {}

    this.updateWishlistCount();
    this.renderProducts();
    if (!document.getElementById('wishlist-drawer-overlay')?.classList.contains('hidden')) {
      this.renderWishlistDrawer();
    }
  }

  updateWishlistCount() {
    const el = document.getElementById('wishlist-count');
    const drawerCount = document.getElementById('wishlist-drawer-count');
    const mobileCount = document.getElementById('mobile-wishlist-count');
    const wishlistBtn = document.getElementById('wishlist-btn');
    if (el) {
      el.textContent = this.wishlist.length;
      el.classList.toggle('hidden', this.wishlist.length === 0);
    }
    if (wishlistBtn) {
      wishlistBtn.setAttribute('aria-label', this.wishlist.length > 0 ? `View Wishlist (${this.wishlist.length})` : 'View Wishlist');
    }
    if (drawerCount) {
      drawerCount.textContent = `(${this.wishlist.length})`;
    }
    if (mobileCount) {
      mobileCount.textContent = this.wishlist.length;
    }
  }

  openWishlistDrawer() {
    this.renderWishlistDrawer();
    document.getElementById('wishlist-drawer-overlay')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
  }

  closeWishlistDrawer() {
    document.getElementById('wishlist-drawer-overlay')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  renderWishlistDrawer() {
    const container = document.getElementById('wishlist-items-container');
    const footer = document.getElementById('wishlist-footer');
    if (!container) return;

    if (this.wishlist.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon"><i data-lucide="heart"></i></div>
          <h4>Your wishlist is empty</h4>
          <p>Save your favorite handcrafted solar lanterns to review or buy later.</p>
          <button class="btn-primary-gold" onclick="window.app.closeWishlistDrawer()" style="margin-top: 1rem;">
            Explore Lantern Collection
          </button>
        </div>
      `;
      if (footer) footer.style.display = 'none';
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    if (footer) footer.style.display = 'block';

    const items = this.wishlist
      .map(id => this.getProductById(id))
      .filter(Boolean);

    container.innerHTML = items.map(p => `
      <div class="wishlist-item-card">
        <img src="${p.image}" alt="${p.name}" class="wishlist-img-thumb">
        <div class="wishlist-details">
          <h4 class="wishlist-item-title">${p.name}</h4>
          <div style="font-size: 0.78rem; color: var(--bamboo-green); margin-bottom: 0.3rem;">
            IP65 Resin Bamboo • 6–10h Dusk Glow
          </div>
          <div class="wishlist-item-price">$${Number(p.price).toFixed(2)}</div>
        </div>
        <div class="wishlist-item-actions">
          <button class="btn-primary-gold" onclick="window.app.moveWishlistItemToCart('${p.id}')" style="padding: 0.45rem 0.75rem; font-size: 0.78rem;">
            <i data-lucide="shopping-bag" style="width: 14px; height: 14px;"></i> Move to Cart
          </button>
          <button class="btn-text-danger" onclick="window.app.toggleWishlist('${p.id}')" title="Remove from wishlist" style="text-align: center; font-size: 0.75rem;">
            Remove
          </button>
        </div>
      </div>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  moveWishlistItemToCart(productId) {
    const product = this.getProductById(productId);
    if (product && window.cart) {
      window.cart.addItem(product, 1);
      this.toggleWishlist(productId);
      this.closeWishlistDrawer();
      window.cart.openCartDrawer();
      this.showToast(`Moved "${product.name}" to cart!`, 'success');
    }
  }

  moveAllWishlistToCart() {
    if (this.wishlist.length === 0) return;
    const items = [...this.wishlist];
    items.forEach(id => {
      const p = this.getProductById(id);
      if (p && window.cart) {
        window.cart.addItem(p, 1);
      }
    });
    this.wishlist = [];
    try {
      localStorage.setItem('bamboolume_wishlist_v1', JSON.stringify([]));
    } catch (e) {}
    this.updateWishlistCount();
    this.closeWishlistDrawer();
    window.cart?.openCartDrawer();
    this.showToast('All saved lanterns moved to your basket!', 'success');
  }

  clearWishlist() {
    this.wishlist = [];
    try {
      localStorage.setItem('bamboolume_wishlist_v1', JSON.stringify([]));
    } catch (e) {}
    this.updateWishlistCount();
    this.renderWishlistDrawer();
    this.renderProducts();
    this.showToast('Wishlist cleared', 'info');
  }

  /* ================= CATALOG RENDERING & SORTING ================= */
  renderProducts() {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    let filtered = [...this.products];

    // Category filter
    if (this.activeCategory !== 'all') {
      filtered = filtered.filter(p => p.category === this.activeCategory);
    }

    // Global search query
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }

    // Sorting logic
    if (this.activeSort === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (this.activeSort === 'price-desc') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (this.activeSort === 'rating') {
      filtered.sort((a, b) => {
        const ra = Number(window.reviewsManager?.getRatingSummary(a.id)?.average || a.rating || 0);
        const rb = Number(window.reviewsManager?.getRatingSummary(b.id)?.average || b.rating || 0);
        return rb - ra;
      });
    } else if (this.activeSort === 'runtime') {
      filtered.sort((a, b) => {
        const getHours = str => parseInt(str?.match(/\d+/)?.[0] || '0');
        return getHours(b.specs[1]) - getHours(a.specs[1]);
      });
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
          <i data-lucide="sun-dim" style="width: 48px; height: 48px; margin-bottom: 1rem; color: var(--bamboo-gold);"></i>
          <h3>No lanterns found</h3>
          <p>Try clearing your search query or selecting another lantern category.</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    grid.innerHTML = filtered.map(product => {
      const isWish = this.wishlist.includes(product.id);
      const hasSizes = product.variants?.sizes && product.variants.sizes.length > 0;
      const activeSizeId = this.selectedCardSizes[product.id] || (hasSizes ? product.variants.sizes[0].id : null);
      const activeSize = hasSizes ? (product.variants.sizes.find(s => s.id === activeSizeId) || product.variants.sizes[0]) : null;

      const hasCombos = product.comboOffers && product.comboOffers.length > 0;
      const activeComboQty = this.selectedCardCombos[product.id] || 1;
      const comboDetails = this.getComboDetails(product, activeComboQty, activeSizeId);

      const displayPrice = comboDetails.discountedTotal;
      const displayOrigPrice = comboDetails.discountPct > 0
        ? comboDetails.regularTotal
        : (activeSize && activeSize.id === 'trio' && activeSize.originalPrice ? activeSize.originalPrice : null);
      const displayImg = this.selectedCardSizes[product.id] && activeSize ? activeSize.image : product.image;
      const payLaterVal = (displayPrice / 4).toFixed(2);
      const ratingInfo = window.reviewsManager ? window.reviewsManager.getRatingSummary(product.id) : { average: null, count: 0 };
      const stockInfo = this.getProductStockInfo(product, activeSizeId);

      return `
        <article class="product-card" data-id="${product.id}">
          <span class="product-card-badge ${product.badge === 'popular' ? 'popular' : ''}">${product.badgeText}</span>
          
          <button class="product-wish-btn" onclick="window.app.toggleWishlist('${product.id}')" title="Save to Wishlist">
            <i data-lucide="heart" ${isWish ? 'style="fill: #e11d48; color: #e11d48;"' : ''}></i>
          </button>

          <div class="product-img-wrap" onclick="window.app.openProductModal('${product.id}')" style="cursor: pointer;">
            <img src="${displayImg}" alt="${product.name}" class="product-img" id="product-card-img-${product.id}" loading="lazy">
          </div>

          <div class="product-details">
            <span class="product-cat-tag">${product.category.replace('-', ' ')}</span>
            <h3 class="product-title"><a href="${product.url || `#product-${product.id}`}" style="color: inherit; text-decoration: none;">${product.name}</a></h3>

            <div class="product-card-rating">
              ${ratingInfo.count > 0 && ratingInfo.average ? `
                <span class="stars-gold">${'★'.repeat(Math.round(ratingInfo.average))}${'☆'.repeat(5 - Math.round(ratingInfo.average))}</span>
                <strong style="color: var(--deep-forest); font-size: 0.82rem;">${ratingInfo.average}</strong>
                <span class="rating-count-sub">(${ratingInfo.count} ${ratingInfo.count === 1 ? 'review' : 'reviews'})</span>
              ` : `
                <span class="rating-count-sub" style="color: var(--bamboo-green); font-weight: 600;">IP65 Weatherproof • Warm 2700K Glow</span>
              `}
            </div>

            <div class="product-card-stock-row" id="product-card-stock-${product.id}">
              ${this.renderStockPillMarkup(stockInfo)}
            </div>

            <div class="product-card-dimensions-pill" id="product-card-dims-${product.id}">
              <i data-lucide="ruler" style="width: 12px; height: 12px; color: var(--bamboo-green);"></i>
              <span>${activeSize ? `${activeSize.dimension} • ${activeSize.weight}` : `${product.dimensionsText} • ${product.weightText}`}</span>
            </div>

            <!-- Size Selector Pills on Card -->
            ${hasSizes ? `
              <div class="product-card-sizes">
                <span class="size-pill-label"><i data-lucide="ruler" style="width: 11px; height: 11px; vertical-align: middle;"></i> ${product.id === 'lantern-1' ? 'Choose Silhouette / Size:' : (product.id === 'lantern-2' ? 'Choose Stalk Size:' : 'Select Size:')}</span>
                <div class="size-pills-row">
                  ${product.variants.sizes.map(s => `
                    <button type="button" class="card-size-pill ${s.id === activeSizeId ? 'active' : ''}" 
                      onclick="window.app.selectCardSize('${product.id}', '${s.id}', event)">
                      ${s.label} (${s.height})${s.id === 'trio' ? ' <span class="pill-badge-save">15% OFF</span>' : ''}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Hospitality & Bulk Tier Selector (Directly above Add to Cart) -->
            ${hasCombos ? `
              <div class="bulk-pack-box" id="product-card-combos-${product.id}">
                <div class="bulk-pack-header">
                  <span class="bulk-pack-title"><i data-lucide="sparkles" style="width: 12px; height: 12px; color: var(--bamboo-gold);"></i> Buy Single or Save with Hospitality &amp; Bulk Packs</span>
                  <div class="bulk-qty-inline">
                    <label for="card-qty-input-${product.id}">Qty:</label>
                    <input type="number" min="1" max="200" value="${activeComboQty}" id="card-qty-input-${product.id}" class="bulk-qty-input"
                      onclick="event.stopPropagation()"
                      onchange="window.app.selectCardCombo('${product.id}', Math.max(1, parseInt(this.value, 10) || 1), event)">
                  </div>
                </div>
                <div class="bulk-radio-cards">
                  ${product.comboOffers.map(c => {
                    const tier = this.getComboDetails(product, c.qty, activeSizeId);
                    const isChecked = c.qty === activeComboQty;
                    return `
                      <label class="bulk-radio-card ${isChecked ? 'active' : ''}" data-pack-qty="${c.qty}"
                        onclick="window.app.selectCardCombo('${product.id}', ${c.qty}, event)">
                        <input type="radio" name="card-pack-${product.id}" value="${c.qty}" ${isChecked ? 'checked' : ''}>
                        <div class="bulk-radio-main">
                          <div class="bulk-radio-top">
                            <strong>${c.title}</strong>
                            ${c.badge ? `<span class="bulk-tier-badge ${c.qty === 12 ? 'best' : ''}">${c.badge}</span>` : ''}
                          </div>
                          <div class="bulk-radio-sub">
                            <span>${c.subtitle} ($${tier.perUnit}/ea)</span>
                            <strong>$${Number(tier.discountedTotal).toFixed(2)}</strong>
                          </div>
                        </div>
                      </label>
                    `;
                  }).join('')}
                </div>
                <div id="card-savings-${product.id}">
                  ${comboDetails.savedAmount > 0 ? `
                    <span class="card-savings-tag">
                      ✓ Saved $${Number(comboDetails.savedAmount).toFixed(2)} (${comboDetails.discountPct}% Hospitality Savings)
                    </span>
                  ` : ''}
                </div>
                <a href="/pages/hospitality" class="bulk-custom-quote-link" onclick="event.stopPropagation()">
                  Ordering 20+ units for a hotel or restaurant? Request a custom quote →
                </a>
              </div>
            ` : ''}

            <p class="product-desc-snippet">${product.description}</p>

            <div class="product-price-row">
              <span class="product-price" id="product-card-price-${product.id}">$${Number(displayPrice).toFixed(2)}</span>
              <span class="product-price-old" id="product-card-oldprice-${product.id}" style="${displayOrigPrice ? 'display: inline;' : 'display: none;'}">$${displayOrigPrice ? Number(displayOrigPrice).toFixed(2) : ''}</span>
            </div>

            <div class="product-card-paylater" id="product-card-paylater-${product.id}">
              <i data-lucide="shield-check" style="width: 14px; height: 14px; color: #0070BA;"></i>
              <span>Pay in 4: <strong>$${payLaterVal}</strong> with PayPal</span>
            </div>

            <div class="product-actions">
              <button class="btn-add-cart" id="product-card-add-${product.id}" onclick="window.app.addCardItemToCart('${product.id}')" ${stockInfo.inStock ? '' : 'disabled style="opacity: 0.55; cursor: not-allowed;"'}>
                <i data-lucide="shopping-bag" style="width: 16px; height: 16px;"></i> ${stockInfo.inStock ? 'Add to Cart' : 'Sold Out'}
              </button>
              <button class="btn-quick-view" onclick="window.app.openProductModal('${product.id}')" title="Quick View Specs">
                <i data-lucide="eye" style="width: 16px; height: 16px;"></i>
              </button>
            </div>
            <div class="product-card-shipping-note">
              <i data-lucide="truck" style="width: 12px; height: 12px; color: var(--bamboo-green); flex-shrink: 0;"></i>
              <span>Free Insured Shipping: Dispatches 2–3 business days (Est. 7–12 business days) • 48h Damage Replacement</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  selectCardSize(productId, sizeId, event) {
    if (event) event.stopPropagation();
    this.selectedCardSizes[productId] = sizeId;
    const product = this.getProductById(productId);
    if (!product || !product.variants?.sizes) return;

    const size = product.variants.sizes.find(s => s.id === sizeId);
    if (!size) return;

    const activeComboQty = this.selectedCardCombos[productId] || 1;
    const comboDetails = this.getComboDetails(product, activeComboQty, sizeId);

    const imgEl = document.getElementById(`product-card-img-${productId}`);
    const priceEl = document.getElementById(`product-card-price-${productId}`);
    const oldPriceEl = document.getElementById(`product-card-oldprice-${productId}`);
    const payLaterEl = document.getElementById(`product-card-paylater-${productId}`);
    const savingsEl = document.getElementById(`card-savings-${productId}`);

    if (imgEl) imgEl.src = size.image;
    const stockRowEl = document.getElementById(`product-card-stock-${productId}`);
    const dimsEl = document.getElementById(`product-card-dims-${productId}`);
    const cardAddBtn = document.getElementById(`product-card-add-${productId}`);
    const stockInfo = this.getProductStockInfo(product, sizeId);
    if (stockRowEl) stockRowEl.innerHTML = this.renderStockPillMarkup(stockInfo);
    if (dimsEl) {
      dimsEl.innerHTML = `<i data-lucide="ruler" style="width: 12px; height: 12px; color: var(--bamboo-green);"></i><span>${size.dimension} • ${size.weight}</span>`;
    }
    if (cardAddBtn) {
      cardAddBtn.disabled = !stockInfo.inStock;
      cardAddBtn.style.opacity = stockInfo.inStock ? '' : '0.55';
      cardAddBtn.style.cursor = stockInfo.inStock ? '' : 'not-allowed';
      cardAddBtn.innerHTML = `<i data-lucide="shopping-bag" style="width: 16px; height: 16px;"></i> ${stockInfo.inStock ? 'Add to Cart' : 'Sold Out'}`;
    }
    if (priceEl) priceEl.textContent = `$${Number(comboDetails.discountedTotal).toFixed(2)}`;
    if (oldPriceEl) {
      if (comboDetails.discountPct > 0) {
        oldPriceEl.textContent = `$${Number(comboDetails.regularTotal).toFixed(2)}`;
        oldPriceEl.style.display = 'inline';
      } else if (size.id === 'trio' && size.originalPrice) {
        oldPriceEl.textContent = `$${Number(size.originalPrice).toFixed(2)}`;
        oldPriceEl.style.display = 'inline';
      } else {
        oldPriceEl.style.display = 'none';
      }
    }
    if (payLaterEl) {
      payLaterEl.innerHTML = `
        <i data-lucide="shield-check" style="width: 14px; height: 14px; color: #0070BA;"></i>
        <span>Pay in 4: <strong>$${(comboDetails.discountedTotal / 4).toFixed(2)}</strong> with PayPal</span>
      `;
    }
    if (savingsEl) {
      if (comboDetails.savedAmount > 0) {
        savingsEl.innerHTML = `
          <span class="card-savings-tag">
            ✓ Saved $${Number(comboDetails.savedAmount).toFixed(2)} (${comboDetails.discountPct}% Hospitality Savings)
          </span>
        `;
      } else {
        savingsEl.innerHTML = '';
      }
    }

    // Update radio card prices on the card
    const card = document.querySelector(`.product-card[data-id="${productId}"]`);
    if (card) {
      card.querySelectorAll('.card-size-pill').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim().startsWith(size.label));
      });
      if (product.comboOffers) {
        product.comboOffers.forEach(c => {
          const tier = this.getComboDetails(product, c.qty, sizeId);
          const rCard = card.querySelector(`.bulk-radio-card[data-pack-qty="${c.qty}"]`);
          if (rCard) {
            const subEl = rCard.querySelector('.bulk-radio-sub');
            if (subEl) subEl.innerHTML = `<span>${c.subtitle} ($${tier.perUnit}/ea)</span><strong>$${Number(tier.discountedTotal).toFixed(2)}</strong>`;
          }
        });
      }
    }

    if (window.lucide) window.lucide.createIcons();
  }

  selectCardCombo(productId, qty, event) {
    if (event) event.stopPropagation();
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
    this.selectedCardCombos[productId] = cleanQty;
    const product = this.getProductById(productId);
    if (!product) return;

    const activeSizeId = this.selectedCardSizes[productId] || (product.variants?.sizes ? product.variants.sizes[0].id : null);
    const comboDetails = this.getComboDetails(product, cleanQty, activeSizeId);

    const priceEl = document.getElementById(`product-card-price-${productId}`);
    const oldPriceEl = document.getElementById(`product-card-oldprice-${productId}`);
    const payLaterEl = document.getElementById(`product-card-paylater-${productId}`);
    const savingsEl = document.getElementById(`card-savings-${productId}`);
    const qtyInput = document.getElementById(`card-qty-input-${productId}`);
    if (qtyInput && Number(qtyInput.value) !== cleanQty) qtyInput.value = cleanQty;

    if (priceEl) priceEl.textContent = `$${Number(comboDetails.discountedTotal).toFixed(2)}`;
    if (oldPriceEl) {
      if (comboDetails.discountPct > 0) {
        oldPriceEl.textContent = `$${Number(comboDetails.regularTotal).toFixed(2)}`;
        oldPriceEl.style.display = 'inline';
      } else {
        const activeSize = product.variants?.sizes?.find(s => s.id === activeSizeId);
        const orig = activeSize && activeSize.id === 'trio' ? activeSize.originalPrice : null;
        if (orig) {
          oldPriceEl.textContent = `$${Number(orig * cleanQty).toFixed(2)}`;
          oldPriceEl.style.display = 'inline';
        } else {
          oldPriceEl.style.display = 'none';
        }
      }
    }
    if (payLaterEl) {
      payLaterEl.innerHTML = `
        <i data-lucide="shield-check" style="width: 14px; height: 14px; color: #0070BA;"></i>
        <span>Pay in 4: <strong>$${(comboDetails.discountedTotal / 4).toFixed(2)}</strong> with PayPal</span>
      `;
    }
    if (savingsEl) {
      if (comboDetails.savedAmount > 0) {
        savingsEl.innerHTML = `
          <span class="card-savings-tag">
            ✓ Saved $${Number(comboDetails.savedAmount).toFixed(2)} (${comboDetails.discountPct}% Hospitality Savings)
          </span>
        `;
      } else {
        savingsEl.innerHTML = '';
      }
    }

    // Toggle active radio card
    const card = document.querySelector(`.product-card[data-id="${productId}"]`);
    if (card) {
      card.querySelectorAll('.bulk-radio-card').forEach(rc => {
        const isMatch = Number(rc.getAttribute('data-pack-qty')) === cleanQty;
        rc.classList.toggle('active', isMatch);
        const radio = rc.querySelector('input[type="radio"]');
        if (radio) radio.checked = isMatch;
      });
    }

    if (window.lucide) window.lucide.createIcons();
  }

  addCardItemToCart(productId) {
    const product = this.getProductById(productId);
    if (!product || !window.cart) return;

    const activeSizeId = this.selectedCardSizes[productId] || (product.variants?.sizes ? product.variants.sizes[0].id : null);
    if (!this.ensureInStock(product, activeSizeId)) return;
    const size = product.variants?.sizes ? (product.variants.sizes.find(s => s.id === activeSizeId) || product.variants.sizes[0]) : null;
    const sizeLabel = size ? `${size.label} (${size.dimension})` : null;
    const sizeImage = size ? size.image : product.image;

    const comboQty = this.selectedCardCombos[productId] || 1;
    const comboDetails = this.getComboDetails(product, comboQty, activeSizeId);

    if (comboQty > 1) {
      window.cart.addItem(product, 1, null, sizeLabel, comboDetails.discountedTotal, sizeImage, comboDetails);
    } else {
      window.cart.addItem(product, 1, null, sizeLabel, size ? size.price : product.price, sizeImage);
    }
    window.cart.openCartDrawer();
  }

  getProductById(id) {
    return this.products.find(p => p.id === id);
  }

  getGalleryTag(imgSrc, matchSize, idx) {
    if (matchSize) return matchSize.label;
    if (imgSrc.includes('patio_primary')) return 'Tree Scale View';
    if (imgSrc.includes('dining_canopy')) return 'Table Scale View';
    if (imgSrc.includes('kadomatsu_pathway_primary')) return 'Pathway Scale';
    if (imgSrc.includes('kadomatsu_lawn_border')) return 'Garden Border';
    if (imgSrc.includes('kadomatsu_trio')) return 'Trio Cluster';
    if (imgSrc.includes('terrace_shadow_primary')) return 'Chair & Table Scale';
    if (imgSrc.includes('terrace_dining_patio')) return 'Patio Table Scale';
    if (imgSrc.includes('floor_tower_primary')) return 'Chair Scale View';
    if (imgSrc.includes('floor_tower_dining_patio')) return 'Dining Table Scale';
    if (imgSrc.includes('floor_tower_dimensions')) return 'Dimensions Chart';
    if (imgSrc.includes('floor_tower_night')) return 'Night Ambiance';
    if (imgSrc.includes('hanging_lantern')) return 'Garden Scene';
    return idx === 0 ? 'Featured' : 'Detail';
  }

  renderModalThumbnails(product, hasSizes, currentImage) {
    const gallery = product.gallery || [product.image];
    return gallery.map((imgSrc, idx) => {
      const matchSize = hasSizes ? product.variants.sizes.find(s => s.image === imgSrc) : null;
      const tag = this.getGalleryTag(imgSrc, matchSize, idx);
      const sizeId = matchSize ? matchSize.id : '';
      const activeClass = imgSrc === currentImage ? 'active' : '';
      return `
        <button type="button" class="modal-thumb-btn ${activeClass}" 
          onclick="window.app.onModalThumbClick('${imgSrc}', '${sizeId}')">
          <img src="${imgSrc}" alt="Thumbnail">
          <span class="modal-thumb-tag">${tag}</span>
        </button>
      `;
    }).join('');
  }

  /* ================= PRODUCT QUICK VIEW MODAL ================= */
  openProductModal(id) {
    const product = this.getProductById(id);
    if (!product) return;

    this.modalActiveProductId = id;
    const hasSizes = product.variants?.sizes && product.variants.sizes.length > 0;
    this.modalSelectedSizeId = this.selectedCardSizes[id] || (hasSizes ? product.variants.sizes[0].id : null);

    const hasCombos = product.comboOffers && product.comboOffers.length > 0;
    this.modalSelectedComboQty = this.selectedCardCombos[id] || 1;
    const comboDetails = this.getComboDetails(product, this.modalSelectedComboQty, this.modalSelectedSizeId);

    const activeSize = hasSizes ? (product.variants.sizes.find(s => s.id === this.modalSelectedSizeId) || product.variants.sizes[0]) : null;
    const currentPrice = comboDetails.discountedTotal;
    const currentOrigPrice = comboDetails.discountPct > 0
      ? comboDetails.regularTotal
      : (activeSize && activeSize.id === 'trio' && activeSize.originalPrice ? activeSize.originalPrice : null);
    const currentImage = this.selectedCardSizes[id] && activeSize ? activeSize.image : product.image;
    const payLaterVal = (currentPrice / 4).toFixed(2);
    const ratingInfo = window.reviewsManager ? window.reviewsManager.getRatingSummary(product.id) : { average: null, count: 0 };
    const modalStockInfo = this.getProductStockInfo(product, this.modalSelectedSizeId);

    const modalBody = document.getElementById('modal-content-container');
    const overlay = document.getElementById('product-modal-overlay');

    if (modalBody && overlay) {
      modalBody.innerHTML = `
        <div class="modal-layout-grid">
          <div>
            <div class="modal-product-img-box">
              <img src="${currentImage}" alt="${product.name}" class="modal-product-img" id="modal-main-img">
            </div>

            <!-- Gallery Thumbnails Strip -->
            <div class="modal-thumbnails-strip">
              ${this.renderModalThumbnails(product, hasSizes, currentImage)}
            </div>
          </div>

          <div class="modal-product-info">
            <span class="product-cat-tag">${product.category.toUpperCase()} • BOTANICAL SOLAR LIGHTING</span>
            <h2>${product.name}</h2>

            <div class="pdp-share-row" style="margin-top: 0.25rem; margin-bottom: 0.65rem;">
              <a href="${product.url || `/?product=${product.id}`}" class="pdp-share-btn" style="text-decoration: none;">
                <i data-lucide="external-link" style="width: 13px; height: 13px;"></i>
                <span>Open Full Product Page</span>
              </a>
              <button type="button" class="pdp-share-btn" onclick="window.app.copyProductLink('${product.id}')">
                <i data-lucide="link" style="width: 13px; height: 13px;"></i>
                <span>Copy Link</span>
              </button>
            </div>

            <div class="product-rating-row" style="margin-bottom: 0.8rem;">
              ${ratingInfo.count > 0 && ratingInfo.average ? `
                <span class="stars-gold">${'★'.repeat(Math.round(ratingInfo.average))}${'☆'.repeat(5 - Math.round(ratingInfo.average))}</span>
                <strong style="margin-left: 0.3rem;">${ratingInfo.average} Rating</strong>
                <span>(${ratingInfo.count} customer ${ratingInfo.count === 1 ? 'review' : 'reviews'})</span>
              ` : `
                <span style="color: var(--bamboo-green); font-weight: 600;">New Release • IP65 Weatherproof Resin Bamboo</span>
              `}
            </div>

            <div class="modal-price-strip">
              <span class="modal-main-price" id="modal-price-val">$${Number(currentPrice).toFixed(2)}</span>
              <span style="font-size: 1.1rem; text-decoration: line-through; color: var(--text-muted); ${currentOrigPrice ? 'display: inline;' : 'display: none;'}" id="modal-oldprice-val">$${currentOrigPrice ? Number(currentOrigPrice).toFixed(2) : ''}</span>
              <span id="modal-stock-wrap">${this.renderStockPillMarkup(modalStockInfo)}</span>
            </div>

            <!-- Size Selector Options -->
            ${hasSizes ? `
              <div class="modal-size-section">
                <label style="font-size: 0.8rem; font-weight: 700; color: var(--charcoal); display: block; margin-bottom: 0.5rem; letter-spacing: 0.5px;">
                  ${product.id === 'lantern-1' ? 'SELECT LANTERN SILHOUETTE & DIMENSIONS' : (product.id === 'lantern-2' ? 'SELECT BAMBOO STALK SIZE / OPTION' : 'SELECT SIZE OPTION')}
                </label>
                <div class="modal-size-grid">
                  ${product.variants.sizes.map(s => `
                    <div class="modal-size-card ${s.id === this.modalSelectedSizeId ? 'active' : ''}" 
                      id="modal-size-card-${s.id}"
                      onclick="window.app.selectModalSize('${s.id}')">
                      <div class="modal-size-top-row">
                        <strong class="modal-size-title">${s.label}</strong>
                        <span class="modal-size-dim">${s.dimension}</span>
                      </div>
                      <div class="modal-size-price">$${Number(s.price).toFixed(2)}${s.id === 'trio' ? ' <span class="pill-badge-save">15% OFF</span>' : ''}</div>
                    </div>
                  `).join('')}
                </div>
                <div id="modal-size-desc" style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.5rem; font-style: italic;">
                  ${activeSize ? activeSize.desc : ''}
                </div>
              </div>
            ` : ''}

            <!-- Finish Selector -->
            ${product.variants?.colors ? `
              <div style="margin-bottom: 1rem;">
                <label style="font-size: 0.8rem; font-weight: 700; color: var(--charcoal); display: block; margin-bottom: 0.4rem;">SELECT BAMBOO FINISH</label>
                <select id="modal-variant-select" class="custom-select" style="width: 100%;">
                  ${product.variants.colors.map(c => `<option value="${c}">${c}</option>`).join('')}
                </select>
              </div>
            ` : ''}

            <!-- Above-the-Fold 4-Icon Trust & Spec Bar -->
            <div class="trust-spec-strip" style="margin-bottom: 1rem;">
              <div class="trust-spec-item">
                <i data-lucide="cloud-rain"></i>
                <div>
                  <strong>IP65 Weatherproof Resin</strong>
                  <span>Won't rot, crack, or fade</span>
                </div>
              </div>
              <div class="trust-spec-item">
                <i data-lucide="zap-off"></i>
                <div>
                  <strong>Zero Hardwiring</strong>
                  <span>Solar Dusk-to-Dawn / Cordless</span>
                </div>
              </div>
              <div class="trust-spec-item">
                <i data-lucide="sun"></i>
                <div>
                  <strong>Warm 2700K Glow</strong>
                  <span>Architectural ambient diffusion</span>
                </div>
              </div>
              <div class="trust-spec-item">
                <i data-lucide="globe"></i>
                <div>
                  <strong>Tracked US, UK &amp; EU Delivery</strong>
                  <span>2–3 day dispatch • 7–12 day ETA</span>
                </div>
              </div>
            </div>

            <!-- Interactive Bulk Tier Selector (Directly above Add to Cart) -->
            ${hasCombos ? `
              <div class="bulk-pack-box modal-bulk-pack-box" id="modal-buy-box">
                <div class="bulk-pack-header">
                  <span class="bulk-pack-title"><i data-lucide="sparkles" style="width: 13px; height: 13px; color: var(--bamboo-gold);"></i> Buy Single or Save with Hospitality &amp; Bulk Packs</span>
                  <div class="bulk-qty-inline">
                    <label for="modal-qty-input">Qty:</label>
                    <input type="number" min="1" max="200" value="${this.modalSelectedComboQty}" id="modal-qty-input" class="bulk-qty-input"
                      onchange="window.app.selectModalCombo(Math.max(1, parseInt(this.value, 10) || 1))">
                  </div>
                </div>
                <div class="bulk-radio-cards">
                  ${product.comboOffers.map(c => {
                    const tier = this.getComboDetails(product, c.qty, this.modalSelectedSizeId);
                    const isChecked = c.qty === this.modalSelectedComboQty;
                    return `
                      <label class="bulk-radio-card ${isChecked ? 'active' : ''}" id="modal-combo-card-${c.qty}" data-pack-qty="${c.qty}"
                        onclick="window.app.selectModalCombo(${c.qty})">
                        <input type="radio" name="modal-pack-select" value="${c.qty}" ${isChecked ? 'checked' : ''}>
                        <div class="bulk-radio-main">
                          <div class="bulk-radio-top">
                            <strong>${c.title}</strong>
                            ${c.badge ? `<span class="bulk-tier-badge ${c.qty === 12 ? 'best' : ''}">${c.badge}</span>` : ''}
                          </div>
                          <div class="bulk-radio-sub">
                            <span>${c.subtitle} ($${tier.perUnit}/ea)</span>
                            <strong class="modal-combo-price">$${Number(tier.discountedTotal).toFixed(2)}</strong>
                          </div>
                        </div>
                      </label>
                    `;
                  }).join('')}
                </div>
                <a href="/pages/hospitality" class="bulk-custom-quote-link">
                  Ordering 20+ units for a hotel or restaurant? Request a custom quote →
                </a>
              </div>
            ` : ''}

            <!-- Actions: Add to Cart + Instant Checkout -->
            <div style="display: flex; flex-direction: column; gap: 0.6rem; margin-bottom: 1.15rem;" id="modal-main-atc-wrap">
              <button class="btn-primary-gold" onclick="window.app.addModalItemToCart('${product.id}')" style="justify-content: center; padding: 0.95rem;">
                <i data-lucide="shopping-bag"></i> Add to Cart
              </button>
              <button class="btn-paypal" onclick="window.app.buyNowWithPayPal('${product.id}')" style="justify-content: center; padding: 0.85rem;">
                <i data-lucide="zap" style="width: 16px; height: 16px;"></i>
                <span>Buy Now — Express Checkout</span>
              </button>
            </div>

            <p style="color: var(--text-secondary); font-size: 0.92rem; margin-bottom: 1rem; line-height: 1.6;">
              ${product.description}
            </p>

            <!-- PayPal Pay in 4 Callout -->
            <div class="paypal-pay-later-banner" style="margin-bottom: 1rem;" id="modal-paylater-banner">
              <i data-lucide="clock" style="color: #0070BA;"></i>
              <span>Pay in 4 interest-free payments of <strong id="modal-paylater-val">$${payLaterVal}</strong> with <span class="pp-brand">PayPal</span></span>
            </div>

            <!-- Collapsible Spec & Shipping Accordions -->
            <div class="product-accordions-wrap">
              <details class="product-accordion" open>
                <summary aria-expanded="true">
                  <span><i data-lucide="ruler" style="width: 15px; height: 15px;"></i> Dimensions &amp; Materials</span>
                  <i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i>
                </summary>
                <div class="accordion-body">
                  <div class="modal-dims-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-bottom: 0.75rem;">
                    <div style="background: var(--pure-white); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.6rem 0.75rem;">
                      <div style="font-size: 0.66rem; font-weight: 700; text-transform: uppercase; color: var(--bamboo-green);">Exact Dimensions</div>
                      <strong id="modal-dim-val" style="font-size: 0.84rem; color: var(--deep-forest);">${activeSize ? activeSize.dimension : product.dimensionsText}</strong>
                    </div>
                    <div style="background: var(--pure-white); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.6rem 0.75rem;">
                      <div style="font-size: 0.66rem; font-weight: 700; text-transform: uppercase; color: var(--bamboo-green);">Unit Weight</div>
                      <strong id="modal-weight-val" style="font-size: 0.84rem; color: var(--deep-forest);">${activeSize ? activeSize.weight : product.weightText}</strong>
                    </div>
                  </div>
                  ${product.scaleNote ? `<p style="font-size: 0.82rem; margin-bottom: 0.5rem;"><strong>Scale Reference:</strong> ${product.scaleNote}</p>` : ''}
                  <ul class="modal-specs-list">
                    ${product.specs.slice(0, 3).map(s => `<li>${s}</li>`).join('')}
                  </ul>
                </div>
              </details>

              <details class="product-accordion">
                <summary aria-expanded="false">
                  <span><i data-lucide="battery-charging" style="width: 15px; height: 15px;"></i> Weather &amp; Battery Specs</span>
                  <i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i>
                </summary>
                <div class="accordion-body">
                  <ul class="modal-specs-list">
                    ${product.specs.slice(3).map(s => `<li>${s}</li>`).join('')}
                  </ul>
                </div>
              </details>

              <details class="product-accordion">
                <summary aria-expanded="false">
                  <span><i data-lucide="truck" style="width: 15px; height: 15px;"></i> Shipping &amp; Bulk Orders</span>
                  <i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i>
                </summary>
                <div class="accordion-body">
                  <p style="font-size: 0.84rem; margin-bottom: 0.5rem;"><strong>Free Insured Shipping:</strong> Dispatches in 2–3 business days; estimated tracked US, UK &amp; EU delivery in 7–12 business days. <a href="/shipping-policy.html" style="color: var(--bamboo-green); text-decoration: underline; font-weight: 600;">Full Shipping Policy</a></p>
                  <p style="font-size: 0.84rem; margin-bottom: 0.5rem;"><strong>Home Patio &amp; Hospitality Tiers:</strong> Save <strong>12%</strong> on 4–5 units (Home Patio Combo), <strong>15%</strong> on 6–11 units, or <strong>25% + Free Priority Shipping</strong> on 12+ units automatically at checkout. <a href="/pages/hospitality" style="color: var(--bamboo-green); text-decoration: underline; font-weight: 600;">Request 20+ Custom Quote →</a></p>
                  <p style="font-size: 0.84rem; margin-bottom: 0;"><strong>48-Hour Transit Damage Guarantee:</strong> Arrived damaged? Send a photo within 48 hours of delivery to <a href="mailto:support@bamboolume.com" style="color: #065f46; text-decoration: underline; font-weight: 600;">support@bamboolume.com</a> and we ship a free replacement—no return needed.</p>
                </div>
              </details>
            </div>
          </div>
        </div>

        <!-- Verified Reviews & Ratings Block -->
        <div id="modal-reviews-container"></div>
      `;

      // Render Reviews Block
      window.reviewsManager?.renderReviewsSection(product.id, 'modal-reviews-container');

      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      modalBody.querySelectorAll('.product-accordion').forEach(detailsEl => {
        detailsEl.addEventListener('toggle', () => {
          const sum = detailsEl.querySelector('summary');
          if (sum) sum.setAttribute('aria-expanded', detailsEl.open ? 'true' : 'false');
        });
      });
      this.setupModalStickyBar(product, comboDetails);
      window.bamboolumeAnalytics?.trackViewItem?.(product, activeSize ? activeSize.label : '', currentPrice);
      if (window.lucide) window.lucide.createIcons();
    }
  }

  selectModalSize(sizeId) {
    const product = this.getProductById(this.modalActiveProductId);
    if (!product || !product.variants?.sizes) return;

    this.modalSelectedSizeId = sizeId;
    this.selectedCardSizes[product.id] = sizeId;
    const size = product.variants.sizes.find(s => s.id === sizeId);
    if (!size) return;

    // Update main photo with smooth transition
    const mainImg = document.getElementById('modal-main-img');
    if (mainImg) mainImg.src = size.image;

    // Recalculate combo if combos exist
    const activeComboQty = this.modalSelectedComboQty || 1;
    const comboDetails = this.getComboDetails(product, activeComboQty, sizeId);

    // Update prices
    const priceVal = document.getElementById('modal-price-val');
    const oldPriceVal = document.getElementById('modal-oldprice-val');
    const payLaterVal = document.getElementById('modal-paylater-val');
    const descVal = document.getElementById('modal-size-desc');
    const modalStockWrap = document.getElementById('modal-stock-wrap');
    if (modalStockWrap) {
      modalStockWrap.innerHTML = this.renderStockPillMarkup(this.getProductStockInfo(product, sizeId));
    }

    if (priceVal) priceVal.textContent = `$${Number(comboDetails.discountedTotal).toFixed(2)}`;
    if (oldPriceVal) {
      if (comboDetails.discountPct > 0) {
        oldPriceVal.textContent = `$${Number(comboDetails.regularTotal).toFixed(2)}`;
        oldPriceVal.style.display = 'inline';
      } else if (size.id === 'trio' && size.originalPrice) {
        oldPriceVal.textContent = `$${Number(size.originalPrice).toFixed(2)}`;
        oldPriceVal.style.display = 'inline';
      } else {
        oldPriceVal.style.display = 'none';
      }
    }
    if (payLaterVal) payLaterVal.textContent = `$${(comboDetails.discountedTotal / 4).toFixed(2)}`;
    if (descVal) descVal.textContent = size.desc;
    const modalDimVal = document.getElementById('modal-dim-val');
    const modalWeightVal = document.getElementById('modal-weight-val');
    if (modalDimVal) modalDimVal.textContent = size.dimension;
    if (modalWeightVal && size.weight) modalWeightVal.textContent = size.weight;

    // Update prices on modal bulk radio cards
    if (product.comboOffers) {
      product.comboOffers.forEach(c => {
        const tier = this.getComboDetails(product, c.qty, sizeId);
        const card = document.getElementById(`modal-combo-card-${c.qty}`);
        if (card) {
          const subEl = card.querySelector('.bulk-radio-sub');
          if (subEl) subEl.innerHTML = `<span>${c.subtitle} ($${tier.perUnit}/ea)</span><strong class="modal-combo-price">$${Number(tier.discountedTotal).toFixed(2)}</strong>`;
        }
      });
    }
    this.updateModalStickyBar(product, comboDetails);

    // Update active state on size cards
    document.querySelectorAll('.modal-size-card').forEach(c => {
      c.classList.toggle('active', c.id === `modal-size-card-${sizeId}`);
    });

    // Update active state on thumbnails
    document.querySelectorAll('.modal-thumb-btn').forEach(btn => {
      const img = btn.querySelector('img');
      btn.classList.toggle('active', img && img.src.includes(size.image.replace('./', '')));
    });

    // Sync card if visible
    this.selectCardSize(product.id, sizeId);
  }

  selectModalCombo(qty) {
    const product = this.getProductById(this.modalActiveProductId);
    if (!product || !product.comboOffers) return;

    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
    this.modalSelectedComboQty = cleanQty;
    this.selectedCardCombos[product.id] = cleanQty;

    const comboDetails = this.getComboDetails(product, cleanQty, this.modalSelectedSizeId);

    const priceVal = document.getElementById('modal-price-val');
    const oldPriceVal = document.getElementById('modal-oldprice-val');
    const payLaterVal = document.getElementById('modal-paylater-val');
    const modalQtyInput = document.getElementById('modal-qty-input');
    if (modalQtyInput && Number(modalQtyInput.value) !== cleanQty) modalQtyInput.value = cleanQty;

    if (priceVal) priceVal.textContent = `$${Number(comboDetails.discountedTotal).toFixed(2)}`;
    if (oldPriceVal) {
      if (comboDetails.discountPct > 0) {
        oldPriceVal.textContent = `$${Number(comboDetails.regularTotal).toFixed(2)}`;
        oldPriceVal.style.display = 'inline';
      } else {
        const activeSize = product.variants?.sizes?.find(s => s.id === this.modalSelectedSizeId);
        const orig = activeSize && activeSize.id === 'trio' ? activeSize.originalPrice : null;
        if (orig) {
          oldPriceVal.textContent = `$${Number(orig * cleanQty).toFixed(2)}`;
          oldPriceVal.style.display = 'inline';
        } else {
          oldPriceVal.style.display = 'none';
        }
      }
    }
    if (payLaterVal) payLaterVal.textContent = `$${(comboDetails.discountedTotal / 4).toFixed(2)}`;

    // Update active class on modal radio cards
    document.querySelectorAll('.modal-bulk-pack-box .bulk-radio-card').forEach(rc => {
      const isMatch = Number(rc.getAttribute('data-pack-qty')) === cleanQty;
      rc.classList.toggle('active', isMatch);
      const radio = rc.querySelector('input[type="radio"]');
      if (radio) radio.checked = isMatch;
    });

    this.updateModalStickyBar(product, comboDetails);

    // Also sync catalog card if visible
    this.selectCardCombo(product.id, cleanQty);
  }

  setupModalStickyBar(product, comboDetails) {
    const modalEl = document.querySelector('#product-modal-overlay .product-modal');
    const atcWrap = document.getElementById('modal-main-atc-wrap');
    const stickyBar = document.getElementById('mobile-sticky-atc-bar');
    if (!modalEl || !atcWrap || !stickyBar) return;

    this.updateModalStickyBar(product, comboDetails);

    if (this._modalScrollHandler) {
      modalEl.removeEventListener('scroll', this._modalScrollHandler);
    }
    this._modalScrollHandler = () => {
      if (document.getElementById('product-modal-overlay')?.classList.contains('hidden')) {
        stickyBar.classList.add('hidden');
        return;
      }
      const atcRect = atcWrap.getBoundingClientRect();
      const modalRect = modalEl.getBoundingClientRect();
      const scrolledPast = atcRect.bottom < modalRect.top + 60;
      stickyBar.classList.toggle('hidden', !scrolledPast);
    };
    modalEl.addEventListener('scroll', this._modalScrollHandler, { passive: true });
    stickyBar.classList.add('hidden');
  }

  updateModalStickyBar(product, comboDetails) {
    const packLabelEl = document.getElementById('sticky-pack-label');
    const priceEl = document.getElementById('sticky-pack-price');
    const btnEl = document.getElementById('sticky-atc-btn');
    if (!packLabelEl || !priceEl || !btnEl || !product) return;

    const pctSuffix = comboDetails.discountPct > 0 ? ` (${comboDetails.discountPct}% OFF)` : '';
    packLabelEl.textContent = `${comboDetails.label}${pctSuffix}`;
    priceEl.textContent = `$${Number(comboDetails.discountedTotal).toFixed(2)}`;
    btnEl.onclick = () => this.addModalItemToCart(product.id);
  }

  onModalThumbClick(imgSrc, sizeId) {
    const mainImg = document.getElementById('modal-main-img');
    if (mainImg) mainImg.src = imgSrc;

    if (sizeId) {
      this.selectModalSize(sizeId);
    } else {
      document.querySelectorAll('.modal-thumb-btn').forEach(btn => {
        const img = btn.querySelector('img');
        btn.classList.toggle('active', img && img.src.includes(imgSrc.replace('./', '')));
      });
    }
  }

  addModalItemToCart(id) {
    const product = this.getProductById(id);
    const select = document.getElementById('modal-variant-select');
    const selectedColor = select ? select.value : (product?.variants?.colors?.[0] || null);

    if (product && window.cart) {
      const activeSize = product.variants?.sizes ? (product.variants.sizes.find(s => s.id === this.modalSelectedSizeId) || product.variants.sizes[0]) : null;
      if (!this.ensureInStock(product, activeSize ? activeSize.id : this.modalSelectedSizeId)) return;
      const sizeLabel = activeSize ? `${activeSize.label} (${activeSize.dimension})` : null;
      const sizeImage = activeSize ? activeSize.image : product.image;

      const comboQty = this.modalSelectedComboQty || 1;
      const comboDetails = this.getComboDetails(product, comboQty, this.modalSelectedSizeId);

      if (comboQty > 1) {
        window.cart.addItem(product, 1, selectedColor, sizeLabel, comboDetails.discountedTotal, sizeImage, comboDetails);
      } else {
        window.cart.addItem(product, 1, selectedColor, sizeLabel, activeSize ? activeSize.price : product.price, sizeImage);
      }
      this.closeProductModal();
      window.cart.openCartDrawer();
    }
  }

  buyNowWithPayPal(id) {
    const product = this.getProductById(id);
    const select = document.getElementById('modal-variant-select');
    const selectedColor = select ? select.value : (product?.variants?.colors?.[0] || null);

    if (product) {
      const activeSize = product.variants?.sizes ? (product.variants.sizes.find(s => s.id === this.modalSelectedSizeId) || product.variants.sizes[0]) : null;
      const sizeId = activeSize ? activeSize.id : this.modalSelectedSizeId;
      if (!this.ensureInStock(product, sizeId)) return;
      const sizeLabel = activeSize ? `${activeSize.label} (${activeSize.dimension})` : null;
      const sizeImage = activeSize ? activeSize.image : product.image;

      const comboQty = this.modalSelectedComboQty || 1;
      const comboDetails = this.getComboDetails(product, comboQty, this.modalSelectedSizeId);

      // Add to local cart for tracking
      if (window.cart) {
        if (comboQty > 1) {
          window.cart.addItem(product, 1, selectedColor, sizeLabel, comboDetails.discountedTotal, sizeImage, comboDetails);
        } else {
          window.cart.addItem(product, 1, selectedColor, sizeLabel, activeSize ? activeSize.price : product.price, sizeImage);
        }
      }

      this.closeProductModal();

      if (window.shopifyIntegration) {
        this.showToast('Opening secure BAMBOOLUME Checkout...', 'info');
        window.shopifyIntegration.buyNow(id, sizeId, comboQty);
      } else if (window.checkoutManager) {
        window.checkoutManager.openCheckout(2);
        this.showToast('Opening BAMBOOLUME Checkout...', 'info');
      }
    }
  }

  closeProductModal() {
    document.getElementById('product-modal-overlay')?.classList.add('hidden');
    document.getElementById('mobile-sticky-atc-bar')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /* ================= LIVE SEARCH AUTOCOMPLETE ================= */
  handleSearchInput(value) {
    this.searchQuery = value.trim();
    const dropdown = document.getElementById('search-autocomplete-dropdown');
    if (!dropdown) return;

    if (!this.searchQuery) {
      dropdown.classList.add('hidden');
      this.renderProducts();
      return;
    }

    const q = this.searchQuery.toLowerCase();
    const matches = this.products.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      dropdown.innerHTML = `
        <div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.85rem;">
          No matching solar lanterns found for "${this.searchQuery}".
        </div>
      `;
      dropdown.classList.remove('hidden');
      this.renderProducts();
      return;
    }

    dropdown.innerHTML = matches.slice(0, 5).map(p => `
      <div class="search-result-item" onclick="window.app.selectSearchResult('${p.id}')">
        <img src="${p.image}" alt="${p.name}" class="search-result-thumb">
        <div class="search-result-info">
          <div class="search-result-name">${p.name}</div>
          <div class="search-result-price">$${Number(p.price).toFixed(2)} • Warm 2700K Solar</div>
        </div>
        <button type="button" class="btn-primary-gold" onclick="event.stopPropagation(); window.app.addCardItemToCart('${p.id}');" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;">
          + Add
        </button>
      </div>
    `).join('');

    dropdown.classList.remove('hidden');
    this.renderProducts();
    if (window.lucide) window.lucide.createIcons();
  }

  selectSearchResult(id) {
    const dropdown = document.getElementById('search-autocomplete-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
    this.openProductModal(id);
  }

  /* ================= FAQ & POLICY INFO MODALS ================= */
  openFaqModal() {
    document.getElementById('faq-modal-overlay')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
  }

  closeFaqModal() {
    document.getElementById('faq-modal-overlay')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  openInfoModal(topicKey) {
    const infoPages = {
      packaging: {
        title: 'Protective Multi-Layer Packaging',
        body: '<p>Every BAMBOOLUME lantern ships in cushioned corrugated cartons engineered to protect woven lanterns during transit. Multi-lantern bundles are consolidated whenever possible to reduce packaging waste.<br><br><strong>Arrived damaged?</strong> Send a photo within 48 hours of delivery to <a href="mailto:support@bamboolume.com" style="color: var(--bamboo-green); font-weight: 600;">support@bamboolume.com</a> and we will ship a free replacement—no need to return the broken item.</p>'
      },
      warranty: {
        title: '1-Year Solar Performance Warranty',
        body: '<p>Your lantern solar lid, twilight sensor, and LED module are covered for 1 full year from delivery against manufacturing or charging defects. Email <a href="mailto:support@bamboolume.com" style="color: var(--bamboo-green); font-weight: 600;">support@bamboolume.com</a> with your order number for assistance. See our <a href="/refund-policy.html" style="color: var(--bamboo-green); font-weight: 600; text-decoration: underline;">Full Refund &amp; Replacement Policy →</a></p>'
      },
      shipping: {
        title: 'Shipping & 30-Day Returns Policy',
        body: '<p><strong>Free Insured Shipping:</strong> Orders dispatch within 2–3 business days; estimated delivery is 7–12 business days with live tracking emailed on dispatch.<br><br><strong>48-Hour Damage Guarantee:</strong> Arrived damaged? Send a photo within 48 hours of delivery to <a href="mailto:support@bamboolume.com" style="color: var(--bamboo-green); font-weight: 600;">support@bamboolume.com</a> and we will ship a free replacement—no need to return the broken item.<br><br><a href="/shipping-policy.html" style="color: var(--bamboo-green); font-weight: 600; text-decoration: underline;">Read Full Shipping Policy →</a> &nbsp;|&nbsp; <a href="/refund-policy.html" style="color: var(--bamboo-green); font-weight: 600; text-decoration: underline;">Read Full Return Policy →</a></p>'
      },
      maintenance: {
        title: 'Weatherproofing & Lantern Care',
        body: '<p>Wipe the top polycrystalline solar lid every 4–6 weeks with a damp cloth to keep charging efficiency optimal. Brush woven weaves lightly with a dry cloth; during extreme storms or freezing blizzards, bring lightweight woven lanterns under shelter to extend lifespan.</p>'
      },
      battery: {
        title: 'Battery Care & Replacement Guide',
        body: '<p>Ensure the power switch under the top lid is ON, then place lanterns in direct sunlight for 6–8 hours during initial setup for 6–10 hours of evening glow. When needed over time, replace with a standard rechargeable <strong>1.2V 600mAh Ni-MH AA</strong> battery accessible under the solar cap.</p>'
      },
      terms: {
        title: 'Terms of Service',
        body: '<p>All orders, pricing, taxes, shipping calculations, and payments are securely processed via BAMBOOLUME Checkout (<code>checkout.bamboolume.com</code>). Support: <a href="mailto:support@bamboolume.com" style="color: var(--bamboo-green); font-weight: 600;">support@bamboolume.com</a>.<br><br><a href="/terms-of-service.html" style="color: var(--bamboo-green); font-weight: 600; text-decoration: underline;">Read Full Terms of Service →</a></p>'
      },
      sustainability: {
        title: 'Outdoor Craft & Solar Lighting',
        body: '<p>BAMBOOLUME crafts low-impact zero-grid garden lighting combining warm-toned LED fixtures with replaceable rechargeable batteries so units stay out of landfills for years.</p>'
      }
    };

    const entry = infoPages[topicKey];
    if (!entry) return;

    const titleEl = document.getElementById('policy-modal-title');
    const bodyEl = document.getElementById('policy-modal-body');
    if (titleEl) titleEl.textContent = entry.title;
    if (bodyEl) bodyEl.innerHTML = entry.body;

    document.getElementById('policy-modal-overlay')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
  }

  closeInfoModal() {
    document.getElementById('policy-modal-overlay')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /* ================= EVENTS BINDING ================= */
  bindEvents() {
    // Category tabs
    document.querySelectorAll('.cat-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.cat-tab-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.activeCategory = e.currentTarget.getAttribute('data-category');
        this.renderProducts();
      });
    });

    // Sorting dropdown
    document.getElementById('catalog-sort-select')?.addEventListener('change', (e) => {
      this.activeSort = e.target.value;
      this.renderProducts();
    });

    // Global Search with Autocomplete
    const searchInput = document.getElementById('global-search-input');
    searchInput?.addEventListener('input', (e) => this.handleSearchInput(e.target.value));

    // Close search dropdown on click outside or Esc
    document.addEventListener('click', (e) => {
      const wrapper = document.querySelector('.search-wrapper');
      if (wrapper && !wrapper.contains(e.target)) {
        document.getElementById('search-autocomplete-dropdown')?.classList.add('hidden');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('search-autocomplete-dropdown')?.classList.add('hidden');
        this.closeFaqModal();
        this.closeInfoModal();
        this.closeProductModal();
        window.cart?.closeCartDrawer?.();
        this.closeWishlistDrawer();
        window.ordersManager?.closeOrdersDrawer?.();
        window.checkoutManager?.closeCheckout?.();
        window.reviewsManager?.closeReviewModal?.();
      }
    });

    // Wishlist Drawer Triggers
    document.getElementById('wishlist-btn')?.addEventListener('click', () => this.openWishlistDrawer());
    document.getElementById('close-wishlist-btn')?.addEventListener('click', () => this.closeWishlistDrawer());
    document.getElementById('wishlist-drawer-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'wishlist-drawer-overlay') this.closeWishlistDrawer();
    });
    document.getElementById('wishlist-move-all-btn')?.addEventListener('click', () => this.moveAllWishlistToCart());
    document.getElementById('wishlist-clear-btn')?.addEventListener('click', () => this.clearWishlist());

    // FAQ Scroll / Accordion Triggers
    document.getElementById('faq-btn')?.addEventListener('click', () => {
      document.getElementById('solar-faq-section')?.scrollIntoView({ behavior: 'smooth' }) || this.openFaqModal();
    });
    document.getElementById('footer-faq-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('solar-faq-section')?.scrollIntoView({ behavior: 'smooth' }) || this.openFaqModal();
    });
    document.getElementById('close-faq-btn')?.addEventListener('click', () => this.closeFaqModal());
    document.getElementById('faq-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'faq-modal-overlay') this.closeFaqModal();
    });

    // Footer Policy & Guide Modal Triggers
    document.querySelectorAll('[data-info-topic]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.openInfoModal(link.getAttribute('data-info-topic'));
      });
    });
    document.getElementById('close-policy-btn')?.addEventListener('click', () => this.closeInfoModal());
    document.getElementById('policy-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'policy-modal-overlay') this.closeInfoModal();
    });

    // Close Product Modal Button
    document.getElementById('close-modal-btn')?.addEventListener('click', () => this.closeProductModal());
    document.getElementById('product-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'product-modal-overlay') this.closeProductModal();
    });

    // Mobile Navigation Drawer Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
    const toggleMobileMenu = (forceClose = false) => {
      if (!mobileNavDrawer) return;
      const shouldOpen = forceClose ? false : mobileNavDrawer.classList.contains('hidden');
      if (shouldOpen) {
        mobileNavDrawer.classList.remove('hidden');
        mobileMenuBtn?.classList.add('active');
        if (mobileMenuBtn) {
          mobileMenuBtn.innerHTML = `<i data-lucide="x"></i>`;
          if (window.lucide) window.lucide.createIcons();
        }
      } else {
        mobileNavDrawer.classList.add('hidden');
        mobileMenuBtn?.classList.remove('active');
        if (mobileMenuBtn) {
          mobileMenuBtn.innerHTML = `<i data-lucide="menu"></i>`;
          if (window.lucide) window.lucide.createIcons();
        }
      }
    };

    mobileMenuBtn?.addEventListener('click', () => toggleMobileMenu());

    // Auto-close mobile drawer when any link is tapped
    document.querySelectorAll('[data-mobile-link]').forEach(link => {
      link.addEventListener('click', () => toggleMobileMenu(true));
    });

    // Mobile Search Input
    const mobileSearchInput = document.getElementById('mobile-search-input');
    mobileSearchInput?.addEventListener('input', (e) => {
      const val = e.target.value;
      this.handleSearchInput(val);
      if (val.trim().length > 0) {
        document.getElementById('collection-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    // Mobile Drawer Quick Action Triggers
    document.getElementById('mobile-wishlist-trigger')?.addEventListener('click', () => {
      toggleMobileMenu(true);
      this.openWishlistDrawer();
    });

    document.getElementById('mobile-orders-trigger')?.addEventListener('click', () => {
      toggleMobileMenu(true);
      window.ordersManager?.openOrdersDrawer();
    });

    document.getElementById('mobile-faq-trigger')?.addEventListener('click', () => {
      toggleMobileMenu(true);
      document.getElementById('solar-faq-section')?.scrollIntoView({ behavior: 'smooth' }) || this.openFaqModal();
    });

    // Patio Guide & Starter Signup Form
    const guideForm = document.getElementById('patio-guide-form');
    guideForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('patio-guide-email');
      const statusEl = document.getElementById('patio-guide-status');
      const email = emailInput?.value.trim();
      if (!email) return;
      try {
        localStorage.setItem('bamboolume_patio_guide_email', email);
      } catch (_) {}
      if (statusEl) {
        statusEl.classList.remove('hidden');
        const mailBody = encodeURIComponent(`Hi BambooLume team,\n\nPlease send your Twilight Patio Sizing Guide & starter recommendations to ${email}.`);
        statusEl.innerHTML = `Unlocked <strong>FIRST10</strong> (10% off 1–3 lamps, $0 minimum)! <button type="button" class="promo-quick-chip" onclick="window.cart?.applyPromoCode('FIRST10'); window.cart?.openCartDrawer();">Apply FIRST10 to Bag →</button> • <a href="mailto:support@bamboolume.com?subject=Twilight%20Patio%20Sizing%20Guide&body=${mailBody}">Email support@bamboolume.com</a>`;
      }
      this.showToast('Unlocked FIRST10 (10% off starter order)!', 'success');
      if (emailInput) emailInput.value = '';
    });
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <i data-lucide="${type === 'success' ? 'check-circle' : 'info'}" style="color: var(--bamboo-gold);"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
}

// Global App Instance
window.app = new App();
window.showToast = (msg, type) => window.app?.showToast(msg, type);
