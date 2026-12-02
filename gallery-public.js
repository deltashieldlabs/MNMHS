const galleryContainers = Array.from(document.querySelectorAll('[data-gallery-images]'));
const featuredContainer = document.querySelector('[data-gallery-featured]');
const galleryEndpoint = '/.netlify/functions/gallery-images';

const setGalleryMessage = (container, state) => {
  const emptyMessage = container.querySelector('[data-gallery-empty]');
  const errorMessage = container.querySelector('[data-gallery-error]');
  if (emptyMessage) emptyMessage.hidden = state !== 'empty';
  if (errorMessage) errorMessage.hidden = state !== 'error';
};

const createGalleryImage = (image, index) => {
  const imageUrl = new URL(image.url, window.location.origin);
  if (imageUrl.origin !== window.location.origin) return null;

  const item = document.createElement('div');
  item.className = 'gallery-item';
  if (index % 5 === 0) item.classList.add('tall');
  if (index % 5 === 2) item.classList.add('wide');
  const element = document.createElement('img');
  element.src = imageUrl.href;
  const description = typeof image.alt === 'string' ? image.alt.trim() : '';
  element.alt = description;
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
    );
    const gridImages = featuredContainer ? validImages.slice(1) : validImages;
    galleryContainers.forEach((container) => {
      const limit = Number(container.dataset.galleryLimit);
      const selectedImages = Number.isFinite(limit) && limit > 0
        ? gridImages.slice(0, limit)
        : gridImages;
      setGalleryMessage(container, validImages.length ? null : 'empty');
      selectedImages.forEach((image, index) => {
        const item = createGalleryImage(image, index);
        if (item) container.append(item);
      });
    });

    if (featuredContainer && validImages.length) {
      const featuredImage = createGalleryImage(validImages[0], 0);
      if (featuredImage) {
        featuredImage.classList.remove('gallery-item', 'tall', 'wide');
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
