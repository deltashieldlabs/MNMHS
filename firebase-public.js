import {
  collection,
  getDocs,
  query,
  where
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { db, isConfigured } from './firebase-client.js';

const section = document.querySelector('[data-public-updates]');
if (!section) {
  throw new Error('Public updates section was not found.');
}

const list = section.querySelector('[data-updates-list]');
const status = section.querySelector('[data-updates-status]');
const messages = {
  en: {
    loading: 'Loading school updates…',
    empty: 'There are no published updates yet.',
    error: 'School updates are temporarily unavailable.',
    types: { announcement: 'Announcement', event: 'Event', result: 'Result summary' }
  },
  kn: {
    loading: 'ಶಾಲಾ ಮಾಹಿತಿಯನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…',
    empty: 'ಪ್ರಕಟಿತ ಮಾಹಿತಿ ಇನ್ನೂ ಇಲ್ಲ.',
    error: 'ಶಾಲಾ ಮಾಹಿತಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ.',
    types: { announcement: 'ಪ್ರಕಟಣೆ', event: 'ಕಾರ್ಯಕ್ರಮ', result: 'ಫಲಿತಾಂಶ ಸಾರಾಂಶ' }
  }
};

const setStatus = (key) => {
  const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
  status.textContent = messages[language][key];
  status.hidden = false;
};

if (!isConfigured) {
  section.hidden = true;
} else {
  section.hidden = false;
  setStatus('loading');

  try {
    const updatesQuery = query(
      collection(db, 'siteUpdates'),
      where('status', '==', 'published')
    );
    const snapshot = await getDocs(updatesQuery);
    const updates = snapshot.docs
      .map((document) => ({ id: document.id, ...document.data() }))
      .sort((left, right) => (right.createdAt?.toMillis() || 0) - (left.createdAt?.toMillis() || 0))
      .slice(0, 12);

    list.replaceChildren();
    updates.forEach((update) => {
      const card = document.createElement('article');
      card.className = 'info-card update-card';

      const type = document.createElement('span');
      type.className = 'tag';
      const language = document.documentElement.lang === 'kn' ? 'kn' : 'en';
      type.textContent = messages[language].types[update.type] || messages[language].types.announcement;

      const title = document.createElement('h3');
      title.textContent = update.title;

      const body = document.createElement('p');
      body.textContent = update.body;

      card.append(type, title);
      if (update.eventDate) {
        const date = document.createElement('p');
        date.className = 'update-date';
        date.textContent = update.eventDate;
        card.append(date);
      }
      card.append(body);
      list.append(card);
    });

    if (updates.length) {
      status.hidden = true;
    } else {
      setStatus('empty');
    }
  } catch (error) {
    console.error('Published school updates could not be loaded.', error);
    list.replaceChildren();
    setStatus('error');
  }
}
