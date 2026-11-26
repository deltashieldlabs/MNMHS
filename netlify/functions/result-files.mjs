import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const store = () => getStore('mnm-result-files');
const maxFileSize = 5 * 1024 * 1024;
const allowedTypes = {
  '.pdf': { contentType: 'application/pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  '.xlsx': { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', signature: [0x50, 0x4b, 0x03, 0x04] },
  '.xls': { contentType: 'application/vnd.ms-excel', signature: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] }
};

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

const getConfig = () => {
  const { FIREBASE_WEB_API_KEY: apiKey, FIREBASE_PROJECT_ID: projectId } = process.env;
  if (!apiKey || !projectId) {
    throw new Error('FIREBASE_WEB_API_KEY and FIREBASE_PROJECT_ID must be configured for result file uploads.');
  }
  return { apiKey, projectId };
};

const verifyAdmin = async (request, apiKey) => {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return false;
  const referer = `${new URL(request.url).origin}/`;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: referer },
      body: JSON.stringify({ idToken: token })
    }
  );
  if (!response.ok) {
    if ([400, 401, 403].includes(response.status)) return false;
    throw new Error(`Firebase token verification failed with HTTP ${response.status}.`);
  }

  const { users = [] } = await response.json();
  return users.some((user) =>
    user.email === 'deltashieldlabs@gmail.com'
    && user.emailVerified === true
    && user.disabled !== true
  );
};

const getFileName = (request) => {
  let name;
  try {
    name = decodeURIComponent(request.headers.get('x-file-name') || '');
  } catch {
    return '';
  }

  return name
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 180);
};

const getFileType = (name, bytes) => {
  const extension = name.match(/\.[^.]+$/)?.[0].toLowerCase();
  const fileType = allowedTypes[extension];
  if (!fileType || fileType.signature.some((byte, index) => bytes[index] !== byte)) {
    return null;
  }
  return fileType;
};

const uploadFile = async (request) => {
  const { apiKey } = getConfig();
  if (!await verifyAdmin(request, apiKey)) {
    return jsonResponse({ error: 'Admin authentication required.' }, 401);
  }

  const declaredSize = Number(request.headers.get('content-length'));
  if (declaredSize > maxFileSize) {
    return jsonResponse({ error: 'Files must be 5 MB or smaller.' }, 413);
  }

  const name = getFileName(request);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > maxFileSize) {
    return jsonResponse({ error: 'Files must be between 1 byte and 5 MB.' }, 413);
  }

  const fileType = getFileType(name, new Uint8Array(bytes));
  if (!fileType) {
    return jsonResponse({ error: 'Upload a valid PDF, XLS, or XLSX file.' }, 415);
  }

  const key = `results/${randomUUID()}`;
  await store().set(key, bytes, {
    onlyIfNew: true,
    metadata: {
      fileName: name,
      contentType: fileType.contentType,
      size: bytes.byteLength
    }
  });

  return jsonResponse({
    key,
    name,
    size: bytes.byteLength,
    contentType: fileType.contentType
  }, 201);
};

const deleteFile = async (request) => {
  const { apiKey } = getConfig();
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
  if (typeof key !== 'string' || !/^results\/[0-9a-f-]{36}$/.test(key)) {
    return jsonResponse({ error: 'Invalid result file key.' }, 400);
  }

  await store().delete(key);
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
};

const getPublishedResult = async (projectId, apiKey, updateId, referer) => {
  const endpoint = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/siteUpdates/${encodeURIComponent(updateId)}`
  );
  endpoint.searchParams.set('key', apiKey);
  const response = await fetch(endpoint, { headers: { Referer: referer } });
  if (response.status === 404 || response.status === 403) return null;
  if (!response.ok) {
    throw new Error(`Published result lookup failed with HTTP ${response.status}.`);
  }

  const document = await response.json();
  const fields = document.fields || {};
  const value = (field) => fields[field]?.stringValue;
  if (value('type') !== 'result' || value('status') !== 'published') return null;

  const attachments = fields.attachments?.arrayValue?.values || [];
  return attachments.map((entry) => entry.mapValue?.fields || {});
};

const downloadFile = async (request, url) => {
  const updateId = url.searchParams.get('updateId') || '';
  const key = url.searchParams.get('key') || '';
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(updateId) || !/^results\/[0-9a-f-]{36}$/.test(key)) {
    return new Response('Not found.', { status: 404 });
  }

  const { apiKey, projectId } = getConfig();
  const attachments = await getPublishedResult(projectId, apiKey, updateId, `${new URL(request.url).origin}/`);
  const attachment = attachments?.find((fields) => fields.key?.stringValue === key);
  if (!attachment) return new Response('Not found.', { status: 404 });

  const entry = await store().getWithMetadata(key, { type: 'arrayBuffer' });
  if (!entry) return new Response('Not found.', { status: 404 });

  const { fileName, contentType } = entry.metadata;
  const safeName = String(fileName || 'result-file').replace(/[\r\n"]/g, '_');
  const disposition = contentType === 'application/pdf' ? 'inline' : 'attachment';
  return new Response(entry.data, {
    headers: {
      'Content-Type': allowedTypes[`.${safeName.split('.').pop().toLowerCase()}`]?.contentType || 'application/octet-stream',
      'Content-Disposition': `${disposition}; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    }
  });
};

export default async (request) => {
  try {
    const url = new URL(request.url);
    if (request.method === 'POST') return await uploadFile(request);
    if (request.method === 'DELETE') return await deleteFile(request);
    if (request.method === 'GET') return await downloadFile(request, url);
    return new Response('Method not allowed.', {
      status: 405,
      headers: { Allow: 'GET, POST, DELETE', 'Cache-Control': 'no-store' }
    });
  } catch (error) {
    console.error('Result file request failed.', error);
    return jsonResponse({ error: 'The result file request could not be completed.' }, 500);
  }
};
