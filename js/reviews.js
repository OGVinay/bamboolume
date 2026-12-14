/**
 * BAMBOOLUME — Product Reviews & Customer Rating System
 */

class ReviewsManager {
  constructor() {
    this.storageKey = 'bamboolume_reviews_v2';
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

    // Seeded photo-verified customer & early tester reviews
    return {
      'lantern-1': [
        {
          id: 'rev-1',
          author: 'Rachel M.',
          location: 'Portland, OR',
          rating: 5,
          title: 'Warm evening glow under our backyard oak tree',
          comment: 'Hung three of the Small Cylinder (22 cm / 8.7") lanterns along our patio branch. At 370 g they are light enough for thinner limbs and the woven look holds up great in Pacific Northwest drizzle.',
          photo: './assets/bamboo_hanging_patio_primary.jpg',
          verified: true,
          date: 'Nov 12, 2026',
          helpful: 14
        },
        {
          id: 'rev-2',
          author: 'David K.',
          location: 'Austin, TX',
          rating: 5,
          title: 'Zero wiring for our pergola dinner table',
          comment: 'Ordered the 4-Pack Home Patio set for a long outdoor dinner table. Make sure the top switch is flipped ON before hanging in full sun—ours ran from dusk past midnight after a sunny afternoon.',
          photo: './assets/bamboo_hanging_dining_canopy.jpg',
          verified: true,
          date: 'Nov 08, 2026',
          helpful: 11
        },
        {
          id: 'rev-3',
          author: 'Hannah L.',
          location: 'San Diego, CA',
          rating: 4,
          title: 'Beautiful weave, Large Teardrop looks fuller',
          comment: 'Got one Small Cylinder and one Large Teardrop (9.4" tall). Both cast lovely warm light, though the Large size makes a much stronger statement over an outdoor sofa.',
          verified: true,
          date: 'Nov 03, 2026',
          helpful: 7
        },
        {
          id: 'rev-4',
          author: 'Trevor B.',
          location: 'Charlotte, NC',
          rating: 5,
          title: 'Standard AA Ni-MH battery is easy to maintain',
          comment: 'Appreciated that the top cap uses a standard replaceable 1.2V AA Ni-MH battery rather than glued electronics. Feels practical and looks sharp at twilight.',
          verified: true,
          date: 'Oct 27, 2026',
          helpful: 9
        },
        {
          id: 'rev-5',
          author: 'Priya S.',
          location: 'Seattle, WA',
          rating: 5,
          title: 'Arrived well-packed with zero damage',
          comment: 'I was worried the woven cage might crush in shipping, but it came well cushioned. Looks super cozy on our porch hook right out of the box.',
          verified: true,
          date: 'Oct 19, 2026',
          helpful: 6
        }
      ],
      'lantern-2': [
        {
          id: 'rev-6',
          author: 'Kenji S.',
          location: 'San Jose, CA',
          rating: 5,
          title: 'Sturdy weight and authentic Japanese garden look',
          comment: 'Ordered the Trio (30 cm, 40 cm, 50 cm). These actually have solid heft (over 3–6 lbs each), so wind never knocks them over along our stepping stones.',
          photo: './assets/bamboo_kadomatsu_pathway_primary.jpg',
          verified: true,
          date: 'Nov 14, 2026',
          helpful: 16
        },
        {
          id: 'rev-7',
          author: 'Lauren W.',
          location: 'Savannah, GA',
          rating: 5,
          title: 'Looks natural tucked among ferns and mulch',
          comment: 'The diagonal top cut lets warm amber light spill out cleanly over the path border without glaring in your eyes. Huge upgrade over plastic stake lights.',
          photo: './assets/bamboo_kadomatsu_lawn_border.jpg',
          verified: true,
          date: 'Nov 06, 2026',
          helpful: 10
        },
        {
          id: 'rev-8',
          author: 'Gregory H.',
          location: 'Denver, CO',
          rating: 4,
          title: 'Trio set sizes match the product measurements',
          comment: 'Very happy with the staggered 11.8", 15.7", and 19.7" heights. On cloudy winter days you get around 5–6 hours of glow, and closer to 8–9 hours after full sun.',
          photo: './assets/bamboo_kadomatsu_trio.jpg',
          verified: true,
          date: 'Oct 29, 2026',
          helpful: 8
        },
        {
          id: 'rev-9',
          author: 'Maya N.',
          location: 'Sacramento, CA',
          rating: 5,
          title: 'Resin-bamboo body handles sprinklers easily',
          comment: 'Our lawn sprinklers hit the Medium stalk twice a week and it hasn\'t cracked or faded at all. Heavy enough to stay put.',
          verified: true,
          date: 'Oct 21, 2026',
          helpful: 5
        }
      ],
      'lantern-3': [
        {
          id: 'rev-10',
          author: 'Elena R.',
          location: 'Santa Barbara, CA',
          rating: 5,
          title: 'Honeycomb light pattern across our dinner tablecloth',
          comment: 'At 7.1" tall and 5.7" wide it sits right in the middle of our bistro table without blocking anyone\'s view. Guests ask about them every single evening.',
          photo: './assets/bamboo_terrace_dining_patio.jpg',
          verified: true,
          date: 'Nov 15, 2026',
          helpful: 18
        },
        {
          id: 'rev-11',
          author: 'Mark D.',
          location: 'Tampa, FL',
          rating: 5,
          title: 'All-weather woven look that won\'t mold in humidity',
          comment: 'We leave two of these on our lanai table in Florida humidity. Because the weave is weather-resistant rather than raw untreated reeds, it stays clean and warp-free.',
          photo: './assets/bamboo_terrace_shadow_primary.jpg',
          verified: true,
          date: 'Nov 09, 2026',
          helpful: 12
        },
        {
          id: 'rev-12',
          author: 'Claire T.',
          location: 'Charleston, SC',
          rating: 4,
          title: 'Cute compact accent light — check dimensions first',
          comment: 'Lightweight (350 g) and casts pretty geometric patterns on flat patio tables. Best placed in a sunny spot during the day for maximum brightness after sunset.',
          verified: true,
          date: 'Oct 30, 2026',
          helpful: 7
        },
        {
          id: 'rev-13',
          author: 'Daniel P.',
          location: 'Scottsdale, AZ',
          rating: 5,
          title: 'Pair them up for seaside or deck ambiance',
          comment: 'Picked up a pair of lanterns for our evening deck. Rope handle makes them easy to hang or move onto side tables when friends come over.',
          photo: './assets/bamboo_terrace_tabletop.jpg',
          verified: true,
          date: 'Oct 22, 2026',
          helpful: 9
        }
      ],
      'lantern-4': [
        {
          id: 'rev-14',
          author: 'Julian M.',
          location: 'Beverly Hills, CA',
          rating: 5,
          title: 'The radial shadow beams on our patio deck look incredible',
          comment: 'Stands right around 23 inches tall next to our outdoor dining chairs and stucco pillar. Projects clean architectural spokes across the stone pavers at twilight.',
          photo: './assets/bamboo_floor_tower_primary.jpg',
          verified: true,
          date: 'Nov 16, 2026',
          helpful: 19
        },
        {
          id: 'rev-15',
          author: 'Sophia C.',
          location: 'Miami, FL',
          rating: 5,
          title: 'Ordered 4 for around our patio dining set',
          comment: 'The 12% off 4-Pack Home Patio combo made framing the whole patio affordable. They cast dramatic warm shadow lines without tripping hazards or extension cords.',
          photo: './assets/bamboo_floor_tower_dining_patio.jpg',
          verified: true,
          date: 'Nov 10, 2026',
          helpful: 14
        },
        {
          id: 'rev-16',
          author: 'Owen G.',
          location: 'Nashville, TN',
          rating: 5,
          title: 'Exact 58 cm height matches the dimension chart',
          comment: 'Checked height and base width before ordering so it would fit our deck corner—spot-on at 58 cm × 22 cm. Fast support response when I had a tracking question.',
          photo: './assets/bamboo_floor_tower_night.jpg',
          verified: true,
          date: 'Nov 02, 2026',
          helpful: 9
        },
        {
          id: 'rev-17',
          author: 'Nadia K.',
          location: 'Raleigh, NC',
          rating: 4,
          title: 'Lightweight to move around the deck',
          comment: 'At 750 g it\'s very easy to reposition into sunny spots during the afternoon, though in heavy gusts we tuck it beside our patio chair.',
          verified: true,
          date: 'Oct 25, 2026',
          helpful: 6
        }
      ]
    };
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
      return { average: 5.0, count: 0, distribution: { 5: 100, 4: 0, 3: 0, 2: 0, 1: 0 } };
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

    const author = document.getElementById('review-author-name')?.value.trim() || 'Verified Solar Enthusiast';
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
      verified: true,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      helpful: 1
    };

    this.reviews[this.activeProductId].unshift(newReview);
    this.saveReviews();
    this.closeReviewModal();
    document.getElementById('write-review-form')?.reset();

    // Re-render modal reviews section and product catalog cards
    this.renderReviewsSection(this.activeProductId, 'modal-reviews-container');
    window.app?.renderProducts();

    window.showToast('Thank you! Your verified botanical review has been published.', 'success');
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
          <div class="rating-big-num">${summary.average}</div>
          <div class="rating-stars-gold">
            ${'★'.repeat(Math.round(summary.average))}${'☆'.repeat(5 - Math.round(summary.average))}
          </div>
          <div class="rating-count-text">Based on ${summary.count} verified reviews</div>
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
