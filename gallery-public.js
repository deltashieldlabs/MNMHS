const galleryContainers = Array.from(document.querySelectorAll('[data-gallery-images]'));
const featuredContainer = document.querySelector('[data-gallery-featured]');
const galleryEndpoint = '/.netlify/functions/gallery-images';
let galleryImages = [];
let currentImageIndex = -1;

const galleryControlLabels = () => document.documentElement.lang === 'kn'
  ? { close: 'ಚಿತ್ರವನ್ನು ಮುಚ್ಚಿ', previous: 'ಹಿಂದಿನ ಚಿತ್ರ', next: 'ಮುಂದಿನ ಚಿತ್ರ', viewer: 'ಗ್ಯಾಲರಿ ಚಿತ್ರ ವೀಕ್ಷಕ' }
  : { close: 'Close image', previous: 'Previous image', next: 'Next image', viewer: 'Gallery image viewer' };

const setGalleryMessage = (container, state) => {
  const emptyMessage = container.querySelector('[data-gallery-empty]');
  const errorMessage = container.querySelector('[data-gallery-error]');
  if (emptyMessage) emptyMessage.hidden = state !== 'empty';
  if (errorMessage) errorMessage.hidden = state !== 'error';
};

const createLightbox = () => {
  const dialog = document.createElement('dialog');
  dialog.className = 'gallery-lightbox';

  const makeButton = (className, label, content) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.setAttribute('aria-label', label);
    button.textContent = content;
    return button;
  };

  const closeButton = makeButton('gallery-lightbox-close', '', '×');
  const previousButton = makeButton('gallery-lightbox-control', '', '‹');
  const nextButton = makeButton('gallery-lightbox-control', '', '›');
  const figure = document.createElement('figure');
  const image = document.createElement('img');
  const caption = document.createElement('figcaption');
  image.decoding = 'async';
  figure.append(image, caption);
  dialog.append(closeButton, previousButton, figure, nextButton);
  document.body.append(dialog);

  const updateLabels = () => {
    const labels = galleryControlLabels();
    dialog.setAttribute('aria-label', labels.viewer);
    closeButton.setAttribute('aria-label', labels.close);
    previousButton.setAttribute('aria-label', labels.previous);
    nextButton.setAttribute('aria-label', labels.next);
  };

  const showImage = () => {
    const currentImage = galleryImages[currentImageIndex];
    if (!currentImage) return;
    const description = typeof currentImage.alt === 'string' ? currentImage.alt.trim() : '';
    image.src = new URL(currentImage.url, window.location.origin).href;
    image.alt = '';
    caption.textContent = description;
    previousButton.disabled = galleryImages.length < 2;
    nextButton.disabled = galleryImages.length < 2;
    updateLabels();
  };

  const openImage = (key) => {
    currentImageIndex = galleryImages.findIndex((galleryImage) => galleryImage.key === key);
    if (currentImageIndex < 0) return;
    showImage();
    dialog.showModal();
    closeButton.focus();
  };

  closeButton.addEventListener('click', () => dialog.close());
  previousButton.addEventListener('click', () => {
    currentImageIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
    showImage();
  });
  nextButton.addEventListener('click', () => {
    currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
    showImage();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    } else if (event.key === 'ArrowLeft' && galleryImages.length > 1) {
      event.preventDefault();
      previousButton.click();
    } else if (event.key === 'ArrowRight' && galleryImages.length > 1) {
      event.preventDefault();
      nextButton.click();
    }
  });

  return { dialog, openImage };
};

const lightbox = createLightbox();

const createGalleryImage = (image) => {
  const imageUrl = new URL(image.url, window.location.origin);
  if (imageUrl.origin !== window.location.origin) return null;

  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'gallery-item';
  item.addEventListener('click', () => lightbox.openImage(image.key));
  const element = document.createElement('img');
  element.src = imageUrl.href;
  const description = typeof image.alt === 'string' ? image.alt.trim() : '';
  element.alt = '';
  element.loading = 'lazy';
  element.decoding = 'async';
  item.append(element);
  if (description) {
    const caption = document.createElement('p');
    caption.className = 'gallery-caption';
    caption.textContent = description;
    item.append(caption);
  }
  return item;
};

const loadGallery = async () => {
  if (!galleryContainers.length && !featuredContainer) return;

  try {
    const response = await fetch(galleryEndpoint, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Gallery request failed with HTTP ${response.status}.`);
    const { images } = await response.json();
    if (!Array.isArray(images)) throw new Error('Gallery response did not contain an image list.');

    const validImages = images.filter((image) =>
      image && typeof image.url === 'string' && typeof image.key === 'string'
    ).filter((image) => new URL(image.url, window.location.origin).origin === window.location.origin);
    galleryImages = validImages;
    const gridImages = featuredContainer ? validImages.slice(1) : validImages;
    galleryContainers.forEach((container) => {
      const limit = Number(container.dataset.galleryLimit);
      const selectedImages = Number.isFinite(limit) && limit > 0
        ? gridImages.slice(0, limit)
        : gridImages;
      setGalleryMessage(container, validImages.length ? null : 'empty');
      selectedImages.forEach((image) => {
        const item = createGalleryImage(image);
        if (item) container.append(item);
      });
    });

    if (featuredContainer && validImages.length) {
      const featuredImage = createGalleryImage(validImages[0]);
      if (featuredImage) {
        featuredImage.classList.remove('gallery-item');
        featuredImage.classList.add('gallery-featured-image');
        featuredContainer.replaceChildren(featuredImage);
      }
    }
  } catch (error) {
    console.error('Gallery images could not be loaded.', error);
    galleryContainers.forEach((container) => setGalleryMessage(container, 'error'));
    if (featuredContainer) setGalleryMessage(featuredContainer, 'error');
  }
};

loadGallery();
