import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { jsonResponse, verifyAdmin } from '../shared/admin-auth.mjs';

const store = () => getStore('mnm-gallery-images');
const maxImageSize = 5 * 1024 * 1024;
const imageContentTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const galleryKeyPattern = /^gallery\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getApiKey = () => {
  const { FIREBASE_WEB_API_KEY: apiKey } = process.env;
  if (!apiKey) throw new Error('FIREBASE_WEB_API_KEY must be configured for gallery image uploads.');
  return apiKey;
};

const getEncodedHeader = (request, name) => {
  try {
    return decodeURIComponent(request.headers.get(name) || '');
  } catch {
    return null;
  }
};

const getImageType = (bytes) => {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 8
    && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)
  ) return 'image/png';
  if (
    bytes.length >= 12
    && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) return 'image/webp';
  return null;
};

const listImages = async () => {
  const { blobs } = await store().list({ prefix: 'gallery/' });
  const images = await Promise.all(blobs.map(async ({ key }) => {
    const entry = await store().getMetadata(key);
    if (!entry || !imageContentTypes.has(entry.metadata.contentType)) return null;
    return {
      key,
      alt: entry.metadata.alt,
      uploadedAt: entry.metadata.uploadedAt,
      url: `/.netlify/functions/gallery-images?key=${encodeURIComponent(key)}`
    };
  }));
  return jsonResponse({
    images: images
      .filter(Boolean)
      .sort((left, right) => (Date.parse(right.uploadedAt) || 0) - (Date.parse(left.uploadedAt) || 0))
  });
};

const getImage = async (key) => {
  if (!galleryKeyPattern.test(key)) return new Response('Not found.', { status: 404 });
  const entry = await store().getWithMetadata(key, { type: 'arrayBuffer' });
  if (!entry || !imageContentTypes.has(entry.metadata.contentType)) {
    return new Response('Not found.', { status: 404 });
  }

  const fileName = String(entry.metadata.fileName || 'school-gallery-image').replace(/[\r\n"]/g, '_');
  return new Response(entry.data, {
    headers: {
      'Content-Type': entry.metadata.contentType,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=3600, immutable'
    }
  });
};

const uploadImage = async (request) => {
  const apiKey = getApiKey();
  if (!await verifyAdmin(request, apiKey)) {
    return jsonResponse({ error: 'Admin authentication required.' }, 401);
  }

  const declaredSize = Number(request.headers.get('content-length'));
  if (declaredSize > maxImageSize) {
    return jsonResponse({ error: 'Images must be 5 MB or smaller.' }, 413);
  }

  const alt = getEncodedHeader(request, 'x-image-alt')?.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!alt || alt.length > 200) {
    return jsonResponse({ error: 'Add an image description of up to 200 characters.' }, 400);
  }

  const encodedName = getEncodedHeader(request, 'x-file-name');
  if (encodedName === null) return jsonResponse({ error: 'Invalid image file name.' }, 400);
  const fileName = encodedName
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 180) || 'school-gallery-image';
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > maxImageSize) {
    return jsonResponse({ error: 'Images must be between 1 byte and 5 MB.' }, 413);
  }

  const contentType = getImageType(new Uint8Array(bytes));
  if (!contentType) {
    return jsonResponse({ error: 'Upload a valid JPEG, PNG, or WebP image.' }, 415);
  }

  const key = `gallery/${randomUUID()}`;
  await store().set(key, bytes, {
    onlyIfNew: true,
    metadata: {
      fileName,
      alt,
      contentType,
      size: bytes.byteLength,
      uploadedAt: new Date().toISOString()
    }
  });

  return jsonResponse({ key }, 201);
};

const deleteImage = async (request) => {
  const apiKey = getApiKey();
  if (!await verifyAdmin(request, apiKey)) {
    return jsonResponse({ error: 'Admin authentication required.' }, 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }
  const { key } = body || {};
  if (typeof key !== 'string' || !galleryKeyPattern.test(key)) {
    return jsonResponse({ error: 'Invalid gallery image key.' }, 400);
  }

  await store().delete(key);
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
};

export default async (request) => {
  try {
    const url = new URL(request.url);
    if (request.method === 'POST') return await uploadImage(request);
    if (request.method === 'DELETE') return await deleteImage(request);
    if (request.method === 'GET') {
      const key = url.searchParams.get('key');
      return key ? await getImage(key) : await listImages();
    }
    return new Response('Method not allowed.', {
      status: 405,
      headers: { Allow: 'GET, POST, DELETE', 'Cache-Control': 'no-store' }
    });
  } catch (error) {
    console.error('Gallery image request failed.', error);
    return jsonResponse({ error: 'The gallery image request could not be completed.' }, 500);
  }
};
