import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { auth, db, isConfigured } from './firebase-client.js';
import { createExcelWorkbook } from './excel-export.js';

const loginPanel = document.querySelector('[data-admin-login]');
const verificationPanel = document.querySelector('[data-admin-verification]');
const dashboard = document.querySelector('[data-admin-dashboard]');
const loginForm = document.querySelector('[data-admin-login-form]');
const resetPasswordButton = document.querySelector('[data-admin-reset-password]');
const contentForm = document.querySelector('[data-admin-content-form]');
const alumniList = document.querySelector('[data-admin-alumni-list]');
const eventList = document.querySelector('[data-admin-event-list]');
const adminTabs = Array.from(document.querySelectorAll('[data-admin-tab]'));
const adminTabPanels = Array.from(document.querySelectorAll('[data-admin-tab-panel]'));
const status = document.querySelector('[data-admin-status]');
const logoutButton = document.querySelector('[data-admin-logout]');
const sendVerificationButton = document.querySelector('[data-admin-send-verification]');
const checkVerificationButton = document.querySelector('[data-admin-check-verification]');
const verificationSignoutButton = document.querySelector('[data-admin-verification-signout]');
const cancelEditButton = document.querySelector('[data-admin-cancel-edit]');
const saveButton = contentForm.querySelector('[type="submit"]');
const resultFilesField = contentForm.querySelector('[data-result-files-field]');
const resultFilesInput = contentForm.elements.resultFiles;
const resultFilesList = contentForm.querySelector('[data-result-files-list]');
const galleryForm = document.querySelector('[data-admin-gallery-form]');
const galleryImageList = document.querySelector('[data-admin-gallery-list]');
const galleryImageInput = galleryForm.elements.image;
const galleryAltInput = galleryForm.elements.alt;
const galleryUploadButton = galleryForm.querySelector('[type="submit"]');
const maxResultFiles = 10;
const maxResultFileSize = 5 * 1024 * 1024;
const maxGalleryImageSize = 5 * 1024 * 1024;
const copy = {
  en: {
    setup: 'Firebase is not configured. Complete the free setup in FIREBASE_SETUP.md and firebase-config.js.',
    loginError: 'Sign-in failed. Check your account and try again.',
    loginInvalidCredentials: 'Sign-in failed. Check your account and try again.',
    loginProviderDisabled: 'Email/Password sign-in is disabled. Enable it in Firebase Console under Authentication → Sign-in method.',
    loginRateLimited: 'Too many sign-in attempts. Wait a while before trying again.',
    loginNetworkError: 'Could not reach Firebase. Check your internet connection and try again.',
    resetPasswordSent: 'If this email has a Firebase account, a password-reset link will be sent to its inbox.',
    resetPasswordError: 'Could not send the password-reset email. Check the email address and try again.',
    emailDomainError: 'This website domain is not authorized in Firebase. Add localhost under Authentication → Settings → Authorized domains, then retry.',
    emailRateLimited: 'Firebase temporarily blocked email requests. Wait a while before trying again.',
    emailProviderDisabled: 'Email/Password authentication is disabled in Firebase Console → Authentication → Sign-in method.',
    unverified: 'Verify your staff email before using the admin panel.',
    verificationSent: 'Verification email sent. Open the link in your inbox, then check your status here.',
    verificationPending: 'The email is not verified yet. Open the verification link and try again.',
    verificationError: 'Could not send or check email verification. Please try again.',
    loadError: 'Could not load records. Confirm this account is authorized in Firestore rules.',
    loadPermissionDenied: 'Firestore denied access. Publish the rules from firestore.rules in the same Firebase project used by this site.',
    emptyAlumni: 'No alumni registrations yet.',
    galleryNoImages: 'No gallery images uploaded yet.',
    galleryLoadError: 'Could not load gallery images.',
    galleryServiceUnavailable: 'Gallery service is unavailable on this server. Run with Netlify Functions using "npx netlify dev" or deploy this version to Netlify.',
    galleryUploadError: 'Could not upload this image.',
    galleryUploadSuccess: 'Image uploaded to the gallery.',
    galleryDeleteConfirm: 'Delete this image from the gallery?',
    galleryDeleteSuccess: 'Image deleted from the gallery.',
    galleryDeleteError: 'Could not delete this image.',
    galleryFileError: 'Choose a JPEG, PNG, or WebP image no larger than 5 MB.',
    galleryAltError: 'Add a short image description before uploading.',
    alumniTableLabel: 'Alumni registrations',
    alumniYearFilter: 'Filter by leaving year',
    alumniAllYears: 'All years',
    alumniYearNotProvided: 'Year not provided',
    alumniNoMatches: 'No alumni registrations match this year.',
    alumniExportExcel: 'Download Excel workbook',
    alumniExportPdf: 'Print / Save PDF',
    alumniExportPopupError: 'The print window was blocked. Allow pop-ups and try again.',
    alumniName: 'Name',
    alumniLeavingYear: 'Leaving year',
    alumniPhone: 'Phone no.',
    alumniEmail: 'Email',
    alumniCity: 'City',
    alumniProfession: 'Profession',
    alumniMessage: 'Message',
    alumniStatus: 'Status',
    alumniActions: 'Action',
    notProvided: '—',
    emptyEvents: 'No published events or results yet.',
    save: 'Save update',
    discardChanges: 'Discard unsaved changes and switch tabs?',
    saveError: 'Could not save this update.',
    requiredFieldsError: 'Enter a title and details before saving.',
    fileLimitError: 'A result can have up to 10 files, each no larger than 5 MB.',
    fileUploadError: 'Could not upload the result file. Check your connection and try again.',
    fileCleanupError: 'The update was saved, but one or more removed files could not be deleted.',
    resultFiles: 'Result files',
    removeFile: 'Remove',
    saveChanges: 'Save changes',
    saved: 'Update saved.',
    deleteConfirm: 'Delete this item permanently?',
    approve: 'Approve',
    delete: 'Delete',
    edit: 'Edit',
    types: { announcement: 'Announcement', event: 'Event', result: 'Results' },
    states: { pending: 'Pending', approved: 'Approved', draft: 'Draft', published: 'Published' }
  },
  kn: {
    setup: 'Firebase ಇನ್ನೂ ಹೊಂದಿಸಿಲ್ಲ. FIREBASE_SETUP.md ಮತ್ತು firebase-config.js ನಲ್ಲಿನ ಉಚಿತ ಸೆಟಪ್ ಪೂರ್ಣಗೊಳಿಸಿ.',
    loginError: 'ಪ್ರವೇಶ ವಿಫಲವಾಗಿದೆ. ಖಾತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    loginInvalidCredentials: 'ಪ್ರವೇಶ ವಿಫಲವಾಗಿದೆ. ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    loginProviderDisabled: 'ಇಮೇಲ್/ಪಾಸ್‌ವರ್ಡ್ ಪ್ರವೇಶ ನಿಷ್ಕ್ರಿಯವಾಗಿದೆ. Firebase Console → Authentication → Sign-in method ನಲ್ಲಿ ಅದನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ.',
    loginRateLimited: 'ಹಲವಾರು ಬಾರಿ ಪ್ರವೇಶಿಸಲು ಪ್ರಯತ್ನಿಸಲಾಗಿದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    loginNetworkError: 'Firebase ಅನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    resetPasswordSent: 'ಈ ಇಮೇಲ್‌ಗೆ Firebase ಖಾತೆ ಇದ್ದರೆ, ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಇನ್‌ಬಾಕ್ಸ್‌ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.',
    resetPasswordError: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಇಮೇಲ್ ಕಳುಹಿಸಲಾಗಲಿಲ್ಲ. ಇಮೇಲ್ ವಿಳಾಸ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    emailDomainError: 'ಈ ವೆಬ್‌ಸೈಟ್ ಡೊಮೇನ್‌ಗೆ Firebase ಅನುಮತಿ ನೀಡಿಲ್ಲ. Authentication → Settings → Authorized domains ನಲ್ಲಿ localhost ಸೇರಿಸಿ, ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    emailRateLimited: 'Firebase ತಾತ್ಕಾಲಿಕವಾಗಿ ಇಮೇಲ್ ವಿನಂತಿಗಳನ್ನು ತಡೆದಿದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    emailProviderDisabled: 'Firebase Console → Authentication → Sign-in method ನಲ್ಲಿ Email/Password ದೃಢೀಕರಣ ಸಕ್ರಿಯಗೊಳಿಸಿ.',
    unverified: 'ನಿರ್ವಹಣಾ ಫಲಕ ಬಳಸುವ ಮೊದಲು ಸಿಬ್ಬಂದಿ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿ.',
    verificationSent: 'ಪರಿಶೀಲನಾ ಇಮೇಲ್ ಕಳುಹಿಸಲಾಗಿದೆ. ಇನ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿರುವ ಲಿಂಕ್ ತೆರೆಯಿರಿ, ನಂತರ ಇಲ್ಲಿ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    verificationPending: 'ಇಮೇಲ್ ಇನ್ನೂ ಪರಿಶೀಲಿತವಾಗಿಲ್ಲ. ಪರಿಶೀಲನಾ ಲಿಂಕ್ ತೆರೆಯಿರಿ ಮತ್ತು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    verificationError: 'ಇಮೇಲ್ ಪರಿಶೀಲನೆ ಕಳುಹಿಸಲು ಅಥವಾ ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    loadError: 'ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗಲಿಲ್ಲ. Firestore ನಿಯಮಗಳಲ್ಲಿ ಈ ಖಾತೆಗೆ ಅನುಮತಿ ಇದೆಯೇ ಪರಿಶೀಲಿಸಿ.',
    loadPermissionDenied: 'Firestore ಪ್ರವೇಶವನ್ನು ನಿರಾಕರಿಸಿದೆ. ಈ ತಾಣ ಬಳಸುವ ಅದೇ Firebase ಪ್ರಾಜೆಕ್ಟ್‌ನಲ್ಲಿ firestore.rules ನಿಯಮಗಳನ್ನು ಪ್ರಕಟಿಸಿ.',
    emptyAlumni: 'ಹಳೆಯ ವಿದ್ಯಾರ್ಥಿಗಳ ನೋಂದಣಿಗಳು ಇನ್ನೂ ಇಲ್ಲ.',
    galleryNoImages: 'ಗ್ಯಾಲರಿಯಲ್ಲಿ ಇನ್ನೂ ಚಿತ್ರಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ.',
    galleryLoadError: 'ಗ್ಯಾಲರಿ ಚಿತ್ರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    galleryServiceUnavailable: 'ಈ ಸರ್ವರ್‌ನಲ್ಲಿ ಗ್ಯಾಲರಿ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. "npx netlify dev" ಬಳಸಿ Netlify Functions ಜೊತೆಗೆ ರನ್ ಮಾಡಿ ಅಥವಾ ಈ ಆವೃತ್ತಿಯನ್ನು Netlifyಗೆ ಪ್ರಕಟಿಸಿ.',
    galleryUploadError: 'ಈ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    galleryUploadSuccess: 'ಚಿತ್ರವನ್ನು ಗ್ಯಾಲರಿಗೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ.',
    galleryDeleteConfirm: 'ಈ ಚಿತ್ರವನ್ನು ಗ್ಯಾಲರಿಯಿಂದ ಅಳಿಸಬೇಕೇ?',
    galleryDeleteSuccess: 'ಚಿತ್ರವನ್ನು ಗ್ಯಾಲರಿಯಿಂದ ಅಳಿಸಲಾಗಿದೆ.',
    galleryDeleteError: 'ಈ ಚಿತ್ರವನ್ನು ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    galleryFileError: '5 MB ಮೀರದ JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    galleryAltError: 'ಅಪ್‌ಲೋಡ್ ಮಾಡುವ ಮೊದಲು ಚಿತ್ರದ ಚಿಕ್ಕ ವಿವರಣೆ ನೀಡಿ.',
    alumniTableLabel: 'ಹಳೆಯ ವಿದ್ಯಾರ್ಥಿಗಳ ನೋಂದಣಿಗಳು',
    alumniYearFilter: 'ಶಾಲೆ ಬಿಟ್ಟ ವರ್ಷದಂತೆ ವಿಂಗಡಿಸಿ',
    alumniAllYears: 'ಎಲ್ಲಾ ವರ್ಷಗಳು',
    alumniYearNotProvided: 'ವರ್ಷ ನೀಡಿಲ್ಲ',
    alumniNoMatches: 'ಈ ವರ್ಷಕ್ಕೆ ಹೊಂದುವ ಹಳೆಯ ವಿದ್ಯಾರ್ಥಿಗಳ ನೋಂದಣಿ ಇಲ್ಲ.',
    alumniExportExcel: 'Excel ಕಾರ್ಯಪುಸ್ತಕ ಡೌನ್‌ಲೋಡ್',
    alumniExportPdf: 'ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ',
    alumniExportPopupError: 'ಮುದ್ರಣ ವಿಂಡೋವನ್ನು ತೆರೆಯಲಾಗಲಿಲ್ಲ. ಪಾಪ್-ಅಪ್‌ಗಳಿಗೆ ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    alumniName: 'ಹೆಸರು',
    alumniLeavingYear: 'ಶಾಲೆ ಬಿಟ್ಟ ವರ್ಷ',
    alumniPhone: 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
    alumniEmail: 'ಇಮೇಲ್',
    alumniCity: 'ನಗರ',
    alumniProfession: 'ವೃತ್ತಿ',
    alumniMessage: 'ಸಂದೇಶ',
    alumniStatus: 'ಸ್ಥಿತಿ',
    alumniActions: 'ಕ್ರಿಯೆ',
    notProvided: '—',
    emptyEvents: 'ಪ್ರಕಟಿತ ಕಾರ್ಯಕ್ರಮಗಳು ಅಥವಾ ಫಲಿತಾಂಶಗಳು ಇನ್ನೂ ಇಲ್ಲ.',
    save: 'ಮಾಹಿತಿ ಉಳಿಸಿ',
    discardChanges: 'ಉಳಿಸದ ಬದಲಾವಣೆಗಳನ್ನು ತ್ಯಜಿಸಿ ಟ್ಯಾಬ್ ಬದಲಾಯಿಸಬೇಕೇ?',
    saveError: 'ಮಾಹಿತಿಯನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ.',
    requiredFieldsError: 'ಉಳಿಸುವ ಮೊದಲು ಶೀರ್ಷಿಕೆ ಮತ್ತು ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.',
    fileLimitError: 'ಒಂದು ಫಲಿತಾಂಶಕ್ಕೆ ಗರಿಷ್ಠ 10 ಫೈಲ್‌ಗಳು; ಪ್ರತಿ ಫೈಲ್ 5 MB ಮೀರಬಾರದು.',
    fileUploadError: 'ಫಲಿತಾಂಶದ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    fileCleanupError: 'ಮಾಹಿತಿ ಉಳಿಸಲಾಗಿದೆ, ಆದರೆ ತೆಗೆದ ಕೆಲವು ಫೈಲ್‌ಗಳನ್ನು ಅಳಿಸಲಾಗಲಿಲ್ಲ.',
    resultFiles: 'ಫಲಿತಾಂಶದ ಫೈಲ್‌ಗಳು',
    removeFile: 'ತೆಗೆದುಹಾಕಿ',
    saveChanges: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
    saved: 'ಮಾಹಿತಿ ಉಳಿಸಲಾಗಿದೆ.',
    deleteConfirm: 'ಈ ದಾಖಲೆಯನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಬೇಕೇ?',
    approve: 'ಅನುಮೋದಿಸಿ',
    delete: 'ಅಳಿಸಿ',
    edit: 'ತಿದ್ದುಪಡಿ',
    types: { announcement: 'ಪ್ರಕಟಣೆ', event: 'ಕಾರ್ಯಕ್ರಮ', result: 'ಫಲಿತಾಂಶಗಳು' },
    states: { pending: 'ಪರಿಶೀಲನೆ ಬಾಕಿ', approved: 'ಅನುಮೋದಿಸಲಾಗಿದೆ', draft: 'ಕರಡು', published: 'ಪ್ರಕಟಿಸಲಾಗಿದೆ' }
  }
};

const text = (key) => {
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  return copy[language][key];
};

const emailErrorMessages = {
  'auth/unauthorized-domain': 'emailDomainError',
  'auth/unauthorized-continue-uri': 'emailDomainError',
  'auth/invalid-continue-uri': 'emailDomainError',
  'auth/too-many-requests': 'emailRateLimited',
  'auth/operation-not-allowed': 'emailProviderDisabled',
  'auth/network-request-failed': 'loginNetworkError'
};

let statusTimeout;

const showStatus = (message, isError = false) => {
  window.clearTimeout(statusTimeout);
  status.textContent = message;
  status.classList.toggle('is-error', isError);
  status.classList.toggle('is-success', !isError);
  status.setAttribute('role', isError ? 'alert' : 'status');
  status.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  status.hidden = false;
  statusTimeout = window.setTimeout(() => {
    status.hidden = true;
  }, isError ? 7000 : 5000);
};

const showLoadError = (error) => {
  const errorCode = typeof error?.code === 'string' ? error.code : 'unknown';
  console.error('Admin records could not be loaded.', errorCode);
  const message = errorCode === 'permission-denied' ? text('loadPermissionDenied') : text('loadError');
  showStatus(`${message} (${errorCode})`, true);
};

const makeElement = (tag, className, value) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  return element;
};

const alumniStatusLabel = (status) => {
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  const normalizedStatus = status === 'reviewed' ? 'approved' : status;
  return copy[language].states[normalizedStatus] || normalizedStatus;
};

const renderAlumni = async () => {
  const snapshot = await getDocs(collection(db, 'alumniSubmissions'));
  const records = snapshot.docs
    .map((record) => ({ id: record.id, ...record.data() }))
    .sort((left, right) => (right.submittedAt?.toMillis() || 0) - (left.submittedAt?.toMillis() || 0));

  alumniList.replaceChildren();
  if (!records.length) {
    alumniList.append(makeElement('p', 'form-status', text('emptyAlumni')));
    return;
  }

  const table = makeElement('table', 'admin-table', '');
  table.setAttribute('aria-label', text('alumniTableLabel'));
  const tableHead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  [
    'alumniName',
    'alumniLeavingYear',
    'alumniPhone',
    'alumniEmail',
    'alumniCity',
    'alumniProfession',
    'alumniMessage',
    'alumniStatus',
    'alumniActions'
  ].forEach((key) => {
    const header = makeElement('th', '', text(key));
    header.scope = 'col';
    headerRow.append(header);
  });

  tableHead.append(headerRow);
  const tableBody = document.createElement('tbody');
  const toolbar = makeElement('div', 'admin-alumni-toolbar', '');
  const filterLabel = makeElement('label', 'admin-alumni-filter', text('alumniYearFilter'));
  const yearFilter = document.createElement('select');
  yearFilter.className = 'field';
  yearFilter.setAttribute('aria-label', text('alumniYearFilter'));
  const allYearsOption = makeElement('option', '', text('alumniAllYears'));
  allYearsOption.value = '';
  yearFilter.append(allYearsOption);

  const years = [...new Set(records
    .map((record) => String(record.schoolLeavingYear ?? '').trim())
    .filter(Boolean))]
    .sort((left, right) => Number(right) - Number(left) || right.localeCompare(left));
  years.forEach((year) => {
    const option = makeElement('option', '', year);
    option.value = year;
    yearFilter.append(option);
  });

  const hasMissingYear = records.some((record) => !String(record.schoolLeavingYear ?? '').trim());
  if (hasMissingYear) {
    const missingYearOption = makeElement('option', '', text('alumniYearNotProvided'));
    missingYearOption.value = '__missing__';
    yearFilter.append(missingYearOption);
  }
  filterLabel.append(yearFilter);

  const excelButton = makeElement('button', 'btn btn-secondary', text('alumniExportExcel'));
  excelButton.type = 'button';
  const pdfButton = makeElement('button', 'btn btn-secondary', text('alumniExportPdf'));
  pdfButton.type = 'button';
  const exportActions = makeElement('div', 'admin-alumni-export-actions', '');
  exportActions.append(excelButton, pdfButton);
  toolbar.append(filterLabel, exportActions);

  const valueCell = (value, className = '') => {
    const content = value || text('notProvided');
    const cell = makeElement('td', className, content);
    cell.title = content;
    return cell;
  };

  const alumniRows = records.map((record) => {
    const row = document.createElement('tr');
    row.dataset.leavingYear = String(record.schoolLeavingYear ?? '').trim() || '__missing__';
    const name = valueCell(record.name, 'admin-table-primary');
    const leavingYear = valueCell(record.schoolLeavingYear);
    const phone = valueCell(record.phone);
    const email = valueCell(record.email);
    const city = valueCell(record.city);
    const profession = valueCell(record.profession);
    const message = makeElement('td', 'admin-table-message', record.message || text('notProvided'));
    const state = makeElement('span', 'tag', alumniStatusLabel(record.status));
    const stateCell = document.createElement('td');
    stateCell.append(state);
    const actions = makeElement('div', 'admin-table-actions');
    if (record.status === 'pending') {
      const approveButton = makeElement('button', 'btn btn-secondary', text('approve'));
      approveButton.type = 'button';
      approveButton.addEventListener('click', async () => {
        try {
          await updateDoc(doc(db, 'alumniSubmissions', record.id), { status: 'approved' });
          await renderAlumni();
        } catch (error) {
          showLoadError(error);
        }
      });
      actions.append(approveButton);
    }

    const deleteButton = makeElement('button', 'btn btn-secondary', text('delete'));
    deleteButton.type = 'button';
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(text('deleteConfirm'))) return;
      try {
        await deleteDoc(doc(db, 'alumniSubmissions', record.id));
        await renderAlumni();
      } catch (error) {
        showLoadError(error);
      }
    });

    actions.append(deleteButton);
    const actionsCell = document.createElement('td');
    actionsCell.append(actions);
    row.append(name, leavingYear, phone, email, city, profession, message, stateCell, actionsCell);
    tableBody.append(row);
    return row;
  });

  const noMatchesRow = document.createElement('tr');
  const noMatchesCell = makeElement('td', 'admin-alumni-no-matches', text('alumniNoMatches'));
  noMatchesCell.colSpan = 9;
  noMatchesRow.append(noMatchesCell);
  noMatchesRow.hidden = true;
  tableBody.append(noMatchesRow);

  const filteredRecords = () => records.filter((record) => {
    const year = String(record.schoolLeavingYear ?? '').trim() || '__missing__';
    return !yearFilter.value || yearFilter.value === year;
  });

  const exportFields = [
    ['alumniName', (record) => record.name],
    ['alumniLeavingYear', (record) => record.schoolLeavingYear],
    ['alumniPhone', (record) => record.phone],
    ['alumniEmail', (record) => record.email],
    ['alumniCity', (record) => record.city],
    ['alumniProfession', (record) => record.profession],
    ['alumniMessage', (record) => record.message],
    ['alumniStatus', (record) => alumniStatusLabel(record.status)]
  ];

  const updateFilteredRows = () => {
    let visibleRows = 0;
    alumniRows.forEach((row) => {
      row.hidden = Boolean(yearFilter.value && row.dataset.leavingYear !== yearFilter.value);
      if (!row.hidden) visibleRows += 1;
    });
    noMatchesRow.hidden = visibleRows > 0;
    excelButton.disabled = visibleRows === 0;
    pdfButton.disabled = visibleRows === 0;
  };

  yearFilter.addEventListener('change', updateFilteredRows);
  excelButton.addEventListener('click', () => {
    const header = exportFields.map(([key]) => text(key));
    const sheetGroups = new Map();
    filteredRecords().forEach((record) => {
      const year = String(record.schoolLeavingYear ?? '').trim();
      const groupKey = year || '__missing__';
      if (!sheetGroups.has(groupKey)) {
        sheetGroups.set(groupKey, { key: groupKey, name: year || text('alumniYearNotProvided'), records: [] });
      }
      sheetGroups.get(groupKey).records.push(record);
    });

    const orderedGroups = [...sheetGroups.values()].sort((left, right) => {
      if (left.key === '__missing__') return 1;
      if (right.key === '__missing__') return -1;
      return Number(right.key) - Number(left.key) || right.key.localeCompare(left.key);
    });
    const workbookSheets = orderedGroups.map((group) => ({
      name: group.name,
      rows: [
        header,
        ...group.records.map((record) => exportFields.map(([, getValue]) => getValue(record) || text('notProvided')))
      ]
    }));
    const workbook = createExcelWorkbook(workbookSheets);
    const blob = new Blob([workbook], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const downloadUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    const yearSuffix = yearFilter.value === '__missing__'
      ? '-no-year'
      : yearFilter.value
        ? `-${yearFilter.value.replace(/[\\/:*?"<>|]/g, '-')}`
        : '';
    downloadLink.href = downloadUrl;
    downloadLink.download = `alumni-registrations${yearSuffix}.xlsx`;
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  });

  pdfButton.addEventListener('click', () => {
    const printWindow = window.open('');
    if (!printWindow) {
      showStatus(text('alumniExportPopupError'), true);
      return;
    }

    printWindow.opener = null;
    const printDocument = printWindow.document;
    const title = printDocument.createElement('title');
    const style = printDocument.createElement('style');
    const heading = printDocument.createElement('h1');
    const printTable = printDocument.createElement('table');
    const printHead = printDocument.createElement('thead');
    const printHeaderRow = printDocument.createElement('tr');
    const printBody = printDocument.createElement('tbody');
    const selectedRecords = filteredRecords();
    const filterLabel = yearFilter.selectedOptions[0].textContent;
    const printTitle = `${text('alumniTableLabel')} - ${filterLabel}`;

    title.textContent = printTitle;
    heading.textContent = printTitle;
    style.textContent = 'body{font:12px Arial,sans-serif;color:#172b3b;margin:24px}h1{font-size:20px;margin:0 0 16px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #9db1c3;padding:6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#e8f1f8}tr{break-inside:avoid}@page{size:landscape;margin:12mm}';

    exportFields.forEach(([key]) => {
      const cell = printDocument.createElement('th');
      cell.textContent = text(key);
      printHeaderRow.append(cell);
    });
    printHead.append(printHeaderRow);
    selectedRecords.forEach((record) => {
      const row = printDocument.createElement('tr');
      exportFields.forEach(([, getValue]) => {
        const cell = printDocument.createElement('td');
        cell.textContent = getValue(record) || text('notProvided');
        row.append(cell);
      });
      printBody.append(row);
    });
    printTable.append(printHead, printBody);
    printDocument.head.append(title, style);
    printDocument.body.append(heading, printTable);
    printWindow.focus();
    printWindow.print();
  });

  table.append(tableHead, tableBody);
  const tableWrap = makeElement('div', 'admin-table-wrap', '');
  tableWrap.append(table);
  alumniList.append(toolbar, tableWrap);
  updateFilteredRows();
};

let editingId = null;
let editingCreatedAt = null;
let editingAttachments = [];
let originalEditingAttachments = [];
let activeAdminTab = null;

const hasUnsavedContent = () => Boolean(
  editingId
  || contentForm.elements.title.value.trim()
  || contentForm.elements.body.value.trim()
  || contentForm.elements.eventDate.value
  || contentForm.elements.status.value !== 'draft'
  || resultFilesInput.files.length
);

const renderResultFiles = () => {
  resultFilesList.replaceChildren();
  editingAttachments.forEach((attachment) => {
    const item = makeElement('li', '', attachment.name);
    const removeButton = makeElement('button', 'btn btn-secondary', text('removeFile'));
    removeButton.type = 'button';
    removeButton.addEventListener('click', () => {
      editingAttachments = editingAttachments.filter((file) => file.key !== attachment.key);
      renderResultFiles();
    });
    item.append(removeButton);
    resultFilesList.append(item);
  });

  Array.from(resultFilesInput.files || []).forEach((file) => {
    resultFilesList.append(makeElement('li', 'admin-result-file-pending', file.name));
  });
};

const resetContentForm = () => {
  editingId = null;
  editingCreatedAt = null;
  editingAttachments = [];
  originalEditingAttachments = [];
  contentForm.reset();
  renderResultFiles();
  saveButton.dataset.i18n = 'admin.save';
  saveButton.textContent = text('save');
  cancelEditButton.hidden = true;
  updateResultFilesVisibility();
};

function updateResultFilesVisibility() {
  const isResult = contentForm.elements.type.value === 'result';
  resultFilesField.hidden = !isResult;
  if (!isResult) {
    resultFilesInput.value = '';
  }
  renderResultFiles();
}

const setActiveAdminTab = (name, focusTab = false) => {
  if (name === activeAdminTab) return true;
  if (hasUnsavedContent()) {
    if (!window.confirm(text('discardChanges'))) return false;
    resetContentForm();
  }

  activeAdminTab = name;
  adminTabs.forEach((tab) => {
    const isActive = tab.dataset.adminTab === name;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && focusTab) tab.focus();
  });
  adminTabPanels.forEach((panel) => {
    panel.hidden = panel.dataset.adminTabPanel !== name;
  });

  return true;
};

adminTabs.forEach((tab) => {
  tab.addEventListener('click', () => setActiveAdminTab(tab.dataset.adminTab));
  tab.addEventListener('keydown', (event) => {
    const currentIndex = adminTabs.indexOf(tab);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % adminTabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + adminTabs.length) % adminTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = adminTabs.length - 1;
    else return;
    event.preventDefault();
    setActiveAdminTab(adminTabs[nextIndex].dataset.adminTab, true);
  });
});

setActiveAdminTab('publish');

updateResultFilesVisibility();

const isAllowedResultFile = (file) => {
  const extension = file.name.match(/\.[^.]+$/)?.[0].toLowerCase();
  return ['.pdf', '.xls', '.xlsx'].includes(extension) && file.size > 0 && file.size <= maxResultFileSize;
};

const callResultFiles = async (method, body, file) => {
  const token = await auth.currentUser.getIdToken();
  const headers = { Authorization: `Bearer ${token}` };
  if (file) {
    headers['Content-Type'] = 'application/octet-stream';
    headers['X-File-Name'] = encodeURIComponent(file.name);
  } else if (body) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch('/.netlify/functions/result-files', {
    method,
    headers,
    body: file || (body ? JSON.stringify(body) : undefined)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || `Result file request failed with HTTP ${response.status}.`);
  }
  return response.status === 204 ? null : response.json();
};

const callGalleryImages = async (method, { file, alt, key } = {}) => {
  const token = await auth.currentUser.getIdToken();
  const headers = { Authorization: `Bearer ${token}` };
  let body;
  if (file) {
    headers['Content-Type'] = file.type || 'application/octet-stream';
    headers['X-File-Name'] = encodeURIComponent(file.name);
    headers['X-Image-Alt'] = encodeURIComponent(alt);
    body = file;
  } else if (key) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({ key });
  }

  const response = await fetch('/.netlify/functions/gallery-images', { method, headers, body });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if ([404, 501].includes(response.status)) {
      throw new Error(text('galleryServiceUnavailable'));
    }
    throw new Error(result.error || `Gallery image request failed with HTTP ${response.status}.`);
  }
  return result;
};

const renderGalleryAdmin = async () => {
  try {
    const { images } = await callGalleryImages('GET');
    galleryImageList.replaceChildren();
    if (!Array.isArray(images) || !images.length) {
      galleryImageList.append(makeElement('p', 'form-status', text('galleryNoImages')));
      return true;
    }

    images.forEach((image) => {
      const card = makeElement('article', 'admin-gallery-card');
      const preview = document.createElement('img');
      preview.src = image.url;
      preview.alt = image.alt || '';
      preview.loading = 'lazy';
      const description = makeElement('p', '', image.alt || text('notProvided'));
      const deleteButton = makeElement('button', 'btn btn-secondary', text('delete'));
      deleteButton.type = 'button';
      deleteButton.addEventListener('click', async () => {
        if (!window.confirm(text('galleryDeleteConfirm'))) return;
        deleteButton.disabled = true;
        try {
          await callGalleryImages('DELETE', { key: image.key });
          if (await renderGalleryAdmin()) showStatus(text('galleryDeleteSuccess'));
        } catch (error) {
          console.error('Gallery image could not be deleted.', error);
          showStatus(error.message || text('galleryDeleteError'), true);
          deleteButton.disabled = false;
        }
      });
      card.append(preview, description, deleteButton);
      galleryImageList.append(card);
    });
    return true;
  } catch (error) {
    console.error('Gallery images could not be loaded.', error);
    galleryImageList.replaceChildren(makeElement('p', 'form-status', text('galleryLoadError')));
    showStatus(text('galleryLoadError'), true);
    return false;
  }
};

const deleteResultFiles = async (attachments) => {
  await Promise.all(attachments.map((attachment) =>
    callResultFiles('DELETE', { key: attachment.key })
  ));
};

const renderUpdateList = (updates) => {
  const list = eventList;
  list.replaceChildren();
  if (!updates.length) {
    list.append(makeElement('p', 'form-status', text('emptyEvents')));
    return;
  }

  updates.forEach((update) => {
    const card = makeElement('article', 'admin-record-card');
    const locale = copy[document.documentElement.lang === 'kn' ? 'kn' : 'en'];
    const heading = makeElement('h3', '', update.title);
    const meta = makeElement(
      'p',
      '',
      `${locale.types[update.type] || update.type} · ${locale.states[update.status] || update.status}${update.eventDate ? ` · ${update.eventDate}` : ''}`
    );
    const body = makeElement('p', 'admin-record-message', update.body);
    const attachmentNames = Array.isArray(update.attachments)
      ? update.attachments.map((attachment) => attachment.name).filter((name) => typeof name === 'string')
      : [];
    if (attachmentNames.length) {
      card.append(makeElement('p', 'admin-record-attachments', `${locale.resultFiles}: ${attachmentNames.join(', ')}`));
    }
    const actions = makeElement('div', 'admin-record-actions');
    const editButton = makeElement('button', 'btn btn-secondary', text('edit'));
    editButton.type = 'button';
    editButton.addEventListener('click', () => {
      if (hasUnsavedContent() && !window.confirm(text('discardChanges'))) return;
      resetContentForm();
      setActiveAdminTab('publish');
      editingId = update.id;
      editingCreatedAt = update.createdAt;
      editingAttachments = Array.isArray(update.attachments) ? update.attachments.slice() : [];
      originalEditingAttachments = editingAttachments.slice();
      contentForm.elements.type.value = update.type;
      contentForm.elements.title.value = update.title;
      contentForm.elements.body.value = update.body;
      contentForm.elements.eventDate.value = update.eventDate;
      contentForm.elements.status.value = update.status;
      resultFilesInput.value = '';
      updateResultFilesVisibility();
      saveButton.dataset.i18n = 'admin.saveChanges';
      saveButton.textContent = text('saveChanges');
      cancelEditButton.hidden = false;
      contentForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    const deleteButton = makeElement('button', 'btn btn-secondary', text('delete'));
    deleteButton.type = 'button';
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(text('deleteConfirm'))) return;
      try {
        await deleteDoc(doc(db, 'siteUpdates', update.id));
        if (Array.isArray(update.attachments)) await deleteResultFiles(update.attachments);
        await renderUpdates();
      } catch (error) {
        console.error('School update could not be deleted.', error);
        showStatus(error.message.includes('Result file request failed')
          ? text('fileCleanupError')
          : text('loadError'), true);
      }
    });

    actions.append(editButton, deleteButton);
    card.append(heading, meta, body, actions);
    list.append(card);
  });
};

const renderUpdates = async () => {
  const snapshot = await getDocs(collection(db, 'siteUpdates'));
  const updates = snapshot.docs
    .map((record) => ({ id: record.id, ...record.data() }))
    .sort((left, right) => (right.createdAt?.toMillis() || 0) - (left.createdAt?.toMillis() || 0));

  renderUpdateList(updates.filter((update) =>
    update.status === 'published' && ['event', 'result'].includes(update.type)
  ));
};

if (!isConfigured) {
  loginPanel.hidden = false;
  verificationPanel.hidden = true;
  dashboard.hidden = true;
  loginForm.querySelector('button[type="submit"]').disabled = true;
  resetPasswordButton.disabled = true;
  galleryUploadButton.disabled = true;
  showStatus(text('setup'), true);
} else {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, formData.get('email'), formData.get('password'));
    } catch (error) {
      console.error('Admin sign-in failed.', error.code);
      const errorMessages = {
        'auth/invalid-credential': 'loginInvalidCredentials',
        'auth/user-not-found': 'loginInvalidCredentials',
        'auth/wrong-password': 'loginInvalidCredentials',
        'auth/operation-not-allowed': 'loginProviderDisabled',
        'auth/too-many-requests': 'loginRateLimited',
        'auth/network-request-failed': 'loginNetworkError'
      };
      showStatus(text(errorMessages[error.code] || 'loginError'), true);
    } finally {
      submitButton.disabled = false;
    }
  });

  resetPasswordButton.addEventListener('click', async () => {
    const email = loginForm.elements.email.value.trim();
    if (!email) {
      loginForm.elements.email.focus();
      showStatus(text('loginError'), true);
      return;
    }

    resetPasswordButton.disabled = true;
    try {
      await sendPasswordResetEmail(auth, email);
      showStatus(text('resetPasswordSent'));
    } catch (error) {
      console.error('Password reset email could not be sent.', error.code);
      showStatus(text(emailErrorMessages[error.code] || 'resetPasswordError'), true);
    } finally {
      resetPasswordButton.disabled = false;
    }
  });

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      loginPanel.hidden = false;
      verificationPanel.hidden = true;
      dashboard.hidden = true;
      status.hidden = true;
      return;
    }

    if (!user.emailVerified) {
      loginPanel.hidden = true;
      verificationPanel.hidden = false;
      dashboard.hidden = true;
      showStatus(text('unverified'), true);
      return;
    }

    loginPanel.hidden = true;
    verificationPanel.hidden = true;
    dashboard.hidden = false;
    try {
      await Promise.all([renderAlumni(), renderUpdates(), renderGalleryAdmin()]);
    } catch (error) {
      showLoadError(error);
    }
  });

  sendVerificationButton.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user || user.emailVerified) return;
    sendVerificationButton.disabled = true;
    try {
      await sendEmailVerification(user);
      showStatus(text('verificationSent'));
    } catch (error) {
      console.error('Verification email could not be sent.', error.code);
      showStatus(text(emailErrorMessages[error.code] || 'verificationError'), true);
    } finally {
      sendVerificationButton.disabled = false;
    }
  });

  checkVerificationButton.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) return;
    checkVerificationButton.disabled = true;
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        verificationPanel.hidden = true;
        dashboard.hidden = false;
        try {
          await Promise.all([renderAlumni(), renderUpdates(), renderGalleryAdmin()]);
        } catch (error) {
          showLoadError(error);
        }
      } else {
        showStatus(text('verificationPending'), true);
      }
    } catch (error) {
      console.error('Email verification status could not be checked.', error.code);
      showStatus(text('verificationError'), true);
    } finally {
      checkVerificationButton.disabled = false;
    }
  });

  verificationSignoutButton.addEventListener('click', async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Admin sign-out failed.', error.code);
      showStatus(text('loadError'), true);
    }
  });
}

galleryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = galleryImageInput.files[0];
  const alt = galleryAltInput.value.trim();
  if (!file || file.size <= 0 || file.size > maxGalleryImageSize) {
    showStatus(text('galleryFileError'), true);
    return;
  }
  if (!alt || alt.length > 200) {
    showStatus(text('galleryAltError'), true);
    galleryAltInput.focus();
    return;
  }
  if (!auth?.currentUser?.emailVerified) {
    showStatus(text('loadError'), true);
    return;
  }

  galleryUploadButton.disabled = true;
  try {
    await callGalleryImages('POST', { file, alt });
    galleryForm.reset();
    if (await renderGalleryAdmin()) showStatus(text('galleryUploadSuccess'));
  } catch (error) {
    console.error('Gallery image could not be uploaded.', error);
    showStatus(error.message || text('galleryUploadError'), true);
  } finally {
    galleryUploadButton.disabled = false;
  }
});

contentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saveButton.disabled) return;
  if (!auth?.currentUser?.emailVerified) {
    showStatus(text('loadError'), true);
    return;
  }

  const titleField = contentForm.elements.title;
  const bodyField = contentForm.elements.body;
  if (!titleField.value.trim() || !bodyField.value.trim()) {
    showStatus(text('requiredFieldsError'), true);
    (titleField.value.trim() ? bodyField : titleField).focus();
    return;
  }

  const selectedFiles = Array.from(resultFilesInput.files || []);
  if (selectedFiles.some((file) => !isAllowedResultFile(file))
    || editingAttachments.length + selectedFiles.length > maxResultFiles
    || (contentForm.elements.type.value !== 'result' && selectedFiles.length)) {
    showStatus(text('fileLimitError'), true);
    return;
  }

  const newlyUploaded = [];
  let saved = false;
  let uploadingFiles = false;
  const priorAttachments = editingId ? originalEditingAttachments.slice() : [];
  const data = {
    type: contentForm.elements.type.value,
    title: contentForm.elements.title.value.trim(),
    body: contentForm.elements.body.value.trim(),
    eventDate: contentForm.elements.eventDate.value,
    attachments: [],
    status: contentForm.elements.status.value,
    authorEmail: auth.currentUser.email,
    createdAt: editingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const formControlStates = Array.from(contentForm.elements, (control) => [control, control.disabled]);
  formControlStates.forEach(([control]) => {
    control.disabled = true;
  });

  try {
    uploadingFiles = selectedFiles.length > 0;
    for (const file of selectedFiles) {
      newlyUploaded.push(await callResultFiles('POST', null, file));
    }
    uploadingFiles = false;
    data.attachments = contentForm.elements.type.value === 'result'
      ? [...editingAttachments, ...newlyUploaded]
      : [];
    if (data.attachments.length > maxResultFiles) throw new Error('A result can have at most 10 files.');

    if (editingId) {
      await updateDoc(doc(db, 'siteUpdates', editingId), { ...data, pdfUrl: deleteField() });
    } else {
      await addDoc(collection(db, 'siteUpdates'), data);
    }
    saved = true;
    const removed = priorAttachments.filter((attachment) =>
      !data.attachments.some((file) => file.key === attachment.key)
    );
    resetContentForm();
    showStatus(text('saved'));
    try {
      await renderUpdates();
    } catch (error) {
      console.error('School update was saved, but the admin list could not be refreshed.', error);
      showStatus(text('loadError'), true);
    }
    if (removed.length) {
      try {
        await deleteResultFiles(removed);
      } catch (error) {
        console.error('Removed result files could not all be deleted.', error);
        showStatus(text('fileCleanupError'), true);
      }
    }
  } catch (error) {
    if (!saved) {
      try {
        await deleteResultFiles(newlyUploaded);
      } catch (cleanupError) {
        console.error('New result files could not be cleaned up after a failed save.', cleanupError);
      }
    }
    console.error('School update could not be saved.', error);
    showStatus(uploadingFiles
      ? text('fileUploadError')
      : text('saveError'), true);
  } finally {
    formControlStates.forEach(([control, wasDisabled]) => {
      control.disabled = wasDisabled;
    });
  }
});

cancelEditButton.addEventListener('click', resetContentForm);
contentForm.elements.type.addEventListener('change', updateResultFilesVisibility);
resultFilesInput.addEventListener('change', renderResultFiles);
logoutButton.addEventListener('click', async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Admin sign-out failed.', error);
    showStatus(text('loadError'), true);
  }
});
