import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth,
  verifyPasswordResetCode,
  confirmPasswordReset
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

/*
 * Keep this Firebase project configuration aligned with chatbot.js.
 * Firebase's password-reset email template must use this page as its
 * custom action URL (see deployment notes).
 */
const firebaseConfig = {
  apiKey: "AIzaSyBlWdrPTp4N3MyWOB3RKr73gbMneRwUQhI",
  authDomain: "kelvinet-helpdesk.firebaseapp.com",
  projectId: "kelvinet-helpdesk",
  storageBucket: "kelvinet-helpdesk.firebasestorage.app",
  messagingSenderId: "728810883020",
  appId: "1:728810883020:web:e1628c3d575932fde8bf69"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const params = new URLSearchParams(window.location.search);
const mode = params.get('mode');
const oobCode = params.get('oobCode');

const formView = document.getElementById('formView');
const invalidView = document.getElementById('invalidView');
const successView = document.getElementById('successView');
const form = document.getElementById('resetForm');
const passwordInput = document.getElementById('newPassword');
const confirmInput = document.getElementById('confirmPassword');
const submitButton = document.getElementById('submitBtn');
const statusBox = document.getElementById('status');

function showStatus(message, type = 'info') {
  statusBox.textContent = message;
  statusBox.className = `status show ${type}`;
}
function showInvalid(message) {
  formView.classList.add('hidden');
  successView.classList.add('hidden');
  invalidView.classList.remove('hidden');
  document.getElementById('invalidStatus').textContent = message;
}
function errorMessage(error) {
  const code = error?.code || '';
  if (code.includes('expired-action-code')) return 'This reset link has expired. Request a new password reset email.';
  if (code.includes('invalid-action-code')) return 'This reset link is invalid or has already been used. Request a new one.';
  if (code.includes('user-disabled')) return 'This account has been disabled. Contact your helpdesk administrator.';
  if (code.includes('user-not-found')) return 'The account associated with this reset link could not be found.';
  if (code.includes('weak-password')) return 'That password is too weak. Use at least 8 characters and try again.';
  if (code.includes('network-request-failed')) return 'A network error occurred. Check your connection and try again.';
  return 'We could not update your password. Please try again or request a new reset link.';
}

async function validateResetLink() {
  if (mode !== 'resetPassword' || !oobCode) {
    showInvalid('The reset link is incomplete or invalid. Return to sign in and request a new reset email.');
    return;
  }
  try {
    await verifyPasswordResetCode(auth, oobCode);
  } catch (error) {
    console.warn('[Kelvinet password reset] Reset code verification failed:', error?.code || 'unknown');
    showInvalid(errorMessage(error));
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const password = passwordInput.value;
  const confirmation = confirmInput.value;

  if (password.length < 8) {
    showStatus('Your password must contain at least 8 characters.', 'error');
    passwordInput.focus();
    return;
  }
  if (password !== confirmation) {
    showStatus('The passwords do not match. Check both fields and try again.', 'error');
    confirmInput.focus();
    return;
  }
  if (!oobCode || mode !== 'resetPassword') {
    showInvalid('This reset link is no longer valid. Request a new reset email.');
    return;
  }

  submitButton.disabled = true;
  submitButton.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Updating password…';
  showStatus('Updating your password securely…', 'info');

  try {
    await confirmPasswordReset(auth, oobCode, password);
    passwordInput.value = '';
    confirmInput.value = '';
    formView.classList.add('hidden');
    invalidView.classList.add('hidden');
    successView.classList.remove('hidden');
    // Never sign the user in here. They must return to the normal sign-in page.
    window.history.replaceState({}, document.title, window.location.pathname);
    window.setTimeout(() => { window.location.assign('/index.html'); }, 3500);
  } catch (error) {
    console.warn('[Kelvinet password reset] Password update failed:', error?.code || 'unknown');
    submitButton.disabled = false;
    submitButton.innerHTML = '<i class="fa-solid fa-lock"></i> Update password';
    showStatus(errorMessage(error), 'error');
    if (error?.code?.includes('expired-action-code') || error?.code?.includes('invalid-action-code')) {
      window.setTimeout(() => showInvalid(errorMessage(error)), 1400);
    }
  }
});

validateResetLink();
