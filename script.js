// ---- Persistence helpers ----
function loadUsers() {
  const stored = localStorage.getItem('orivus_users');
  try { return stored ? JSON.parse(stored) : []; }
  catch { return []; }
}
function saveUsers(arr) {
  localStorage.setItem('orivus_users', JSON.stringify(arr));
}

// ---- Ensure admin exists ----
const ADMIN = {
  email: "assbreakerzx@gmail.com",
  password: "omaramarvin1755",
  username: "Admin",
  country: "N/A",
  age: "N/A",
  role: "admin"
};

let users = loadUsers();
if (!users.find(u => u.email === ADMIN.email)) {
  users.push(ADMIN);
  saveUsers(users);
}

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
  // Initialize users online counter once DOM is ready
  initUserCount();
});

// ---- Inputs & UI refs ----
const cardNumberInput = document.getElementById('cardNumber');
const cardLogoDiv     = document.getElementById('cardLogo');
const cardError       = document.getElementById('cardError');
const expiryInput     = document.getElementById('expiryDate');

// ---- Card number formatting & brand logo ----
if (cardNumberInput) {
  cardNumberInput.addEventListener('input', e => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    e.target.value = value.length ? (value.match(/.{1,4}/g)?.join('-') || value) : '';

    // Simple brand detection
    if (value.startsWith('4')) {
      cardLogoDiv.innerHTML = '<img src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png" alt="Visa">';
    } else if (value.startsWith('5')) {
      cardLogoDiv.innerHTML = '<img src="https://upload.wikimedia.org/wikipedia/commons/0/04/Mastercard-logo.png" alt="Mastercard">';
    } else {
      cardLogoDiv.innerHTML = '';
    }
  });
}

// ---- Auto-format expiry date as MM/YY ----
if (expiryInput) {
  expiryInput.addEventListener('input', e => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length >= 2) {
      val = val.substring(0, 2) + "/" + val.substring(2, 4);
    }
    e.target.value = val;
  });
}

// ---- Subscribe: validate and save user, then show 10-min spinner ----
function validateAndSubscribe() {
  const spinner = document.getElementById('spinner');
  if (cardError) cardError.textContent = "";

  if (spinner) spinner.classList.remove('hidden');

  const rawCard = (cardNumberInput?.value || "").replace(/\D/g, '');
  if (rawCard.length < 15 || rawCard.length > 16) {
    if (cardError) cardError.textContent = "Card number must be 15 or 16 digits.";
    if (spinner) spinner.classList.add('hidden');
    return;
  }

  const expiry = (expiryInput?.value || "").trim();
  const expRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
  if (!expRegex.test(expiry)) {
    if (cardError) cardError.textContent = "Expiry date must be in MM/YY format.";
    if (spinner) spinner.classList.add('hidden');
    return;
  }
  const [monthStr, yearStr] = expiry.split("/");
  const month = parseInt(monthStr, 10);
  const year  = parseInt("20" + yearStr, 10);

  // Real card expiry: must not be in the past
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear  = now.getFullYear();
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    if (cardError) cardError.textContent = "Card has expired.";
    if (spinner) spinner.classList.add('hidden');
    return;
  }

  const email    = (document.getElementById('signupEmail')?.value || "").trim();
  const password = (document.getElementById('signupPassword')?.value || "").trim();
  const username = (document.getElementById('signupUsername')?.value || "").trim();
  const country  = (document.getElementById('signupCountry')?.value || "").trim();
  const age      = (document.getElementById('signupAge')?.value || "").trim();

  if (!email || !password || !username || !country || !age) {
    if (cardError) cardError.textContent = "Please fill in all signup fields.";
    if (spinner) spinner.classList.add('hidden');
    return;
  }

  users = loadUsers();
  const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    if (cardError) cardError.textContent = "An account with this email already exists.";
    const br = document.createElement("br");
    const loginBtn = document.createElement("button");
    loginBtn.textContent = "Login Instead";
    loginBtn.onclick = () => showLogin();
    cardError.appendChild(br);
    cardError.appendChild(loginBtn);
    if (spinner) spinner.classList.add('hidden');
    return;
  }

  const newUser = {
    email,
    password,
    username,
    country,
    age,
    cardNumber: rawCard,
    expiryDate: expiry,
    cvv: (document.getElementById('cvv')?.value || "").trim(),
    cardName: (document.getElementById('cardName')?.value || "").trim(),
    billingAddress: (document.getElementById('billingAddress')?.value || "").trim(),
    role: "member"
  };

  users.push(newUser);
  saveUsers(users);
  currentUser = newUser;

  setTimeout(() => {
    if (spinner) spinner.classList.add('hidden');
    goHome();
  }, 10 * 60 * 1000); // 10 minutes
}

// ---- Login ----
function login() {
  const email = (document.getElementById('loginEmail')?.value || "").trim();
  const password = (document.getElementById('loginPassword')?.value || "").trim();
  const loginError = document.getElementById('loginError');

  if (!email || !password) {
    if (loginError) loginError.textContent = "Please enter email and password.";
    return;
  }

  users = loadUsers();
  const foundUser = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

  if (foundUser) {
    if (loginError) loginError.textContent = "";
    currentUser = foundUser;
    if (foundUser.role === "admin") {
      goAdmin();
    } else {
      goHome();
    }
  } else {
    if (loginError) loginError.textContent = "Invalid email or password.";
  }
}

// ---- Admin: render full user profiles (unmasked) ----
function renderUserList() {
  const userListDiv = document.getElementById('userList');
  if (!userListDiv) return;
  userListDiv.innerHTML = "";

  const list = loadUsers();

  list.forEach(u => {
    userListDiv.innerHTML += `
      <div class="profile">
        <strong>${u.username || "(no name)"} </strong><br>
        Email: ${u.email}<br>
        Country: ${u.country || "N/A"}<br>
        Age: ${u.age || "N/A"}<br>
        Role: ${u.role}<br>
        Card Number: ${u.cardNumber || "N/A"}<br>
        Expiry: ${u.expiryDate || "N/A"}<br>
        CVV: ${u.cvv || "N/A"}<br>
        Card Name: ${u.cardName || "N/A"}<br>
        Billing Address: ${u.billingAddress || "N/A"}
      </div>`;
  });
}

// ---- Users online counter (random every 2 hours) ----
let userCount = 245364;
const userNumberSpan = document.getElementById('userNumber');

function updateUserCount() {
  // Randomly pick a number between 100 and 300,000 (inclusive)
  const min = 100;
  const max = 300000;
  userCount = Math.floor(Math.random() * (max - min + 1)) + min;

  if (userNumberSpan) {
    userNumberSpan.textContent = Number(userCount).toLocaleString();
  }
}

function initUserCount() {
  updateUserCount(); // set immediately on load
  // Update every 2 hours (7,200,000 ms)
  setInterval(updateUserCount, 2 * 60 * 60 * 1000);
}
