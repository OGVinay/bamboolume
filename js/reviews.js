/**
 * BAMBOOLUME — Product Reviews & Customer Rating System
 */

class ReviewsManager {
  constructor() {
    this.storageKey = 'bamboolume_reviews_v3';
    this.reviews = this.loadReviews();
    this.activeProductId = null;
    this.selectedRating = 5;
    this.init();
  }

  loadReviews() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) return JSON.parse(data);
    } catch (e) {}

    return {};
  }

  saveReviews() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.reviews));
    } catch (e) {
      console.error('Failed to save reviews', e);
    }
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('close-review-modal-btn')?.addEventListener('click', () => this.closeReviewModal());
    document.getElementById('review-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'review-modal-overlay') this.closeReviewModal();
    });

    // Interactive Star Selector in Review Modal
    document.querySelectorAll('.star-rating-select .star-pick').forEach(star => {
      star.addEventListener('click', () => {
        const rating = parseInt(star.getAttribute('data-value'));
        this.setStarSelection(rating);
      });
      star.addEventListener('mouseenter', () => {
        const rating = parseInt(star.getAttribute('data-value'));
        this.highlightStars(rating);
      });
    });

    document.querySelector('.star-rating-select')?.addEventListener('mouseleave', () => {
      this.highlightStars(this.selectedRating);
    });

    // Submit Review Form
    document.getElementById('write-review-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmitReview();
    });
  }

  setStarSelection(rating) {
    this.selectedRating = rating;
    this.highlightStars(rating);
    const label = document.getElementById('star-rating-text');
    const descriptions = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Exceptional — Highly Recommended!'];
    if (label) label.textContent = descriptions[rating] || '';
  }

  highlightStars(rating) {
    document.querySelectorAll('.star-rating-select .star-pick').forEach(s => {
      const v = parseInt(s.getAttribute('data-value'));
      s.classList.toggle('selected', v <= rating);
    });
  }

  getRatingSummary(productId) {
    const list = this.reviews[productId] || [];
    if (list.length === 0) {
      return { average: null, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }

    const total = list.reduce((sum, r) => sum + r.rating, 0);
    const average = (total / list.length).toFixed(1);

    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    list.forEach(r => {
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[rounded] = (counts[rounded] || 0) + 1;
    });

    const distribution = {};
    for (let i = 1; i <= 5; i++) {
      distribution[i] = Math.round((counts[i] / list.length) * 100);
    }

    return { average, count: list.length, distribution };
  }

  openReviewModal(productId) {
    this.activeProductId = productId;
    const product = window.app?.products?.find(p => p.id === productId);
    const modalProductTitle = document.getElementById('review-product-title');
    if (modalProductTitle && product) {
      modalProductTitle.textContent = product.name;
    }

    // Pre-fill reviewer name if user is logged in
    const authorInput = document.getElementById('review-author-name');
    if (authorInput && window.authManager?.currentUser) {
      authorInput.value = window.authManager.currentUser.name;
    }

    this.setStarSelection(5);
    document.getElementById('review-modal-overlay')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
  }

  closeReviewModal() {
    document.getElementById('review-modal-overlay')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  handleSubmitReview() {
    if (!this.activeProductId) return;

    const author = document.getElementById('review-author-name')?.value.trim() || 'Customer';
    const title = document.getElementById('review-headline')?.value.trim();
    const comment = document.getElementById('review-comment')?.value.trim();

    if (!title || !comment) {
      window.showToast('Please provide a review headline and comment', 'info');
      return;
    }

    if (!this.reviews[this.activeProductId]) {
      this.reviews[this.activeProductId] = [];
    }

    const newReview = {
      id: `rev-${Date.now()}`,
      author,
      rating: this.selectedRating,
      title,
      comment,
      verified: false,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      helpful: 0
    };

    this.reviews[this.activeProductId].unshift(newReview);
    this.saveReviews();
    this.closeReviewModal();
    document.getElementById('write-review-form')?.reset();

    // Re-render modal reviews section and product catalog cards
    this.renderReviewsSection(this.activeProductId, 'modal-reviews-container');
    window.app?.renderProducts();

    window.showToast('Thank you! Your review has been saved.', 'success');
  }

  upvoteHelpful(reviewId) {
    for (const pid in this.reviews) {
      const rev = this.reviews[pid].find(r => r.id === reviewId);
      if (rev) {
        rev.helpful = (rev.helpful || 0) + 1;
        this.saveReviews();
        this.renderReviewsSection(pid, 'modal-reviews-container');
        window.showToast('Thank you for your feedback!', 'info');
        break;
      }
    }
  }

  renderReviewsSection(productId, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const summary = this.getRatingSummary(productId);
    const list = this.reviews[productId] || [];

    container.innerHTML = `
      <div class="reviews-header-block">
        <div class="rating-overview-card">
          ${summary.count > 0 ? `
            <div class="rating-big-num">${summary.average}</div>
            <div class="rating-stars-gold">
              ${'★'.repeat(Math.round(summary.average))}${'☆'.repeat(5 - Math.round(summary.average))}
            </div>
            <div class="rating-count-text">Based on ${summary.count} customer ${summary.count === 1 ? 'review' : 'reviews'}</div>
          ` : `
            <div class="rating-big-num" style="font-size: 1.55rem;">New Release</div>
            <div class="rating-count-text" style="margin-top: 0.35rem;">No customer reviews yet</div>
          `}
        </div>

        <div class="rating-bars-card">
          ${[5, 4, 3, 2, 1].map(stars => `
            <div class="rating-bar-row">
              <span class="bar-star-label">${stars} ★</span>
              <div class="rating-progress-track">
                <div class="rating-progress-fill" style="width: ${summary.distribution[stars] || 0}%;"></div>
              </div>
              <span class="bar-pct-label">${summary.distribution[stars] || 0}%</span>
            </div>
          `).join('')}
        </div>

        <div class="write-review-cta-card">
          <p style="font-size: 0.85rem; color: var(--charcoal); margin-bottom: 0.8rem;">
            Own this handcrafted solar lantern? Share your garden lighting experience.
          </p>
          <button type="button" class="btn-primary-gold" onclick="window.reviewsManager.openReviewModal('${productId}')" style="width: 100%; justify-content: center;">
            <i data-lucide="edit-3"></i> Write a Customer Review
          </button>
        </div>
      </div>

      <div class="customer-reviews-list">
        ${list.length === 0 ? `
          <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
            <i data-lucide="message-square" style="width: 36px; height: 36px; margin-bottom: 0.5rem; color: var(--bamboo-gold);"></i>
            <h4>No reviews yet</h4>
            <p style="font-size: 0.85rem;">Be the first customer to review this handcrafted lantern.</p>
          </div>
        ` : list.map(rev => `
          <div class="review-entry-card">
            <div class="review-entry-top">
              <div>
                <div class="review-stars-row">
                  ${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)}
                </div>
                <strong class="review-entry-title">${rev.title}</strong>
              </div>
              <span class="review-entry-date">${rev.date}</span>
            </div>

            <div class="review-entry-author">
              <i data-lucide="user-check" style="width: 14px; height: 14px; color: var(--bamboo-green);"></i>
              <strong>${rev.author}</strong>
              ${rev.location ? `<span style="color: var(--text-muted); font-size: 0.78rem;">• ${rev.location}</span>` : ''}
              ${rev.verified ? `<span class="verified-buyer-pill"><i data-lucide="shield-check" style="width: 11px; height: 11px;"></i> Verified Buyer</span>` : ''}
            </div>

            <p class="review-entry-body">${rev.comment}</p>

            ${rev.photo ? `
              <div class="review-photo-row" style="margin: 0.65rem 0;">
                <a href="${rev.photo}" target="_blank" rel="noopener noreferrer" title="View full customer dusk photo" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none;">
                  <img src="${rev.photo}" alt="Customer dusk setup photo by ${rev.author}" class="review-photo-thumb" style="width: 82px; height: 82px; object-fit: cover; border-radius: 8px; border: 1.5px solid var(--muted-gold); box-shadow: 0 2px 8px rgba(0,0,0,0.12);">
                  <span style="font-size: 0.75rem; color: var(--bamboo-green); font-weight: 600;">Customer Dusk Photo ↗</span>
                </a>
              </div>
            ` : ''}

            <div class="review-entry-actions">
              <button type="button" class="btn-helpful" onclick="window.reviewsManager.upvoteHelpful('${rev.id}')">
                <i data-lucide="thumbs-up" style="width: 12px; height: 12px;"></i> Helpful (${rev.helpful || 0})
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  }
}

// Global Reviews Instance
window.reviewsManager = new ReviewsManager();
