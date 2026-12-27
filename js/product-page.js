/**
 * BAMBOOLUME Standalone Product Detail Page (PDP) Controller
 * Powers /products/*.html with full variant, bulk pack, Shopify checkout, and review support.
 */
class ProductPageController {
  constructor() {
    this.productId = document.body.getAttribute('data-product-id');
    this.products = window.PRODUCTS_DATA || [];
    this.product = this.products.find(p => p.id === this.productId) || this.products[0];
    this.selectedSizeId = this.product?.variants?.sizes?.[0]?.id || null;
    this.selectedComboQty = 1;
    this.init();
  }

  init() {
    this.initTheme();
    if (!this.product) return;
    this.renderProduct();
    this.renderRelatedProducts();
    this.syncLiveStock();
    this.bindEvents();
    if (window.lucide) window.lucide.createIcons();
  }

  initTheme() {
    const saved = localStorage.getItem('bamboolume_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('bamboolume_theme', next);
      window.showToast?.(`Switched to ${next} theme mode`, 'info');
    });
  }

  async syncLiveStock() {
    if (!window.shopifyIntegration?.fetchLiveInventory) return;
    await window.shopifyIntegration.fetchLiveInventory();
    this.updateStockBadge();
  }

  getStockInfo(sizeId = this.selectedSizeId) {
    if (window.shopifyIntegration?.getStockForProduct) {
      return window.shopifyIntegration.getStockForProduct(this.product, sizeId);
    }
    const count = this.product?.stockCount ?? 0;
    return { inStock: this.product?.inStock !== false && count > 0, stockCount: count, isLiveCount: false };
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

  updateStockBadge() {
    const wrap = document.getElementById('pdp-stock-wrap');
    if (wrap) wrap.innerHTML = this.renderStockPillMarkup(this.getStockInfo());
  }

  getComboDetails(qty = 1, sizeId = this.selectedSizeId) {
    const p = this.product;
    let basePrice = p.price;
    if (sizeId && p.variants?.sizes) {
      const s = p.variants.sizes.find(x => x.id === sizeId);
      if (s) basePrice = s.price;
    }
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
    const matchedPack = p.comboOffers?.find(c => c.qty === cleanQty);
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
      label = matchedPack.title || label;
    } else if (cleanQty > 1) {
      label = `${cleanQty} Lamps`;
    }

    const pricing = window.BAMBOOLUME_PRICING.calcUnitDiscountTotal(basePrice, cleanQty, discountPct);
    const regularTotal = pricing.regularTotal;
    const discountedTotal = pricing.netTotal;
    const savedAmount = pricing.discountAmount;
    const perUnit = (discountedTotal / cleanQty).toFixed(2);
    return { qty: cleanQty, discountPct, label, basePrice, regularTotal, discountedTotal, savedAmount, perUnit };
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

  renderProduct() {
    const p = this.product;
    const container = document.getElementById('pdp-container');
    if (!container) return;

    const hasSizes = p.variants?.sizes && p.variants.sizes.length > 0;
    const activeSize = hasSizes ? (p.variants.sizes.find(s => s.id === this.selectedSizeId) || p.variants.sizes[0]) : null;
    const combo = this.getComboDetails(this.selectedComboQty, this.selectedSizeId);
    const currentPrice = combo.discountedTotal;
    const currentOrig = combo.discountPct > 0
      ? combo.regularTotal
      : (activeSize && activeSize.id === 'trio' && activeSize.originalPrice ? activeSize.originalPrice : null);
    const currentImg = activeSize ? activeSize.image : p.image;
    const ratingInfo = window.reviewsManager ? window.reviewsManager.getRatingSummary(p.id) : { average: null, count: 0 };
    const stockInfo = this.getStockInfo();
    const gallery = p.gallery || [p.image];

    container.innerHTML = `
      <div class="modal-layout-grid">
        <div>
          <div class="modal-product-img-box">
            <img src="${currentImg}" alt="${p.name}" class="modal-product-img" id="pdp-main-img">
          </div>
          <div class="modal-thumbnails-strip">
            ${gallery.map((imgSrc, idx) => {
              const matchSize = hasSizes ? p.variants.sizes.find(s => s.image === imgSrc) : null;
              const tag = this.getGalleryTag(imgSrc, matchSize, idx);
              const sId = matchSize ? matchSize.id : '';
              return `
                <button type="button" class="modal-thumb-btn ${imgSrc === currentImg ? 'active' : ''}" onclick="window.pdp.onThumbClick('${imgSrc}', '${sId}')">
                  <img src="${imgSrc}" alt="${p.name} - ${tag}">
                  <span class="modal-thumb-tag">${tag}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="modal-product-info">
          <span class="product-cat-tag">${p.category.toUpperCase()} • BOTANICAL SOLAR LIGHTING</span>
          <h1 style="font-size: 2rem; margin: 0.25rem 0 0.5rem 0; color: var(--deep-forest);">${p.name}</h1>

          <div class="product-rating-row" style="margin-bottom: 0.65rem;">
            ${ratingInfo.count > 0 && ratingInfo.average ? `
              <span class="stars-gold">${'★'.repeat(Math.round(ratingInfo.average))}${'☆'.repeat(5 - Math.round(ratingInfo.average))}</span>
              <strong style="margin-left: 0.3rem;">${ratingInfo.average} Rating</strong>
              <span>(${ratingInfo.count} customer ${ratingInfo.count === 1 ? 'review' : 'reviews'})</span>
            ` : `
              <span style="color: var(--bamboo-green); font-weight: 600;">New Release • IP65 Weatherproof Resin Bamboo</span>
            `}
          </div>

          <div class="pdp-share-row" style="margin-bottom: 0.9rem;">
            <button type="button" class="pdp-share-btn" id="pdp-copy-link-btn">
              <i data-lucide="link" style="width: 13px; height: 13px;"></i>
              <span>Copy Product Link</span>
            </button>
            <a href="/index.html#simulator-section" class="pdp-share-btn" style="text-decoration: none;">
              <i data-lucide="moon" style="width: 13px; height: 13px;"></i>
              <span>Watch Twilight Demo</span>
            </a>
          </div>

          <div class="modal-price-strip">
            <span class="modal-main-price" id="pdp-price-val">$${Number(currentPrice).toFixed(2)}</span>
            <span style="font-size: 1.1rem; text-decoration: line-through; color: var(--text-muted); ${currentOrig ? 'display: inline;' : 'display: none;'}" id="pdp-oldprice-val">$${currentOrig ? Number(currentOrig).toFixed(2) : ''}</span>
            <span id="pdp-stock-wrap">${this.renderStockPillMarkup(stockInfo)}</span>
          </div>

          ${hasSizes ? `
            <div class="modal-size-section">
              <label style="font-size: 0.8rem; font-weight: 700; color: var(--charcoal); display: block; margin-bottom: 0.5rem; letter-spacing: 0.5px;">
                ${p.id === 'lantern-1' ? 'SELECT LANTERN SILHOUETTE & DIMENSIONS' : (p.id === 'lantern-2' ? 'SELECT BAMBOO STALK SIZE / OPTION' : 'SELECT SIZE OPTION')}
              </label>
              <div class="modal-size-grid">
                ${p.variants.sizes.map(s => `
                  <div class="modal-size-card ${s.id === this.selectedSizeId ? 'active' : ''}" id="pdp-size-card-${s.id}" onclick="window.pdp.selectSize('${s.id}')">
                    <div class="modal-size-top-row">
                      <strong class="modal-size-title">${s.label}</strong>
                      <span class="modal-size-dim">${s.dimension}</span>
                    </div>
                    <div class="modal-size-price">$${Number(s.price).toFixed(2)}${s.id === 'trio' ? ' <span class="pill-badge-save">15% OFF</span>' : ''}</div>
                  </div>
                `).join('')}
              </div>
              <div id="pdp-size-desc" style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.5rem; font-style: italic;">
                ${activeSize ? activeSize.desc : ''}
              </div>
            </div>
          ` : ''}

          ${p.variants?.colors ? `
            <div style="margin-bottom: 1rem;">
              <label for="pdp-variant-select" style="font-size: 0.8rem; font-weight: 700; color: var(--charcoal); display: block; margin-bottom: 0.4rem;">SELECT BAMBOO FINISH</label>
              <select id="pdp-variant-select" class="custom-select" style="width: 100%;">
                ${p.variants.colors.map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
          ` : ''}

          <div class="trust-spec-strip" style="margin-bottom: 1rem;">
            <div class="trust-spec-item"><i data-lucide="cloud-rain"></i><div><strong>IP65 Weatherproof</strong><span>Won't rot or crack</span></div></div>
            <div class="trust-spec-item"><i data-lucide="zap-off"></i><div><strong>Zero Hardwiring</strong><span>Auto dusk-to-dawn</span></div></div>
            <div class="trust-spec-item"><i data-lucide="sun"></i><div><strong>Warm 2700K Glow</strong><span>6–10h evening light</span></div></div>
            <div class="trust-spec-item"><i data-lucide="shield-check"></i><div><strong>48h Damage Cover</strong><span>Free replacement</span></div></div>
          </div>

          ${p.comboOffers ? `
            <div class="bulk-pack-box modal-bulk-pack-box" id="pdp-buy-box">
              <div class="bulk-pack-header">
                <span class="bulk-pack-title"><i data-lucide="sparkles" style="width: 13px; height: 13px; color: var(--bamboo-gold);"></i> Buy Single or Save with Patio &amp; Hospitality Packs</span>
                <div class="bulk-qty-inline">
                  <label for="pdp-qty-input">Qty:</label>
                  <input type="number" min="1" max="200" value="${this.selectedComboQty}" id="pdp-qty-input" class="bulk-qty-input" onchange="window.pdp.selectCombo(Math.max(1, parseInt(this.value, 10) || 1))">
                </div>
              </div>
              <div class="bulk-radio-cards">
                ${p.comboOffers.map(c => {
                  const tier = this.getComboDetails(c.qty, this.selectedSizeId);
                  const isChecked = c.qty === this.selectedComboQty;
                  return `
                    <label class="bulk-radio-card ${isChecked ? 'active' : ''}" id="pdp-combo-card-${c.qty}" data-pack-qty="${c.qty}" onclick="window.pdp.selectCombo(${c.qty})">
                      <input type="radio" name="pdp-pack-select" value="${c.qty}" ${isChecked ? 'checked' : ''}>
                      <div class="bulk-radio-main">
                        <div class="bulk-radio-top">
                          <strong>${c.title}</strong>
                          ${c.badge ? `<span class="bulk-tier-badge ${c.qty === 12 ? 'best' : ''}">${c.badge}</span>` : ''}
                        </div>
                        <div class="bulk-radio-sub">
                          <span>${c.subtitle} ($${tier.perUnit}/ea)</span>
                          <strong class="pdp-combo-price">$${Number(tier.discountedTotal).toFixed(2)}</strong>
                        </div>
                      </div>
                    </label>
                  `;
                }).join('')}
              </div>
              <a href="/pages/hospitality" class="bulk-custom-quote-link">Ordering 20+ units for a hotel or restaurant? Request a custom quote →</a>
            </div>
          ` : ''}

          <div style="display: flex; flex-direction: column; gap: 0.6rem; margin-bottom: 1.15rem;" id="pdp-atc-wrap">
            <button type="button" class="btn-primary-gold" onclick="window.pdp.addToCart()" style="justify-content: center; padding: 0.95rem;">
              <i data-lucide="shopping-bag"></i> Add to Cart
            </button>
            <button type="button" class="btn-paypal" onclick="window.pdp.buyNow()" style="justify-content: center; padding: 0.85rem;">
              <i data-lucide="zap" style="width: 16px; height: 16px;"></i>
              <span>Buy Now — Express Checkout</span>
            </button>
          </div>

          <p style="color: var(--text-secondary); font-size: 0.94rem; margin-bottom: 1rem; line-height: 1.65;">${p.description}</p>

          <div class="paypal-pay-later-banner" style="margin-bottom: 1rem;">
            <i data-lucide="clock" style="color: #0070BA;"></i>
            <span>Pay in 4 interest-free payments of <strong id="pdp-paylater-val">$${(currentPrice / 4).toFixed(2)}</strong> with <span class="pp-brand">PayPal</span></span>
          </div>

          <div class="product-accordions-wrap">
            <details class="product-accordion" open>
              <summary><span><i data-lucide="ruler" style="width: 15px; height: 15px;"></i> Dimensions &amp; Materials</span><i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i></summary>
              <div class="accordion-body">
                <div class="modal-dims-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-bottom: 0.75rem;">
                  <div style="background: var(--pure-white); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.6rem 0.75rem;">
                    <div style="font-size: 0.66rem; font-weight: 700; text-transform: uppercase; color: var(--bamboo-green);">Exact Dimensions</div>
                    <strong id="pdp-dim-val" style="font-size: 0.84rem; color: var(--deep-forest);">${activeSize ? activeSize.dimension : p.dimensionsText}</strong>
                  </div>
                  <div style="background: var(--pure-white); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.6rem 0.75rem;">
                    <div style="font-size: 0.66rem; font-weight: 700; text-transform: uppercase; color: var(--bamboo-green);">Unit Weight</div>
                    <strong id="pdp-weight-val" style="font-size: 0.84rem; color: var(--deep-forest);">${activeSize ? activeSize.weight : p.weightText}</strong>
                  </div>
                </div>
                ${p.scaleNote ? `<p style="font-size: 0.82rem; margin-bottom: 0.5rem;"><strong>Scale Reference:</strong> ${p.scaleNote}</p>` : ''}
                <ul class="modal-specs-list">${p.specs.slice(0, 3).map(s => `<li>${s}</li>`).join('')}</ul>
              </div>
            </details>
            <details class="product-accordion">
              <summary><span><i data-lucide="battery-charging" style="width: 15px; height: 15px;"></i> Weather &amp; Battery Specs</span><i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i></summary>
              <div class="accordion-body"><ul class="modal-specs-list">${p.specs.slice(3).map(s => `<li>${s}</li>`).join('')}</ul></div>
            </details>
            <details class="product-accordion">
              <summary><span><i data-lucide="truck" style="width: 15px; height: 15px;"></i> Free Insured Shipping &amp; 48h Guarantee</span><i data-lucide="chevron-down" class="acc-arrow" style="width: 16px; height: 16px;"></i></summary>
              <div class="accordion-body">
                <p style="font-size: 0.84rem; margin-bottom: 0.5rem;"><strong>Free Insured Shipping:</strong> Dispatches in 2–3 business days; estimated delivery in 7–12 business days across US, Canada, UK, EU &amp; Australia. <a href="/shipping-policy.html" style="color: var(--bamboo-green); text-decoration: underline; font-weight: 600;">Full Shipping Policy</a></p>
                <p style="font-size: 0.84rem; margin-bottom: 0;"><strong>48-Hour Transit Damage Guarantee:</strong> Arrived damaged? Send a photo within 48 hours of delivery to <a href="mailto:support@bamboolume.com" style="color: #065f46; text-decoration: underline; font-weight: 600;">support@bamboolume.com</a> and we ship a free replacement—no return needed.</p>
              </div>
            </details>
          </div>
        </div>
      </div>

      <div id="pdp-reviews-container" style="margin-top: 2rem;"></div>
    `;

    window.reviewsManager?.renderReviewsSection(p.id, 'pdp-reviews-container');
    this.updateStickyBar(combo);
    window.bamboolumeAnalytics?.trackViewItem?.(p, activeSize ? activeSize.label : '', currentPrice);
  }

  renderRelatedProducts() {
    const grid = document.getElementById('pdp-related-grid');
    if (!grid) return;
    const others = this.products.filter(x => x.id !== this.product.id).slice(0, 3);
    grid.innerHTML = others.map(item => `
      <a href="${item.url}" class="pdp-related-card">
        <img src="${item.image}" alt="${item.name}" loading="lazy">
        <div class="pdp-related-body">
          <h4>${item.name}</h4>
          <div style="font-size: 0.9rem; font-weight: 700; color: var(--bamboo-green);">From $${Number(item.price).toFixed(2)} • ★ ${item.rating}</div>
        </div>
      </a>
    `).join('');
  }

  selectSize(sizeId) {
    const p = this.product;
    if (!p?.variants?.sizes) return;
    const size = p.variants.sizes.find(s => s.id === sizeId);
    if (!size) return;
    this.selectedSizeId = sizeId;

    const mainImg = document.getElementById('pdp-main-img');
    if (mainImg) mainImg.src = size.image;

    document.querySelectorAll('.modal-size-card').forEach(c => {
      c.classList.toggle('active', c.id === `pdp-size-card-${sizeId}`);
    });
    document.querySelectorAll('.modal-thumb-btn').forEach(btn => {
      const img = btn.querySelector('img');
      btn.classList.toggle('active', img && img.getAttribute('src') === size.image);
    });

    const desc = document.getElementById('pdp-size-desc');
    const dim = document.getElementById('pdp-dim-val');
    const weight = document.getElementById('pdp-weight-val');
    if (desc) desc.textContent = size.desc;
    if (dim) dim.textContent = size.dimension;
    if (weight && size.weight) weight.textContent = size.weight;

    if (p.comboOffers) {
      p.comboOffers.forEach(c => {
        const tier = this.getComboDetails(c.qty, sizeId);
        const card = document.getElementById(`pdp-combo-card-${c.qty}`);
        const sub = card?.querySelector('.bulk-radio-sub');
        if (sub) sub.innerHTML = `<span>${c.subtitle} ($${tier.perUnit}/ea)</span><strong class="pdp-combo-price">$${Number(tier.discountedTotal).toFixed(2)}</strong>`;
      });
    }
    this.refreshPricing();
    this.updateStockBadge();
  }

  selectCombo(qty) {
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
    this.selectedComboQty = cleanQty;
    const qtyInput = document.getElementById('pdp-qty-input');
    if (qtyInput && Number(qtyInput.value) !== cleanQty) qtyInput.value = cleanQty;

    document.querySelectorAll('#pdp-buy-box .bulk-radio-card').forEach(rc => {
      const isMatch = Number(rc.getAttribute('data-pack-qty')) === cleanQty;
      rc.classList.toggle('active', isMatch);
      const radio = rc.querySelector('input[type="radio"]');
      if (radio) radio.checked = isMatch;
    });
    this.refreshPricing();
  }

  refreshPricing() {
    const p = this.product;
    const combo = this.getComboDetails(this.selectedComboQty, this.selectedSizeId);
    const activeSize = p.variants?.sizes?.find(s => s.id === this.selectedSizeId);
    const priceEl = document.getElementById('pdp-price-val');
    const oldEl = document.getElementById('pdp-oldprice-val');
    const payEl = document.getElementById('pdp-paylater-val');

    if (priceEl) priceEl.textContent = `$${Number(combo.discountedTotal).toFixed(2)}`;
    if (oldEl) {
      if (combo.discountPct > 0) {
        oldEl.textContent = `$${Number(combo.regularTotal).toFixed(2)}`;
        oldEl.style.display = 'inline';
      } else {
        const orig = activeSize && activeSize.id === 'trio' ? activeSize.originalPrice : null;
        if (orig) {
          oldEl.textContent = `$${Number(orig * this.selectedComboQty).toFixed(2)}`;
          oldEl.style.display = 'inline';
        } else {
          oldEl.style.display = 'none';
        }
      }
    }
    if (payEl) payEl.textContent = `$${(combo.discountedTotal / 4).toFixed(2)}`;
    this.updateStickyBar(combo);
  }

  onThumbClick(imgSrc, sizeId) {
    const mainImg = document.getElementById('pdp-main-img');
    if (mainImg) mainImg.src = imgSrc;
    if (sizeId) {
      this.selectSize(sizeId);
    } else {
      document.querySelectorAll('.modal-thumb-btn').forEach(btn => {
        const img = btn.querySelector('img');
        btn.classList.toggle('active', img && img.getAttribute('src') === imgSrc);
      });
    }
  }

  updateStickyBar(combo) {
    const packLabel = document.getElementById('sticky-pack-label');
    const priceEl = document.getElementById('sticky-pack-price');
    const btnEl = document.getElementById('sticky-atc-btn');
    if (!packLabel || !priceEl || !btnEl) return;
    const pct = combo.discountPct > 0 ? ` (${combo.discountPct}% OFF)` : '';
    packLabel.textContent = `${combo.label}${pct}`;
    priceEl.textContent = `$${Number(combo.discountedTotal).toFixed(2)}`;
    btnEl.onclick = () => this.addToCart();
  }

  addToCart() {
    const p = this.product;
    if (!p || !window.cart) return;
    const stock = this.getStockInfo();
    if (!stock.inStock) {
      window.showToast?.('This item is currently sold out.', 'info');
      return;
    }
    const finish = document.getElementById('pdp-variant-select')?.value || p.variants?.colors?.[0] || null;
    const activeSize = p.variants?.sizes?.find(s => s.id === this.selectedSizeId) || p.variants?.sizes?.[0] || null;
    const sizeLabel = activeSize ? `${activeSize.label} (${activeSize.dimension})` : null;
    const sizeImg = activeSize ? activeSize.image : p.image;
    const combo = this.getComboDetails(this.selectedComboQty, this.selectedSizeId);

    if (this.selectedComboQty > 1) {
      window.cart.addItem(p, 1, finish, sizeLabel, combo.discountedTotal, sizeImg, combo);
    } else {
      window.cart.addItem(p, 1, finish, sizeLabel, activeSize ? activeSize.price : p.price, sizeImg);
    }
    window.cart.openCartDrawer();
  }

  buyNow() {
    const p = this.product;
    if (!p) return;
    const stock = this.getStockInfo();
    if (!stock.inStock) {
      window.showToast?.('This item is currently sold out.', 'info');
      return;
    }
    const finish = document.getElementById('pdp-variant-select')?.value || p.variants?.colors?.[0] || null;
    const activeSize = p.variants?.sizes?.find(s => s.id === this.selectedSizeId) || p.variants?.sizes?.[0] || null;
    const sizeId = activeSize ? activeSize.id : this.selectedSizeId;
    const sizeLabel = activeSize ? `${activeSize.label} (${activeSize.dimension})` : null;
    const sizeImg = activeSize ? activeSize.image : p.image;
    const combo = this.getComboDetails(this.selectedComboQty, this.selectedSizeId);

    if (window.cart) {
      if (this.selectedComboQty > 1) {
        window.cart.addItem(p, 1, finish, sizeLabel, combo.discountedTotal, sizeImg, combo);
      } else {
        window.cart.addItem(p, 1, finish, sizeLabel, activeSize ? activeSize.price : p.price, sizeImg);
      }
    }
    window.shopifyIntegration?.buyNow(p.id, sizeId, this.selectedComboQty);
  }

  bindEvents() {
    document.getElementById('pdp-copy-link-btn')?.addEventListener('click', () => {
      const url = window.location.href;
      navigator.clipboard?.writeText(url).then(() => {
        window.showToast?.('Product link copied!', 'success');
      }).catch(() => {
        window.showToast?.(url, 'info');
      });
    });

    const stickyBar = document.getElementById('mobile-sticky-atc-bar');
    const atcWrap = document.getElementById('pdp-atc-wrap');
    if (stickyBar && atcWrap) {
      window.addEventListener('scroll', () => {
        const rect = atcWrap.getBoundingClientRect();
        stickyBar.classList.toggle('hidden', rect.bottom > 60);
      }, { passive: true });
    }
  }
}

window.showToast = (message, type = 'info') => {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

window.pdp = new ProductPageController();
