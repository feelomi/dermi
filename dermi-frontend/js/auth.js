import { ApiClient, ApiError, NetworkError } from './api.js';
import { ENDPOINTS } from './config.js';
import { showFlex, hideFlex, show, hide } from './ui.js';

const authScreen    = document.getElementById('auth-screen');
const appScreen     = document.getElementById('app-screen');
const authEmail     = document.getElementById('auth-email');
const authPassword  = document.getElementById('auth-password');
const authError     = document.getElementById('auth-error');
const authErrorText = document.getElementById('auth-error-text');
const loginBtn      = document.getElementById('login-btn');
const registerBtn   = document.getElementById('register-btn');
const logoutBtn     = document.getElementById('logout-btn');

const api = new ApiClient();

let onLogin  = () => {};
let onLogout = () => {};

export function registerAuthCallbacks({ onLogin: l, onLogout: lo }) {
  onLogin  = l;
  onLogout = lo;
}

export function getToken() {
  return localStorage.getItem('access_token');
}

export function showApp() {
  hide(authScreen);
  show(appScreen);
  onLogin();
}

export function showAuthScreen() {
  hide(appScreen);
  show(authScreen);

  authEmail.value    = '';
  authPassword.value = '';
  
  hideAuthError();
}

function showAuthError(message) {
  authErrorText.textContent = message;

  showFlex(authError);
}

function hideAuthError() {
  hideFlex(authError);
}

function setAuthBusy(busy) {
  loginBtn.disabled    = busy;
  registerBtn.disabled = busy;

  loginBtn.classList.toggle('opacity-60', busy);
  registerBtn.classList.toggle('opacity-60', busy);
}

export async function login() {
  const email    = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) {
    showAuthError('Будь ласка, заповніть email та пароль.');
    return;
  }

  hideAuthError();
  setAuthBusy(true);

  try {
    const data = await api.postForm(ENDPOINTS.token, { username: email, password });
    
    localStorage.setItem('access_token', data.access_token);
    showApp();
  } catch (err) {
    if (err instanceof NetworkError) {
      showAuthError(err.message);
    } else if (err instanceof ApiError) {
      showAuthError(err.message || `Помилка входу (HTTP ${err.status}).`);
    } else {
      showAuthError('Невідома помилка.');
    }
  } finally {
    setAuthBusy(false);
  }
}

export async function register() {
  const email    = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) {
    showAuthError('Будь ласка, заповніть email та пароль.');
    return;
  }

  hideAuthError();
  setAuthBusy(true);

  try {
    await api.post(ENDPOINTS.register, { email, password });
    await login();
  } catch (err) {
    if (err instanceof NetworkError) {
      showAuthError(err.message);
    } else if (err instanceof ApiError) {
      showAuthError(err.message || `Помилка реєстрації (HTTP ${err.status}).`);
    } else {
      showAuthError('Невідома помилка.');
    }

    setAuthBusy(false);
  }
}

export function logout() {
  localStorage.removeItem('access_token');
  onLogout();
  showAuthScreen();
}

loginBtn.addEventListener('click', login);
registerBtn.addEventListener('click', register);
logoutBtn.addEventListener('click', logout);

[authEmail, authPassword].forEach(el => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); }));

export function initAuth() {
  if (getToken()) showApp(); else showAuthScreen();
}
