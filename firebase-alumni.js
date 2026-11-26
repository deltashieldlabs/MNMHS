import { addDoc, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { db, isConfigured } from './firebase-client.js';

const form = document.querySelector('[data-form-type="alumni"]');
if (!form) {
  throw new Error('Alumni registration form was not found.');
}

form.dataset.firebaseReady = 'true';
const toast = form.querySelector('[data-alumni-toast]');
const submitButton = form.querySelector('button[type="submit"]');
const phoneField = form.elements.phone;
const statusText = {
  en: {
    success: 'Thank you. Your details were submitted for review.',
    error: 'We could not submit your registration. Please try again later.'
  },
  kn: {
    success: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲನೆಗಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.',
    error: 'ನಿಮ್ಮ ನೋಂದಣಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
  }
};

let toastTimeout;

const validatePhone = () => {
  const phone = phoneField.value.trim();
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  const message = language === 'kn'
    ? 'ನಿಖರವಾಗಿ 10 ಅಂಕಿಗಳನ್ನು ನಮೂದಿಸಿ.'
    : 'Enter exactly 10 digits.';
  phoneField.setCustomValidity(phone && !/^[0-9]{10}$/.test(phone) ? message : '');
};

phoneField.addEventListener('input', validatePhone);

const setToast = (key) => {
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  toast.textContent = statusText[language][key];
  toast.hidden = false;
  toast.setAttribute('role', key === 'success' ? 'status' : 'alert');
  toast.setAttribute('aria-live', key === 'success' ? 'polite' : 'assertive');
  toast.classList.toggle('is-success', key === 'success');
  toast.classList.toggle('is-error', key !== 'success');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.hidden = true;
  }, 6000);
};

if (isConfigured) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    validatePhone();
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const year = Number(formData.get('year'));
    if (!Number.isInteger(year) || year < 1950 || year > 2099) {
      form.elements.year.setCustomValidity('Enter a valid school leaving year.');
      form.elements.year.reportValidity();
      form.elements.year.setCustomValidity('');
      return;
    }

    submitButton.disabled = true;
    try {
      await addDoc(collection(db, 'alumniSubmissions'), {
        name: String(formData.get('name') || '').trim(),
        schoolLeavingYear: year,
        phone: String(formData.get('phone') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        city: String(formData.get('city') || '').trim(),
        profession: String(formData.get('profession') || '').trim(),
        message: String(formData.get('message') || '').trim(),
        consent: formData.get('consent') === 'on',
        status: 'pending',
        submittedAt: serverTimestamp()
      });
      form.reset();
      setToast('success');
    } catch (error) {
      console.error('Alumni registration could not be submitted.', error);
      setToast('error');
    } finally {
      submitButton.disabled = false;
    }
  });
} else {
  form.dataset.firebaseReady = '';
}
