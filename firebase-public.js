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
const isUpdatesPage = section.hasAttribute('data-updates-page');
const updateLimit = Number(section.dataset.updatesLimit) || 0;
const messages = {
  en: {
    loading: 'Loading school updates…',
    empty: 'There are no published updates yet.',
    error: 'School updates are temporarily unavailable.',
    notConfigured: 'School updates are not available right now.',
    viewFile: 'View / download',
    upcoming: 'Upcoming',
    types: { announcement: 'Announcement', event: 'Event', result: 'Results' }
  },
  kn: {
    loading: 'ಶಾಲಾ ಮಾಹಿತಿಯನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…',
    empty: 'ಪ್ರಕಟಿತ ಮಾಹಿತಿ ಇನ್ನೂ ಇಲ್ಲ.',
    error: 'ಶಾಲಾ ಮಾಹಿತಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ.',
    notConfigured: 'ಶಾಲಾ ಮಾಹಿತಿ ಈಗ ಲಭ್ಯವಿಲ್ಲ.',
    viewFile: 'ವೀಕ್ಷಿಸಿ / ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    upcoming: 'ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮ',
    types: { announcement: 'ಪ್ರಕಟಣೆ', event: 'ಕಾರ್ಯಕ್ರಮ', result: 'ಫಲಿತಾಂಶಗಳು' }
  }
};

const getMessages = () => messages[document.documentElement.lang === 'kn' ? 'kn' : 'en'];

const isUpcomingEvent = (update) => {
  if (update.type !== 'event') {
    return false;
  }

  const bodyDate = typeof update.body === 'string'
    ? update.body.match(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})\b/i)?.[0]
    : '';
  const rawDate = (
    typeof update.eventDate === 'string' && update.eventDate.trim()
      ? update.eventDate
      : bodyDate || ''
  ).trim();
  if (!rawDate) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [year, month, day] = rawDate.split('-').map(Number);
    const eventDate = new Date(year, month - 1, day);
    return eventDate.getFullYear() === year
      && eventDate.getMonth() === month - 1
      && eventDate.getDate() === day
      && eventDate >= today;
  }

  const normalizedDate = rawDate
    .replace(/^on\s+/i, '')
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/gi, '$1')
    .replace(/[.,]/g, '')
    .trim();
  const eventDate = new Date(normalizedDate);
  return !Number.isNaN(eventDate.getTime()) && eventDate >= today;
};

const setStatus = (key) => {
  status.textContent = getMessages()[key];
  status.hidden = false;
};

if (!isConfigured) {
  if (isUpdatesPage) {
    setStatus('notConfigured');
  } else {
    section.hidden = true;
  }
} else {
  section.hidden = false;
  setStatus('loading');

  try {
    const updatesQuery = query(
      collection(db, 'siteUpdates'),
      where('status', '==', 'published')
    );
    const snapshot = await getDocs(updatesQuery);
    let updates = snapshot.docs
      .map((document) => ({ id: document.id, ...document.data() }))
      .sort((left, right) => (right.createdAt?.toMillis() || 0) - (left.createdAt?.toMillis() || 0));
    if (updateLimit) updates = updates.slice(0, updateLimit);

    list.replaceChildren();
    updates.forEach((update) => {
      const card = document.createElement('article');
      card.className = `school-update-card update-card school-update-card--${update.type}`;
      const upcoming = isUpcomingEvent(update);
      if (upcoming) card.classList.add('is-upcoming');

      const type = document.createElement('span');
      type.className = 'school-update-type';
      type.textContent = getMessages().types[update.type] || getMessages().types.announcement;

      const title = document.createElement('h3');
      title.textContent = update.title;

      const content = document.createElement('div');
      content.className = 'school-update-content';

      const titleRow = document.createElement('div');
      titleRow.className = 'school-update-title-row';
      titleRow.append(title);

      const fileActions = document.createElement('div');
      fileActions.className = 'school-update-files';

      const heading = document.createElement('div');
      heading.className = 'school-update-heading';
      const icon = document.createElement('span');
      icon.className = 'school-update-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = update.type === 'event' ? '●' : update.type === 'result' ? '✓' : '!';
      heading.append(icon, type);
      if (upcoming) {
        const badge = document.createElement('span');
        badge.className = 'school-update-upcoming';
        badge.textContent = getMessages().upcoming;
        heading.append(badge);
      }

      const body = document.createElement('p');
      body.className = 'school-update-body';
      body.textContent = update.body;

      if (update.type === 'result') {
        const attachments = Array.isArray(update.attachments) ? update.attachments : [];
        attachments.forEach((attachment) => {
          if (typeof attachment.key !== 'string'
            || !/^results\/[0-9a-f-]{36}$/.test(attachment.key)
            || typeof attachment.name !== 'string') return;

          const fileLink = document.createElement('a');
          fileLink.className = 'btn btn-secondary school-update-pdf';
          fileLink.href = `/.netlify/functions/result-files?updateId=${encodeURIComponent(update.id)}&key=${encodeURIComponent(attachment.key)}`;
          fileLink.target = '_blank';
          fileLink.rel = 'noopener noreferrer';
          fileLink.textContent = `${getMessages().viewFile}: ${attachment.name}`;
          fileActions.append(fileLink);
        });
        if (!attachments.length && typeof update.pdfUrl === 'string') {
          try {
            const pdfUrl = new URL(update.pdfUrl);
            if (pdfUrl.protocol === 'https:') {
              const pdfLink = document.createElement('a');
              pdfLink.className = 'btn btn-secondary school-update-pdf';
              pdfLink.href = pdfUrl.href;
              pdfLink.target = '_blank';
              pdfLink.rel = 'noopener noreferrer';
              pdfLink.textContent = getMessages().viewFile;
              fileActions.append(pdfLink);
            }
          } catch (error) {
            console.error('Legacy published result contains an invalid PDF link.', update.id);
          }
        }
      }
      if (fileActions.childElementCount) titleRow.append(fileActions);

      content.append(titleRow);
      if (update.eventDate) {
        const date = document.createElement('p');
        date.className = 'update-date';
        date.textContent = update.eventDate;
        content.append(date);
      }
      content.append(body);

      card.append(heading, content);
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
