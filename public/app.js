const gateModal = document.getElementById('gateModal');
const storefront = document.getElementById('storefront');
const mobileForm = document.getElementById('mobileForm');
const mobileInput = document.getElementById('mobileInput');
const gateError = document.getElementById('gateError');
const closeModalBtn = document.getElementById('closeModalBtn');
const unlockBtn = document.getElementById('unlockBtn');
const sareeGrid = document.getElementById('sareeGrid');
const contactForm = document.getElementById('contactForm');
const contactStatus = document.getElementById('contactStatus');

const heroSlidesEl = document.getElementById('heroSlides');
const heroTitleEl = document.getElementById('heroTitle');
const heroSubtitleEl = document.getElementById('heroSubtitle');
const slideDotsEl = document.getElementById('slideDots');
const prevSlideBtn = document.getElementById('prevSlideBtn');
const nextSlideBtn = document.getElementById('nextSlideBtn');

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1400&q=85';

const SECOND_IMAGE =
  'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1400&q=85';

// Your own photos: public/images/banner-1.jpg ... banner-4.jpg
const HERO_SLIDES = [
  { title: 'Bridal Saree Collections', subtitle: 'Timeless elegance for every celebration.', image: '/images/hero-a.jpg', fallback: FALLBACK_IMAGE },
  { title: 'Ladies Dresses', subtitle: 'Stylish dresses for every occasion.', image: '/images/hero-b.jpg', fallback: FALLBACK_IMAGE },
  { title: 'Kanchi Pattu Silks', subtitle: 'Rich zari borders, woven for weddings.', image: '/images/hero-c.jpg', fallback: FALLBACK_IMAGE }
];

let currentSlide = 0;
let slideTimer = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function renderHeroSlider() {
  heroSlidesEl.innerHTML = HERO_SLIDES.map(
    (s) => `
      <div class="hero-slide">
        <img
          src="${escapeHtml(s.image)}"
          alt="${escapeHtml(s.title)}"
          loading="eager"
          onerror="this.onerror=null;this.src='${s.fallback}';"
        />
      </div>
    `
  ).join('');

  slideDotsEl.innerHTML = HERO_SLIDES.map(
    (_, idx) =>
      `<button class="slide-dot ${idx === 0 ? 'active' : ''}" type="button" data-idx="${idx}" aria-label="Slide ${idx + 1}"></button>`
  ).join('');

  slideDotsEl.querySelectorAll('.slide-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      goToSlide(Number(dot.dataset.idx));
      restartAutoSlide();
    });
  });

  updateSlideUI();
}

function updateSlideUI() {
  heroSlidesEl.style.transform = `translateX(-${currentSlide * 100}%)`;
  const active = HERO_SLIDES[currentSlide];
  heroTitleEl.textContent = active.title;
  heroSubtitleEl.textContent = active.subtitle;
  slideDotsEl.querySelectorAll('.slide-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === currentSlide);
  });
}

function goToSlide(index) {
  currentSlide = (index + HERO_SLIDES.length) % HERO_SLIDES.length;
  updateSlideUI();
}

function restartAutoSlide() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => goToSlide(currentSlide + 1), 3500);
}

prevSlideBtn.addEventListener('click', () => {
  goToSlide(currentSlide - 1);
  restartAutoSlide();
});

nextSlideBtn.addEventListener('click', () => {
  goToSlide(currentSlide + 1);
  restartAutoSlide();
});

function unlockSite() {
  gateModal.classList.add('hidden');
  storefront.classList.remove('blurred');
}

function lockSite() {
  gateModal.classList.remove('hidden');
  storefront.classList.add('blurred');
}

if (localStorage.getItem('kk_mobile_verified')) {
  unlockSite();
}

closeModalBtn.addEventListener('click', unlockSite);
unlockBtn.addEventListener('click', lockSite);

mobileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  gateError.textContent = '';

  const res = await fetch('/api/enter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile_number: mobileInput.value })
  });

  const data = await res.json();
  if (!res.ok) {
    gateError.textContent = data.error || 'Please enter a valid number.';
    return;
  }

  localStorage.setItem('kk_mobile_verified', data.mobile_number);
  unlockSite();
});

async function loadSarees(category = 'All') {
  try {
    const res = await fetch(`/api/sarees?category=${encodeURIComponent(category)}`);
    if (!res.ok) throw new Error('Failed to load sarees');
    const data = await res.json();
    sareeGrid.innerHTML = (data.sarees || [])
      .map(
        (s) => `
        <article class="card">
          <img
            src="${escapeHtml(s.image_url)}"
            alt="${escapeHtml(s.title)}"
            onerror="this.onerror=null;this.src='${escapeHtml(FALLBACK_IMAGE)}';"
          />
          <div class="card-body">
            <small>${escapeHtml(s.category)} &bull; ${escapeHtml(s.fabric)}</small>
            <h3>${escapeHtml(s.title)}</h3>
            <div class="price">&#8377;${Number(s.price || 0).toLocaleString('en-IN')}</div>
          </div>
        </article>
      `
      )
      .join('');
  } catch (err) {
    sareeGrid.innerHTML = '<p>Unable to load sarees right now.</p>';
  }
}

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    loadSarees(btn.dataset.cat);
  });
});

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  contactStatus.textContent = '';

  const res = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('cName').value,
      mobile_number: document.getElementById('cMobile').value,
      message: document.getElementById('cMessage').value
    })
  });

  const data = await res.json();
  if (!res.ok) {
    contactStatus.textContent = data.error || 'Submission failed.';
    return;
  }

  contactForm.reset();
  contactStatus.textContent = 'Enquiry received! Our team will contact you shortly.';
});

renderHeroSlider();
restartAutoSlide();
loadSarees();