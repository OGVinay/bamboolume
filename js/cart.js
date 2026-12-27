/**
 * AuraMart Shopping Cart & Coupon Engine
 */

const PROMO_RULES = {
  FIRST10: { code: 'FIRST10', discount: 0.10, minOrder: 0, label: '10% OFF First Order (1–3 Lamps)' },
  NATURE10: { code: 'NATURE10', discount: 0.10, minOrder: 200, label: '10% OFF Orders $200+' },
  SOLAR15: { code: 'SOLAR15', discount: 0.15, minOrder: 300, label: '15% OFF Orders $300+' }
};

class CartManager {
  constructor() {
    this.cartKey = 'bamboolume_cart_v1';
    this.promoKey = 'bamboolume_promo_v1';
    this.cart = this.loadCart();
    this.appliedPromo = this.loadPromo();

    this.init();
  }

  loadCart() {
    try {
      const data = localStorage.getItem(this.cartKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load cart', e);
      return [];
    }
  }

  saveCart() {
    try {
      localStorage.setItem(this.cartKey, JSON.stringify(this.cart));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
    this.updateCartUI();
  }

  getPromoRule(code) {
    if (!code) return null;
    return PROMO_RULES[String(code).trim().toUpperCase()] || null;
  }

  loadPromo() {
    try {
      const data = localStorage.getItem(this.promoKey);
      if (!data) return null;
      const parsed = JSON.parse(data);
      const rule = this.getPromoRule(parsed?.code);
      if (!rule) {
        localStorage.removeItem(this.promoKey);
        return null;
      }
      return { ...rule };
    } catch (e) {
      return null;
    }
  }

  savePromo(promo) {
    const rule = this.getPromoRule(promo?.code);
    this.appliedPromo = rule ? { ...rule } : promo;
    if (this.appliedPromo) {
      localStorage.setItem(this.promoKey, JSON.stringify(this.appliedPromo));
    } else {
      localStorage.removeItem(this.promoKey);
    }
    this.updateCartUI();
  }

  isPromoAllowedForCartSize(totalUnits = null, code = null) {
    const units = totalUnits !== null ? Number(totalUnits) : this.getTotalLampUnits();
    const hasTrio = this.hasCompleteTrioInCart();
    const targetCode = String(code || this.appliedPromo?.code || '').toUpperCase();
    const maxUnits = targetCode === 'FIRST10' ? 4 : 6;
    return units > 0 && units < maxUnits && !hasTrio;
  }

  hasCompleteTrioInCart() {
    return this.cart.some(item => String(item.selectedSize || '').toLowerCase().includes('complete trio'));
  }

  isPromoEligible(amount = null, totalUnits = null) {
    if (amount === null && totalUnits === null) {
      return Boolean(this.getTotals().promoEligible);
    }
    const rule = this.appliedPromo ? (this.getPromoRule(this.appliedPromo.code) || this.appliedPromo) : null;
    if (!rule || !rule.discount) return false;
    if (!this.isPromoAllowedForCartSize(totalUnits, rule.code)) return false;
    const minOrder = Number(rule.minOrder || 0);
    const { subtotal, afterBundleSubtotal } = this.getTotals();
    const fallbackTarget = rule.code === 'SOLAR15' ? subtotal : afterBundleSubtotal;
    const targetAmount = amount !== null ? amount : fallbackTarget;
    return targetAmount >= minOrder;
  }

  syncCartPricesWithCatalog() {
    if (!Array.isArray(window.PRODUCTS_DATA) || !Array.isArray(this.cart) || this.cart.length === 0) return;
    let changed = false;
    this.cart.forEach(item => {
      if (item.comboInfo && item.comboInfo.qty > 1) return;
      const product = window.PRODUCTS_DATA.find(p => p.id === item.id);
      if (!product) return;
      let freshPrice = Number(product.price);
      if (item.selectedSize && product.variants && Array.isArray(product.variants.sizes)) {
        const sizeKey = String(item.selectedSize).trim();
        const matchedSize = product.variants.sizes.find(s =>
          s.label === sizeKey ||
          `${s.label} (${s.dimension})` === sizeKey ||
          sizeKey.startsWith(`${s.label} (`) ||
          s.id === sizeKey
        );
        if (matchedSize && matchedSize.price !== undefined) {
          freshPrice = Number(matchedSize.price);
        }
      }
      if (Number.isFinite(freshPrice) && freshPrice > 0 && Number(item.price) !== freshPrice) {
        item.price = freshPrice;
        changed = true;
      }
    });
    if (changed) {
      try {
        localStorage.setItem(this.cartKey, JSON.stringify(this.cart));
      } catch (e) {}
    }
  }

  init() {
    if (Array.isArray(this.cart)) {
      this.cart.forEach(item => {
        if (item.comboInfo) item.comboInfo = null;
        if (typeof item.image === 'string' && item.image.startsWith('./assets/')) {
          item.image = item.image.replace('./assets/', '/assets/');
        }
      });
    }
    this.syncCartPricesWithCatalog();
    this.bindEvents();
    this.updateCartUI();
  }

  getDrawerOverlay() {
    return document.getElementById('cart-drawer-overlay');
  }

  bindEvents() {
    // Cart open/close triggers
    document.getElementById('cart-btn')?.addEventListener('click', () => this.openCartDrawer());
    document.getElementById('close-cart-btn')?.addEventListener('click', () => this.closeCartDrawer());
    this.getDrawerOverlay()?.addEventListener('click', (e) => {
      if (e.target === this.getDrawerOverlay()) this.closeCartDrawer();
    });
    document.getElementById('cart-start-shopping')?.addEventListener('click', () => this.closeCartDrawer());

    // Promo code form
    document.getElementById('apply-promo-btn')?.addEventListener('click', () => this.applyPromoCode());
    document.getElementById('remove-promo-btn')?.addEventListener('click', () => this.removePromoCode());
  }

  openCartDrawer() {
    this.getDrawerOverlay()?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.updateCartUI();
  }

  closeCartDrawer() {
    this.getDrawerOverlay()?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  getComboOffersForProduct(productId) {
    const product = (window.PRODUCTS_DATA || []).find(p => p.id === productId);
    if (!product || !Array.isArray(product.comboOffers) || product.comboOffers.length === 0) {
      return window.PRODUCTS_DATA?.[0]?.comboOffers || null;
    }
    return product.comboOffers;
  }

  getHospitalityTier(totalUnits) {
    if (totalUnits >= 12) {
      return {
        qty: 12,
        discountPct: 25,
        label: 'Full Terrace Pack (12+)',
        badge: 'Best Value • Free Priority Shipping'
      };
    }
    if (totalUnits >= 6) {
      return {
        qty: 6,
        discountPct: 15,
        label: 'Venue Starter Pack (6–11)',
        badge: 'Most Popular for Cafes'
      };
    }
    if (totalUnits >= 4) {
      return {
        qty: 4,
        discountPct: 12,
        label: 'Home Patio Pack (4–5)',
        badge: 'Home Patio Combo'
      };
    }
    return null;
  }

  getBundleTier(offers, totalUnits) {
    return this.getHospitalityTier(totalUnits);
  }

  getItemUnitMetrics(item) {
    const packQty = item.comboInfo && item.comboInfo.qty > 1 ? Number(item.comboInfo.qty) : 1;
    const units = packQty * Number(item.quantity || 0);
    const unitPrice = item.comboInfo && item.comboInfo.qty > 1
      ? (item.comboInfo.basePrice !== undefined
          ? Number(item.comboInfo.basePrice)
          : Number((Number(item.comboInfo.regularTotal || item.price) / packQty).toFixed(2)))
      : Number(item.price);
    const lineRegularTotal = Number((unitPrice * units).toFixed(2));
    return { units, unitPrice, lineRegularTotal };
  }

  getProductUnitCounts() {
    const counts = {};
    this.cart.forEach(item => {
      const { units } = this.getItemUnitMetrics(item);
      counts[item.id] = (counts[item.id] || 0) + units;
    });
    return counts;
  }

  getTotalLampUnits() {
    return this.cart.reduce((sum, item) => sum + this.getItemUnitMetrics(item).units, 0);
  }

  getProductBundleTier(productId) {
    return this.getHospitalityTier(this.getTotalLampUnits());
  }

  getProductBundlePct(productId) {
    return this.getProductBundleTier(productId)?.discountPct || 0;
  }

  addItem(product, quantity = 1, selectedColor = null, selectedSize = null, customPrice = null, customImage = null, comboInfo = null) {
    const packQty = comboInfo && comboInfo.qty > 1 ? Number(comboInfo.qty) : 1;
    const addedUnits = Number(quantity) * packQty;
    const unitPrice = comboInfo && comboInfo.qty > 1
      ? (comboInfo.basePrice !== undefined
          ? Number(comboInfo.basePrice)
          : Number((Number(customPrice ?? product.price) / packQty).toFixed(2)))
      : (customPrice !== null ? Number(customPrice) : Number(product.price));
    const finalImage = customImage || product.image;
    const finalColor = selectedColor || (product.variants?.colors?.[0] || null);
    const finalSize = selectedSize || null;

    let displayName = product.name;
    if (finalSize) displayName += ` - ${finalSize}`;

    const prevTierPct = this.getProductBundlePct(product.id);

    const existingIndex = this.cart.findIndex(
      item => item.id === product.id &&
              item.selectedColor === finalColor &&
              item.selectedSize === finalSize &&
              !(item.comboInfo && item.comboInfo.qty > 1)
    );

    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += addedUnits;
    } else {
      this.cart.push({
        id: product.id,
        name: displayName,
        baseName: product.name,
        price: unitPrice,
        image: finalImage,
        category: product.category,
        quantity: addedUnits,
        selectedColor: finalColor,
        selectedSize: finalSize,
        comboInfo: null
      });
    }

    this.saveCart();
    const unitForEvent = comboInfo && comboInfo.qty > 1
      ? Number(((comboInfo.discountedTotal || customPrice || product.price) / packQty).toFixed(2))
      : unitPrice;
    window.bamboolumeAnalytics?.trackAddToCart?.(product, addedUnits, unitForEvent, finalSize || '');
    const newTier = this.getHospitalityTier(this.getTotalLampUnits());
    if (newTier && newTier.discountPct > prevTierPct) {
      window.showToast(`Added "${displayName}" — ${newTier.label} (${newTier.discountPct}% OFF) unlocked!`, 'success');
    } else {
      window.showToast(`Added "${displayName}" to cart!`, 'success');
    }
  }

  updateQuantity(index, change) {
    if (index >= 0 && index < this.cart.length) {
      const productId = this.cart[index].id;
      const prevTierPct = this.getProductBundlePct(productId);
      this.cart[index].quantity += change;
      if (this.cart[index].quantity <= 0) {
        this.cart.splice(index, 1);
      }
      this.saveCart();
      const newTier = this.getHospitalityTier(this.getTotalLampUnits());
      if (change > 0 && newTier && newTier.discountPct > prevTierPct) {
        window.showToast(`Hospitality Tier unlocked: ${newTier.label} (${newTier.discountPct}% OFF)!`, 'success');
      }
    }
  }

  removeItem(index) {
    if (index >= 0 && index < this.cart.length) {
      const removed = this.cart.splice(index, 1)[0];
      this.saveCart();
      window.showToast(`Removed "${removed.name}"`, 'info');
    }
  }

  clearCart() {
    this.cart = [];
    this.saveCart();
  }

  applyPromoCode(explicitCode = null) {
    const input = document.getElementById('promo-code-input');
    const code = (explicitCode !== null ? String(explicitCode) : (input?.value || '')).trim().toUpperCase();

    if (!code) return;

    const rule = this.getPromoRule(code);
    if (!rule) {
      window.showToast('Invalid promo code. Try FIRST10 (1–3 lamps), NATURE10 ($200+), or SOLAR15 ($300+)', 'info');
      if (input) input.value = '';
      return;
    }

    const totalUnits = this.getTotalLampUnits();
    if (this.hasCompleteTrioInCart()) {
      window.showToast(
        `${rule.code} cannot stack with the Complete Trio Set (already includes 15% bundle savings).`,
        'info'
      );
      if (input) input.value = '';
      return;
    }
    if (!this.isPromoAllowedForCartSize(totalUnits, rule.code)) {
      const tier = this.getHospitalityTier(totalUnits);
      const scopeHint = rule.code === 'FIRST10' ? '1–3 lamps ($0 minimum)' : '1–5 lamps';
      window.showToast(
        `${rule.code} applies to ${scopeHint}. Your ${totalUnits}-lamp cart already unlocks ${tier ? tier.discountPct : 12}% automatic pack savings!`,
        'info'
      );
      if (input) input.value = '';
      return;
    }

    const { subtotal, afterBundleSubtotal } = this.getTotals();
    const checkSubtotal = rule.code === 'SOLAR15' ? subtotal : afterBundleSubtotal;
    if (checkSubtotal < rule.minOrder) {
      const needed = (rule.minOrder - checkSubtotal).toFixed(2);
      window.showToast(
        `${rule.code} requires an order over $${rule.minOrder.toFixed(2)} — add $${needed} more to unlock ${Math.round(rule.discount * 100)}% OFF!`,
        'info'
      );
      if (input) input.value = '';
      return;
    }

    this.savePromo({ ...rule });
    window.showToast(`Promo ${rule.code} applied! ${Math.round(rule.discount * 100)}% discount added.`, 'success');
    if (input) input.value = '';
  }

  removePromoCode() {
    this.savePromo(null);
    window.showToast('Promo code removed', 'info');
  }

  getTotals() {
    const productCounts = this.getProductUnitCounts();
    const totalLampUnits = this.getTotalLampUnits();
    const cartTier = this.getHospitalityTier(totalLampUnits);
    let subtotal = 0;
    let bundleDiscount = 0;
    let itemCount = 0;

    const itemBreakdowns = this.cart.map(item => {
      const { units, unitPrice } = this.getItemUnitMetrics(item);
      const totalForProduct = productCounts[item.id] || units;
      const tier = cartTier;
      const bundlePct = tier ? tier.discountPct : 0;
      const { regularTotal: lineRegularTotal, discountAmount: lineDiscount, netTotal: lineNetTotal } =
        window.BAMBOOLUME_PRICING.calcUnitDiscountTotal(unitPrice, units, bundlePct);

      subtotal += lineRegularTotal;
      bundleDiscount += lineDiscount;
      itemCount += units;

      return {
        units,
        totalForProduct,
        totalCartUnits: totalLampUnits,
        tier,
        bundlePct,
        lineRegularTotal,
        lineDiscount,
        lineNetTotal
      };
    });

    subtotal = Number(subtotal.toFixed(2));
    bundleDiscount = Number(bundleDiscount.toFixed(2));
    const afterBundleSubtotal = Math.max(0, Number((subtotal - bundleDiscount).toFixed(2)));

    const activeRule = this.appliedPromo ? (this.getPromoRule(this.appliedPromo.code) || this.appliedPromo) : null;
    const promoMinOrder = Number(activeRule?.minOrder || 0);
    const promoSizeAllowed = this.isPromoAllowedForCartSize(totalLampUnits, activeRule?.code);
    const isSolar15 = activeRule?.code === 'SOLAR15';
    const baseForPromo = isSolar15 ? subtotal : afterBundleSubtotal;
    const promoMeetsMin = Boolean(activeRule && activeRule.discount && promoSizeAllowed && baseForPromo >= promoMinOrder);

    let promoDiscount = promoMeetsMin
      ? window.BAMBOOLUME_PRICING.calcTruncatedPercentDiscount(baseForPromo, activeRule.discount)
      : 0;
    let promoReplacesBundle = false;
    if (promoMeetsMin && isSolar15 && bundleDiscount > 0) {
      // Shopify does not stack SOLAR15 (15%) atop the 12% Home Patio Pack; whichever saves more wins.
      if (promoDiscount > bundleDiscount) {
        bundleDiscount = 0;
        promoReplacesBundle = true;
      } else {
        promoDiscount = 0;
      }
    }
    const promoEligible = promoDiscount > 0;

    const discount = Number((bundleDiscount + promoDiscount).toFixed(2));
    const netSubtotal = Math.max(0, Number((subtotal - discount).toFixed(2)));
    const shipping = 0;
    const total = netSubtotal;

    return {
      subtotal,
      bundleDiscount,
      promoDiscount,
      promoEligible,
      promoReplacesBundle,
      promoMinOrder,
      discount,
      afterBundleSubtotal,
      shipping,
      total,
      itemCount,
      itemBreakdowns
    };
  }

  updateCartUI() {
    const { subtotal, bundleDiscount, promoDiscount, promoEligible, promoReplacesBundle, promoMinOrder, afterBundleSubtotal, discount, total, itemCount, itemBreakdowns } = this.getTotals();

    // Update Badge Counter
    const cartCountEl = document.getElementById('cart-count');
    const cartDrawerCountEl = document.getElementById('cart-drawer-count');
    if (cartCountEl) cartCountEl.textContent = itemCount;
    if (cartDrawerCountEl) cartDrawerCountEl.textContent = `(${itemCount})`;

    // Dynamic Hospitality & Bulk Tier Progress Bar at top of Cart Drawer
    const progressWrap = document.getElementById('cart-bulk-progress');
    if (progressWrap) {
      let msg = '';
      let pct = 0;
      let isTier2 = false;
      if (itemCount === 0) {
        msg = 'Buy <strong>4+ lamps</strong> for <strong>12% OFF (Home Patio)</strong>, <strong>6+</strong> for <strong>15% OFF</strong>, or <strong>12+</strong> for <strong>25% OFF</strong>';
        pct = 0;
      } else if (itemCount < 4) {
        const needed = 4 - itemCount;
        msg = `Add <strong>${needed} more lamp${needed === 1 ? '' : 's'}</strong> to unlock <strong>12% Home Patio Combo Savings</strong>`;
        pct = Math.round((itemCount / 4) * 33);
      } else if (itemCount < 6) {
        const needed = 6 - itemCount;
        msg = `✓ <strong>12% Home Patio Combo</strong> unlocked! Add <strong>${needed} more</strong> for <strong>15% Venue Starter Savings</strong>`;
        pct = 33 + Math.round(((itemCount - 4) / 2) * 33);
      } else if (itemCount < 12) {
        const needed = 12 - itemCount;
        msg = `✓ <strong>15% Venue Starter Savings</strong> unlocked! Add <strong>${needed} more</strong> for <strong>25% Full Terrace Savings</strong>`;
        pct = 66 + Math.round(((itemCount - 6) / 6) * 34);
      } else {
        msg = '🏆 <strong>25% Full Terrace Pack Savings + Free Priority Shipping</strong> unlocked!';
        pct = 100;
        isTier2 = true;
      }
      progressWrap.innerHTML = `
        <div class="cart-progress-text">${msg}</div>
        <div class="cart-progress-track">
          <div class="cart-progress-fill ${isTier2 ? 'tier-max' : ''}" style="width: ${pct}%;"></div>
        </div>
        <div class="cart-progress-milestones">
          <span class="${itemCount >= 4 ? 'reached' : ''}">4 Lamps: 12% OFF</span>
          <span class="${itemCount >= 6 ? 'reached' : ''}">6 Lamps: 15% OFF</span>
          <span class="${itemCount >= 12 ? 'reached' : ''}">12+ Lamps: 25% OFF</span>
        </div>
      `;
    }

    // Render Cart Items
    const container = document.getElementById('cart-items-container');
    const emptyView = document.getElementById('cart-empty-view');
    const cartFooter = document.getElementById('cart-footer');

    if (this.cart.length === 0) {
      if (container) container.innerHTML = '';
      if (emptyView) emptyView.classList.remove('hidden');
      if (cartFooter) cartFooter.classList.add('hidden');
    } else {
      if (emptyView) emptyView.classList.add('hidden');
      if (cartFooter) cartFooter.classList.remove('hidden');

      if (container) {
        container.innerHTML = this.cart.map((item, index) => {
          const b = itemBreakdowns[index];
          return `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-img">
            <div class="cart-item-info">
              <div>
                <div class="cart-item-title">${item.name}</div>
                <div class="card-category" style="font-size: 0.72rem; display: flex; gap: 0.4rem; flex-wrap: wrap; margin-top: 0.2rem; align-items: center;">
                  ${item.selectedSize ? `<span style="color: var(--deep-forest); font-weight: 700; background: rgba(214,166,83,0.22); padding: 0.1rem 0.4rem; border-radius: 4px;">Size: ${item.selectedSize}</span>` : ''}
                  ${item.selectedColor ? `<span>Finish: ${item.selectedColor}</span>` : ''}
                  ${b && b.bundlePct > 0 ? `
                    <span style="color: #065f46; font-weight: 700; background: rgba(16,185,129,0.18); padding: 0.15rem 0.5rem; border-radius: 4px; border: 1px solid rgba(16,185,129,0.3); font-size: 0.72rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                      <i data-lucide="sparkles" style="width: 11px; height: 11px;"></i>
                      ${b.tier ? b.tier.label : 'Hospitality Tier'}: ${b.bundlePct}% OFF (Saved $${b.lineDiscount.toFixed(2)})
                    </span>
                  ` : `
                    <span style="color: #92400e; font-weight: 600; background: rgba(245,158,11,0.12); padding: 0.12rem 0.45rem; border-radius: 4px; border: 1px dashed rgba(245,158,11,0.35); font-size: 0.7rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                      <i data-lucide="tag" style="width: 10px; height: 10px;"></i>
                      4+ Lamps: 12% OFF • 6+: 15% • 12+: 25%
                    </span>
                  `}
                </div>
              </div>
              <div class="cart-item-price">
                ${b && b.bundlePct > 0 ? `<span style="text-decoration: line-through; color: var(--text-muted); font-size: 0.82rem; font-weight: 500; margin-right: 0.35rem;">$${b.lineRegularTotal.toFixed(2)}</span>` : ''}
                <span ${b && b.bundlePct > 0 ? 'style="color: #065f46; font-weight: 700;"' : ''}>$${b && b.bundlePct > 0 ? b.lineNetTotal.toFixed(2) : (Number(item.price) * Number(item.quantity)).toFixed(2)}</span>
              </div>
              <div class="cart-qty-ctrl">
                <button class="qty-btn" onclick="window.cart.updateQuantity(${index}, -1)">-</button>
                <span class="qty-val">${item.quantity}</span>
                <button class="qty-btn" onclick="window.cart.updateQuantity(${index}, 1)">+</button>
              </div>
            </div>
            <button class="remove-item-btn" onclick="window.cart.removeItem(${index})">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        `;
        }).join('');

        if (window.lucide) window.lucide.createIcons();
      }
    }

    // Promo UI
    const promoStatus = document.getElementById('promo-status');
    const promoName = document.getElementById('promo-name');
    const removePromoBtn = document.getElementById('remove-promo-btn');
    if (promoStatus && promoName) {
      if (removePromoBtn) removePromoBtn.classList.toggle('hidden', !this.appliedPromo);
      if (this.appliedPromo) {
        promoStatus.classList.remove('hidden');
        if (this.hasCompleteTrioInCart()) {
          promoStatus.style.color = '#b45309';
          promoName.textContent = `${this.appliedPromo.code} cannot stack with Complete Trio Set (already 15% OFF)`;
        } else if (!this.isPromoAllowedForCartSize(itemCount, this.appliedPromo.code)) {
          promoStatus.style.color = '#b45309';
          promoName.textContent = this.appliedPromo.code === 'FIRST10'
            ? 'FIRST10 applies to 1–3 lamps ($0 min) — replaced by your 12%–25% automatic pack discount'
            : `${this.appliedPromo.code} applies only to Home Patio orders (1–5 units) — disabled on 6+ B2B bulk tiers`;
        } else if (promoEligible) {
          promoStatus.style.color = 'var(--bamboo-green)';
          promoName.textContent = promoReplacesBundle
            ? `${this.appliedPromo.code} Applied (${this.appliedPromo.label} — replaces 12% pack)`
            : `${this.appliedPromo.code} Applied (${this.appliedPromo.label})`;
        } else {
          const checkSub = this.appliedPromo?.code === 'SOLAR15' ? subtotal : afterBundleSubtotal;
          const shortfall = Math.max(0, promoMinOrder - checkSub).toFixed(2);
          promoStatus.style.color = '#b45309';
          promoName.textContent = `${this.appliedPromo.code} Needs $${promoMinOrder}+ Order (Add $${shortfall} more)`;
        }
      } else if (itemCount >= 6) {
        promoStatus.classList.remove('hidden');
        promoStatus.style.color = 'var(--text-secondary)';
        promoName.textContent = 'Coupons (NATURE10 / SOLAR15) apply to 1–5 unit Home Patio orders only (B2B 6+ tiers use bulk savings)';
      } else {
        promoStatus.classList.add('hidden');
      }
    }

    // Summary Calculations
    const subtotalEl = document.getElementById('summary-subtotal');
    const comboRow = document.getElementById('summary-combo-row');
    const comboDiscountEl = document.getElementById('summary-combo-discount');
    const discountRow = document.getElementById('summary-discount-row');
    const discountLabelEl = document.getElementById('summary-discount-label');
    const discountEl = document.getElementById('summary-discount');
    const totalEl = document.getElementById('summary-total');

    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;

    // Show Hospitality Volume Savings row if bulk discount is active
    const comboLabelEl = document.getElementById('summary-combo-label');
    if (comboRow && comboDiscountEl) {
      if (bundleDiscount > 0) {
        const tierObj = this.getHospitalityTier(itemCount);
        if (comboLabelEl && tierObj) {
          comboLabelEl.innerHTML = `<i data-lucide="sparkles" style="width: 13px; height: 13px;"></i> ${tierObj.label} (${tierObj.discountPct}% OFF)`;
        }
        comboRow.classList.remove('hidden');
        comboDiscountEl.textContent = `-$${bundleDiscount.toFixed(2)}`;
      } else {
        comboRow.classList.add('hidden');
      }
    }

    // Show Promo Discount row if promo discount is active
    if (discountRow && discountEl) {
      if (comboRow) {
        if (promoDiscount > 0) {
          discountRow.classList.remove('hidden');
          if (discountLabelEl) {
            discountLabelEl.textContent = `Promo Discount (${this.appliedPromo?.code || 'Code'})`;
          }
          discountEl.textContent = `-$${promoDiscount.toFixed(2)}`;
        } else {
          discountRow.classList.add('hidden');
        }
      } else {
        if (discount > 0) {
          discountRow.classList.remove('hidden');
          if (discountLabelEl) {
            if (bundleDiscount > 0 && promoDiscount > 0) {
              discountLabelEl.textContent = 'Combo & Promo Discount';
            } else if (bundleDiscount > 0) {
              discountLabelEl.textContent = 'Volume Pack Savings';
            } else {
              discountLabelEl.textContent = 'Promo Discount';
            }
          }
          discountEl.textContent = `-$${discount.toFixed(2)}`;
        } else {
          discountRow.classList.add('hidden');
        }
      }
    }
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    // Update PayPal Pay Later Installment in Cart Drawer
    const payLaterEl = document.getElementById('cart-pay-later-installment');
    if (payLaterEl) {
      payLaterEl.textContent = `$${(total / 4).toFixed(2)}`;
    }

    // Keep Checkout final amount banner in sync if checkout modal is active
    const checkoutFinalEl = document.getElementById('checkout-final-amount');
    if (checkoutFinalEl) {
      checkoutFinalEl.textContent = `$${total.toFixed(2)}`;
    }
  }
}

// Global Cart Instance
window.cart = new CartManager();
