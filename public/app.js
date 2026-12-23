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
  const res = await fetch(`/api/sarees?category=${encodeURIComponent(category)}`);
  const data = await res.json();
  sareeGrid.innerHTML = (data.sarees || [])
    .map(
      (s) => `
      <article class="card">
        <img src="${s.image_url}" alt="${s.title}" />
        <div class="card-body">
          <small>${s.category} • ${s.fabric}</small>
          <h3>${s.title}</h3>
          <div class="price">₹${Number(s.price).toLocaleString('en-IN')}</div>
        </div>
      </article>
    `
    )
    .join('');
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
  contactStatus.textContent = 'Enquiry received! Maa team meeku call chestundi.';
});

loadSarees();