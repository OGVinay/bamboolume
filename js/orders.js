/**
 * Bamboolume Orders & Live Status Tracker
 */

class OrdersManager {
  constructor() {
    this.storageKey = 'bamboolume_orders_v1';
    this.orders = this.loadOrders();
    this.init();
  }

  loadOrders() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  saveOrders() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.orders));
    } catch (e) {
      console.error('Failed to save orders', e);
    }
    this.renderOrdersList();
  }

  addOrder(orderData) {
    const newOrder = {
      ...orderData,
      statusStage: 2, // Processing
      estimatedDelivery: 'Dispatches in 2–3 business days • Est. 7–12 business days'
    };
    this.orders.unshift(newOrder);
    this.saveOrders();
  }

  init() {
    this.bindEvents();
    this.renderOrdersList();
  }

  bindEvents() {
    document.getElementById('orders-btn')?.addEventListener('click', () => this.openOrdersDrawer());
    document.getElementById('close-orders-btn')?.addEventListener('click', () => this.closeOrdersDrawer());
    document.getElementById('orders-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'orders-overlay') this.closeOrdersDrawer();
    });
  }

  openOrdersDrawer() {
    document.getElementById('orders-overlay')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.renderOrdersList();
  }

  closeOrdersDrawer() {
    document.getElementById('orders-overlay')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  trackByNumber(event) {
    event?.preventDefault();
    const input = document.getElementById('drawer-tracking-input');
    const code = input?.value.trim();
    if (!code) {
      window.showToast('Please enter your tracking number or order #', 'info');
      return;
    }
    window.location.href = `/track-order.html?track=${encodeURIComponent(code)}`;
  }

  renderOrdersList() {
    const container = document.getElementById('orders-list-container');
    if (!container) return;

    const lookupBox = `
      <form onsubmit="window.ordersManager.trackByNumber(event)" style="background: var(--warm-cream); border: 1px solid var(--muted-gold); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 1.25rem;">
        <label for="drawer-tracking-input" style="display: block; font-size: 0.78rem; font-weight: 700; color: var(--deep-forest); margin-bottom: 0.45rem; text-transform: uppercase; letter-spacing: 0.5px;">
          Track Shipment by Tracking # or Order #
        </label>
        <div style="display: flex; gap: 0.5rem;">
          <input type="text" id="drawer-tracking-input" placeholder="Enter tracking number..." style="flex: 1; padding: 0.55rem 0.75rem; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 0.85rem;">
          <button type="submit" class="btn-primary-gold" style="padding: 0.55rem 0.9rem; font-size: 0.82rem; border-radius: var(--radius-sm);">Track</button>
        </div>
        <div style="margin-top: 0.65rem; font-size: 0.78rem; color: var(--text-secondary); display: flex; justify-content: space-between; align-items: center;">
          <span>Dispatches in 2–3 business days</span>
          <a href="/track-order.html" style="color: var(--bamboo-green); font-weight: 700; text-decoration: underline;">Full Tracking Page →</a>
        </div>
      </form>
    `;

    if (this.orders.length === 0) {
      container.innerHTML = `
        ${lookupBox}
        <div class="cart-empty">
          <div class="cart-empty-icon"><i data-lucide="package-open"></i></div>
          <h4>Track Your BAMBOOLUME Delivery</h4>
          <p>Enter the tracking number from your shipping confirmation email above, or visit our <a href="/track-order.html" style="color: var(--bamboo-green); font-weight: 600; text-decoration: underline;">Order Tracking Portal</a>. Need help? Email <a href="mailto:support@bamboolume.com" style="color: var(--bamboo-green); font-weight: 600;">support@bamboolume.com</a>.</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    container.innerHTML = lookupBox + this.orders.map(order => {
      const stage = order.statusStage || 2;
      return `
        <div class="order-card-track">
          <div class="track-header">
            <div>
              <strong>${order.orderId}</strong>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${order.date}</div>
            </div>
            <div style="text-align: right;">
              <strong style="color: var(--deep-forest); font-size: 1.05rem;">$${order.total.toFixed(2)}</strong>
              <div style="font-size: 0.75rem; color: var(--text-muted); display: flex; align-items: center; justify-content: flex-end; gap: 0.3rem;">
                ${order.paymentMethod && order.paymentMethod.includes('PayPal') ? '<img src="https://www.paypalobjects.com/webstatic/icon/pp258.png" style="width: 13px; height: 13px; vertical-align: middle;">' : ''}
                ${order.paymentMethod}
              </div>
              ${order.transactionId ? `<div style="font-size: 0.68rem; font-family: monospace; color: #0070BA; font-weight: 600;">${order.transactionId}</div>` : ''}
            </div>
          </div>

          <div style="font-size: 0.85rem; font-weight: 600; margin-bottom: 0.5rem;">
            Delivery Window: <span style="color: var(--success);">${order.estimatedDelivery}</span>
          </div>

          <!-- Timeline -->
          <div class="track-timeline">
            <div class="track-step ${stage >= 1 ? 'done' : ''} ${stage === 1 ? 'active' : ''}">
              <div class="track-dot"><i data-lucide="check" style="width: 12px; height: 12px;"></i></div>
              <div class="track-info">
                <strong>Order Placed & Confirmed</strong>
                <span>Confirmation emailed by BAMBOOLUME</span>
              </div>
            </div>

            <div class="track-step ${stage >= 2 ? 'done' : ''} ${stage === 2 ? 'active' : ''}">
              <div class="track-dot"><i data-lucide="package" style="width: 12px; height: 12px;"></i></div>
              <div class="track-info">
                <strong>Protective Packaging & Dispatch</strong>
                <span>2–3 business days handling with double-walled cushioning</span>
              </div>
            </div>

            <div class="track-step ${stage >= 3 ? 'done' : ''} ${stage === 3 ? 'active' : ''}">
              <div class="track-dot"><i data-lucide="truck" style="width: 12px; height: 12px;"></i></div>
              <div class="track-info">
                <strong>In Transit (Insured Tracked Delivery)</strong>
                <span>Estimated delivery 7–12 business days • <a href="/track-order.html" style="color: var(--bamboo-green); text-decoration: underline;">View Live Tracking</a></span>
              </div>
            </div>

            <div class="track-step ${stage >= 4 ? 'done' : ''} ${stage === 4 ? 'active' : ''}">
              <div class="track-dot"><i data-lucide="map-pin" style="width: 12px; height: 12px;"></i></div>
              <div class="track-info">
                <strong>Delivered</strong>
                <span>48-hour damage replacement protection active</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }
}

// Global Orders Instance
window.ordersManager = new OrdersManager();
