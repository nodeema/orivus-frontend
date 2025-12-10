// ---- Backend API base URL ----
const API_BASE = "https://orivus-backend.onrender.com";

let currentUser = null;

// ---- Page navigation ----
function showPage(id, push = true) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.add('hidden');
    p.classList.remove('active');
  });
  const page = document.getElementById(id);
  if (!page) return;
  page.classList.remove('hidden');
  page.classList.add('active');
  if (push) history.pushState({ page: id }, "", "#" + id);
}

window.onpopstate = e => { if (e.state && e.state.page) showPage(e.state.page, false); };

function showLogin()  { showPage('loginPage'); }
function showSignup() { showPage('signupPage'); }
function showCardPage(){ showPage('cardPage'); }
function goHome()     { showPage('homePage'); }
function goAdmin()    { showPage('adminPage'); renderUserList(); }

document.addEventListener("DOMContentLoaded", () => {
  const h = location.hash.replace("#", "");
  showPage(h || 'landingPage', false);
  initUserCount();
});

// ---- Card number formatting & brand logo ----
const cardNumberInput = document.getElementById('cardNumber');
const cardLogoDiv     = document.getElementById('cardLogo');
const cardError       = document.getElementById('cardError');
const expiryInput     = document.getElementById('expiryDate');

if (cardNumberInput) {
  cardNumberInput.addEventListener('input', e => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    e.target.value = value.length ? (value.match(/.{1,4}/g)?.join('-') || value) : '';

    if (value.startsWith('4')) {
      cardLogoDiv.innerHTML = '<img src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png" alt="Visa">';
    } else if (value.startsWith('5')) {
      cardLogoDiv.innerHTML = '<img src="https://upload.wikimedia.org/wikipedia/commons/0/04/Mastercard-logo.png" alt="Mastercard">';
    } else {
      cardLogoDiv.innerHTML = '';
    }
  });
}

// ---- Auto-format expiry date ----
if (expiryInput) {
  expiryInput.addEventListener('input', e => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length >= 2) {
      val = val.substring(0, 2) + "/" + val.substring(2, 4);
    }
    e.target.value = val;
  });
}

// ---- Signup ----
async function validateAndSubscribe() {
  const spinner = document.getElementById('spinner');
  if (cardError) cardError.textContent = "";
  if (spinner) spinner.classList.remove('hidden');

  const email    = (document.getElementById('signupEmail')?.value || "").trim();
  const password = (document.getElementById('signupPassword')?.value || "").trim();
  const username = (document.getElementById('signupUsername')?.value || "").trim();
  const country  = (document.getElementById('signupCountry')?.value || "").trim();
  const age      = (document.getElementById('signupAge')?.value || "").trim();

  try {
    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, username, country, age })
    });
    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      setTimeout(() => {
        if (spinner) spinner.classList.add('hidden');
        goHome();
      }, 10 * 60 * 1000);
    } else {
      cardError.textContent = data.message || "Signup failed.";
      if (spinner) spinner.classList.add('hidden');
    }
  } catch {
    cardError.textContent = "Error connecting to server.";
    if (spinner) spinner.classList.add('hidden');
  }
}

// ---- Login ----
async function login() {
  const email = (document.getElementById('loginEmail')?.value || "").trim();
  const password = (document.getElementById('loginPassword')?.value || "").trim();
  const loginError = document.getElementById('loginError');

  if (!email || !password) {
    loginError.textContent = "Please enter email and password.";
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (data.token) {
      currentUser = { email, role: data.role };
      if (data.role === "admin") {
        goAdmin();
      } else {
        goHome();
      }
    } else {
      loginError.textContent = data.message || "Invalid email or password.";
    }
  } catch {
    loginError.textContent = "Error connecting to server.";
  }
}

// ---- Admin: render user list ----
async function renderUserList() {
  const userListDiv = document.getElementById('userList');
  if (!userListDiv) return;
  userListDiv.innerHTML = "";

  try {
    const res = await fetch(`${API_BASE}/users`);
    const list = await res.json();

    list.forEach(u => {
      userListDiv.innerHTML += `
        <div class="profile">
          <strong>${u.username || "(no name)"} </strong><br>
          Email: ${u.email}<br>
          Country: ${u.country || "N/A"}<br>
          Age: ${u.age || "N/A"}<br>
          Role: ${u.role}
        </div>`;
    });
  } catch {
    userListDiv.textContent = "Error loading users.";
  }
}

// ---- Users online counter ----
let userCount = 245364;
const userNumberSpan = document.getElementById('userNumber');

function updateUserCount() {
  const min = 100;
  const max = 300000;
  userCount = Math.floor(Math.random() * (max - min + 1)) + min;
  if (userNumberSpan) {
    userNumberSpan.textContent = Number(userCount).toLocaleString();
  }
}

function initUserCount() {
  updateUserCount();
  setInterval(updateUserCount, 2 * 60 * 60 * 1000);
}


