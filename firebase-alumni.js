import { addDoc, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { db, isConfigured } from './firebase-client.js';

const form = document.querySelector('[data-form-type="alumni"]');
if (!form) {
  throw new Error('Alumni registration form was not found.');
}

form.dataset.firebaseReady = 'true';
const status = form.querySelector('.form-status');
const submitButton = form.querySelector('button[type="submit"]');
const statusText = {
  en: {
    setup: 'Online registration is not configured yet. Please contact the school directly.',
    success: 'Thank you. Your details were submitted for review.',
    error: 'We could not submit your registration. Please try again later.'
  },
  kn: {
    setup: 'ಆನ್‌ಲೈನ್ ನೋಂದಣಿ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಶಾಲೆಯನ್ನು ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ.',
    success: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲನೆಗಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.',
    error: 'ನಿಮ್ಮ ನೋಂದಣಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
  }
};

const setStatus = (key) => {
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  status.textContent = statusText[language][key];
};

if (isConfigured) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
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
      setStatus('success');
    } catch (error) {
      console.error('Alumni registration could not be submitted.', error);
      setStatus('error');
    } finally {
      submitButton.disabled = false;
    }
  });
} else {
  form.dataset.firebaseReady = '';
}
