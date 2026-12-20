/**
 * BAMBOOLUME Attribution, UTM Persistence & Analytics Event Layer
 * - Captures first-touch and last-touch UTM parameters + click IDs (gclid, fbclid, ttclid)
 * - Passes attribution into Shopify checkout cart attributes/permalinks
 * - Ready for GA4 (gtag), Meta Pixel (fbq), and TikTok Pixel (ttq): paste IDs below when ready
 */
(function () {
  window.BAMBOOLUME_TRACKING = Object.assign({
    ga4Id: 'G-NWF1102N0X',
    metaPixelId: '',
    tiktokPixelId: '',
    pinterestTagId: '2613465795640'
  }, window.BAMBOOLUME_TRACKING || {});

  const FIRST_KEY = 'bamboolume_utm_first_v1';
  const LAST_KEY = 'bamboolume_utm_last_v1';
  const TRACKED_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref', 'gclid', 'fbclid', 'ttclid'];

  class AnalyticsManager {
    constructor() {
      this.config = window.BAMBOOLUME_TRACKING;
      window.dataLayer = window.dataLayer || [];
      this.captureAttribution();
      this.bootstrapVendors();
    }

    safeGet(key) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    }

    safeSet(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (_) {}
    }

    captureAttribution() {
      try {
        const params = new URLSearchParams(window.location.search);
        const captured = {};
        let hasUtm = false;
        TRACKED_PARAMS.forEach(p => {
          const v = params.get(p);
          if (v) {
            captured[p] = v.trim().slice(0, 120);
            hasUtm = true;
          }
        });

        const refDomain = document.referrer && !document.referrer.includes(window.location.hostname)
          ? document.referrer.slice(0, 200)
          : '';

        const snapshot = {
          ...captured,
          referrer: refDomain || (this.safeGet(LAST_KEY)?.referrer || 'direct'),
          landing_page: window.location.pathname,
          captured_at: new Date().toISOString()
        };

        if (!this.safeGet(FIRST_KEY)) {
          this.safeSet(FIRST_KEY, snapshot);
        }
        if (hasUtm || refDomain || !this.safeGet(LAST_KEY)) {
          const prev = this.safeGet(LAST_KEY) || {};
          this.safeSet(LAST_KEY, {
            ...prev,
            ...snapshot,
            landing_page: hasUtm || !prev.landing_page ? window.location.pathname : prev.landing_page
          });
        }
      } catch (_) {}
    }

    getAttribution() {
      return this.safeGet(LAST_KEY) || this.safeGet(FIRST_KEY) || {};
    }

    getCheckoutAttributes() {
      const attr = this.getAttribution();
      const first = this.safeGet(FIRST_KEY) || {};
      const list = [];
      const pushIf = (k, v) => {
        if (v) list.push({ key: k, value: String(v).slice(0, 250) });
      };
      pushIf('utm_source', attr.utm_source || (attr.referrer && attr.referrer !== 'direct' ? 'referral' : 'direct'));
      pushIf('utm_medium', attr.utm_medium);
      pushIf('utm_campaign', attr.utm_campaign);
      pushIf('utm_content', attr.utm_content);
      pushIf('landing_page', first.landing_page || attr.landing_page);
      pushIf('referrer', attr.referrer);
      return list;
    }

    bootstrapVendors() {
      // Google Analytics 4
      if (this.config.ga4Id && !window.gtag) {
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.config.ga4Id)}`;
        document.head.appendChild(s);
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', this.config.ga4Id, {
          linker: { domains: ['bamboolume.com', 'checkout.bamboolume.com'] }
        });
      } else if (!window.gtag) {
        window.gtag = function () { window.dataLayer.push(arguments); };
      }

      // Meta Pixel
      if (this.config.metaPixelId && !window.fbq) {
        !(function (f, b, e, v, n, t, s) {
          if (f.fbq) return;
          n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
          if (!f._fbq) f._fbq = n;
          n.push = n;
          n.loaded = true;
          n.version = '2.0';
          n.queue = [];
          t = b.createElement(e);
          t.async = true;
          t.src = v;
          s = b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t, s);
        })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
        window.fbq('init', this.config.metaPixelId);
        window.fbq('track', 'PageView');
      }

      // Pinterest Tag
      if (this.config.pinterestTagId) {
        if (!window.pintrk) {
          !(function (e) {
            if (!window.pintrk) {
              window.pintrk = function () {
                window.pintrk.queue.push(Array.prototype.slice.call(arguments));
              };
              var n = window.pintrk;
              n.queue = [];
              n.version = '3.0';
              var t = document.createElement('script');
              t.async = true;
              t.src = e;
              var r = document.getElementsByTagName('script')[0];
              r.parentNode.insertBefore(t, r);
            }
          })('https://s.pinimg.com/ct/core.js');
          window.pintrk('load', this.config.pinterestTagId);
          window.pintrk('page');
        }
        if (!/\/products\//.test(window.location.pathname)) {
          window.pintrk('track', 'pagevisit', { event_id: this.nextPinEventId('pv') });
        }
      }
    }

    nextPinEventId(prefix = 'bl') {
      return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    trackViewItem(product, variantLabel = '', price = null) {
      if (!product) return;
      const value = Number(price ?? product.price ?? 0);
      const item = {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        item_variant: variantLabel || undefined,
        price: value
      };
      try {
        window.gtag?.('event', 'view_item', { currency: 'USD', value, items: [item] });
        window.fbq?.('track', 'ViewContent', {
          content_ids: [product.id],
          content_name: product.name,
          content_type: 'product',
          currency: 'USD',
          value
        });
        window.ttq?.track('ViewContent', { content_id: product.id, content_name: product.name, currency: 'USD', value });
        window.pintrk?.('track', 'pagevisit', {
          event_id: this.nextPinEventId('pv_item'),
          line_items: [{
            product_name: product.name,
            product_id: String(product.id),
            product_category: product.category,
            product_variant: variantLabel || undefined,
            product_price: value
          }]
        });
      } catch (_) {}
    }

    trackAddToCart(product, quantity = 1, price = null, variantLabel = '') {
      if (!product) return;
      const unitVal = Number(price ?? product.price ?? 0);
      const totalVal = Number((unitVal * Math.max(1, Number(quantity))).toFixed(2));
      try {
        window.gtag?.('event', 'add_to_cart', {
          currency: 'USD',
          value: totalVal,
          items: [{
            item_id: product.id,
            item_name: product.name,
            item_category: product.category,
            item_variant: variantLabel || undefined,
            price: unitVal,
            quantity: Number(quantity)
          }]
        });
        window.fbq?.('track', 'AddToCart', {
          content_ids: [product.id],
          content_name: product.name,
          content_type: 'product',
          currency: 'USD',
          value: totalVal
        });
        window.ttq?.track('AddToCart', { content_id: product.id, content_name: product.name, currency: 'USD', value: totalVal });
        window.pintrk?.('track', 'addtocart', {
          event_id: this.nextPinEventId('atc'),
          value: totalVal,
          order_quantity: Number(quantity),
          currency: 'USD',
          line_items: [{
            product_name: product.name,
            product_id: String(product.id),
            product_category: product.category,
            product_variant: variantLabel || undefined,
            product_price: unitVal,
            product_quantity: Number(quantity)
          }]
        });
      } catch (_) {}
    }

    trackBeginCheckout(cartItems = [], total = 0, discountCode = null) {
      const value = Number(total || 0);
      const items = (cartItems || []).map(i => ({
        item_id: i.id,
        item_name: i.baseName || i.name,
        item_variant: i.selectedSize || undefined,
        price: Number(i.price || 0),
        quantity: Number(i.quantity || 1)
      }));
      try {
        window.gtag?.('event', 'begin_checkout', {
          currency: 'USD',
          value,
          coupon: discountCode || undefined,
          items
        });
        window.fbq?.('track', 'InitiateCheckout', {
          content_ids: items.map(i => i.item_id),
          num_items: items.reduce((s, i) => s + i.quantity, 0),
          currency: 'USD',
          value
        });
        window.ttq?.track('InitiateCheckout', { currency: 'USD', value });
      } catch (_) {}
    }

    trackLead(source = 'website', details = {}) {
      try {
        window.gtag?.('event', 'generate_lead', { lead_source: source, ...details });
        window.fbq?.('track', 'Lead', { content_name: source });
        window.pintrk?.('track', 'lead', { event_id: this.nextPinEventId('lead'), lead_type: source });
      } catch (_) {}
    }
  }

  window.bamboolumeAnalytics = new AnalyticsManager();
})();
