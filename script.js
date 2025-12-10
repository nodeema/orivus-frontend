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

// ---- Signup ----
async function validateAndSubscribe() {
  const spinner = document.getElementById('spinner');
  const cardError = document.getElementById('cardError');
  if (spinner) spinner.classList.remove('hidden');
  if (cardError) cardError.textContent = "";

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

  try {
    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, username, country, age })
    });
    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      goHome();
    } else {
      cardError.textContent = data.message || "Signup failed.";
    }
  } catch (err) {
    cardError.textContent = "Error connecting to server.";
  } finally {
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
      loginError.textContent = "Invalid email or password.";
    }
  } catch (err) {
    loginError.textContent = "Error connecting to server.";
  }
}

// ---- Admin: render user list from backend ----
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
