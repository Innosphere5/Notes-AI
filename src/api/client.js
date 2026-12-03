import { NativeModules, Platform } from 'react-native';
import { File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

function resolveApiBaseUrl() {
  const configured = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

  // Extract Metro packager host IP in React Native dev mode (works on physical devices + simulators)
  const scriptUrl =
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL ||
    NativeModules?.SourceCode?.scriptURL ||
    '';
  const match = scriptUrl.match(/^https?:\/\/([^/:]+)/i);
  const metroHost = match?.[1] || null;

  if (configured && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)) {
    return configured;
  }

  if (metroHost && metroHost !== 'localhost' && metroHost !== '127.0.0.1') {
    return `http://${metroHost}:8080`;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:8080`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080';
  }

  return configured || 'http://localhost:8080';
}

const API_BASE_URL = resolveApiBaseUrl();

const DEVICE_ID_KEY = 'notedesk_device_id';
const DEVICE_SECRET_KEY = 'notedesk_device_secret';

// In-memory fallback when SecureStore is unavailable (e.g., web preview)
const memoryStore = {};

async function secureGet(key) {
  try {
    if (await SecureStore.isAvailableAsync()) {
      return await SecureStore.getItemAsync(key);
    }
  } catch {
    // ignore and use fallback
  }
  return memoryStore[key] ?? null;
}

async function secureSet(key, value) {
  memoryStore[key] = value;
  try {
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // ignore
  }
}

async function secureDelete(key) {
  delete memoryStore[key];
  try {
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.deleteItemAsync(key);
    }
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  constructor(code, message, status = 500, requestId = null, retryAfterS = null) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.retryAfterS = retryAfterS;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let cachedCredentials = null;
let registerPromise = null;

export async function getStoredDeviceCredentials() {
  if (cachedCredentials) return cachedCredentials;
  const deviceId = await secureGet(DEVICE_ID_KEY);
  const deviceSecret = await secureGet(DEVICE_SECRET_KEY);
  if (deviceId && deviceSecret) {
    cachedCredentials = { deviceId, deviceSecret };
    return cachedCredentials;
  }
  return null;
}

export async function ensureDeviceCredentials() {
  const existing = await getStoredDeviceCredentials();
  if (existing) return existing;

  if (!registerPromise) {
    registerPromise = (async () => {
      const data = await rawRequest('/v1/devices', {
        method: 'POST',
        skipAuth: true,
        retryable: true,
      });
      const creds = {
        deviceId: data.device_id,
        deviceSecret: data.device_secret,
      };
      cachedCredentials = creds;
      await secureSet(DEVICE_ID_KEY, creds.deviceId);
      await secureSet(DEVICE_SECRET_KEY, creds.deviceSecret);
      return creds;
    })().finally(() => {
      registerPromise = null;
    });
  }

  return registerPromise;
}

export async function clearStoredDeviceCredentials() {
  cachedCredentials = null;
  await secureDelete(DEVICE_ID_KEY);
  await secureDelete(DEVICE_SECRET_KEY);
}

async function rawRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    retryable = method === 'GET',
    maxRetries = 2,
  } = options;

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const creds = await ensureDeviceCredentials();
    finalHeaders.Authorization = `Device ${creds.deviceId}:${creds.deviceSecret}`;
  }

  const url = `${API_BASE_URL}${path}`;
  let lastNetworkErr = null;

  for (let attempt = 0; attempt <= (retryable ? maxRetries : 0); attempt += 1) {
    try {
      const response = await fetch(url, {
        method,
        headers: finalHeaders,
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
            ? body
            : JSON.stringify(body),
      });

      const text = await response.text();
      let json = null;
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
      }

      if (!response.ok) {
        const errPayload = json?.error;
        throw new ApiError(
          errPayload?.code || 'INTERNAL',
          errPayload?.message || `Request failed with status ${response.status}`,
          response.status,
          errPayload?.request_id || null,
          errPayload?.retry_after_s ?? null
        );
      }

      return json;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      lastNetworkErr = err;
      if (!retryable || attempt === maxRetries) {
        break;
      }
      await sleep(300 * Math.pow(2, attempt));
    }
  }

  throw new ApiError(
    'NETWORK_ERROR',
    lastNetworkErr?.message || 'Unable to reach NoteDesk server',
    0
  );
}

export function mapFrontendOptionsToApi(convertForm) {
  const densityMap = {
    full: 'full',
    summary: 'summary',
    qa: 'key_points',
    key_points: 'key_points',
  };
  return {
    handwriting: convertForm.handwriting || 'neat',
    paper: convertForm.paper || 'ruled',
    ink: convertForm.ink || 'blue',
    notes_style: densityMap[convertForm.density] || 'full',
    header: {
      subject: convertForm.subject || undefined,
      title: convertForm.topic || undefined,
      teacher: convertForm.teacher || undefined,
      class: convertForm.classSemester || undefined,
      date: convertForm.date || undefined,
    },
  };
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  ensureDevice: ensureDeviceCredentials,
  getStoredDevice: getStoredDeviceCredentials,

  async getQuota() {
    return rawRequest('/v1/devices/me/quota');
  },

  async deleteMyDeviceData() {
    const res = await rawRequest('/v1/devices/me', { method: 'DELETE' });
    await clearStoredDeviceCredentials();
    return res;
  },

  async listTopics() {
    return rawRequest('/v1/topics');
  },

  async createTopic({ title, subject }) {
    return rawRequest('/v1/topics', {
      method: 'POST',
      body: { title, subject },
    });
  },

  async updateTopic(id, patch) {
    return rawRequest(`/v1/topics/${id}`, {
      method: 'PATCH',
      body: patch,
    });
  },

  async deleteTopic(id) {
    return rawRequest(`/v1/topics/${id}`, { method: 'DELETE' });
  },

  async signUploads({ count, content_type = 'image/jpeg' }) {
    return rawRequest('/v1/uploads/sign', {
      method: 'POST',
      body: { count, content_type },
    });
  },

  async uploadPhotoToSignedUrl(signedUrl, fileUri, contentType = 'image/jpeg') {
    let bodyBlob = null;
    if (Platform.OS !== 'web' && fileUri.startsWith('file://')) {
      try {
        bodyBlob = new File(fileUri);
      } catch {
        bodyBlob = null;
      }
    }
    if (!bodyBlob) {
      const localResp = await fetch(fileUri);
      bodyBlob = await localResp.blob();
    }
    const putResp = await fetch(signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: bodyBlob,
    });
    if (!putResp.ok) {
      throw new ApiError(
        'UPLOAD_FAILED',
        `Failed to upload photo (${putResp.status})`,
        putResp.status
      );
    }
  },

  async createNote(payload, idempotencyKey) {
    return rawRequest('/v1/notes', {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: payload,
      retryable: true,
    });
  },

  async listNotes({ topicId, cursor, limit = 20 } = {}) {
    const params = new URLSearchParams();
    if (topicId) params.set('topic_id', topicId);
    if (cursor) params.set('cursor', cursor);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    return rawRequest(`/v1/notes${qs ? `?${qs}` : ''}`);
  },

  async getNote(noteId) {
    return rawRequest(`/v1/notes/${noteId}`);
  },

  async patchNoteContent(noteId, { base_version, title, blocks }) {
    return rawRequest(`/v1/notes/${noteId}/content`, {
      method: 'PATCH',
      body: { base_version, title, blocks },
    });
  },

  async renderNote(noteId, { options }) {
    return rawRequest(`/v1/notes/${noteId}/render`, {
      method: 'POST',
      body: { options },
    });
  },

  async regenerateNote(noteId) {
    return rawRequest(`/v1/notes/${noteId}/regenerate`, {
      method: 'POST',
      body: {},
    });
  },

  async exportNote(noteId, format) {
    return rawRequest(`/v1/notes/${noteId}/exports`, {
      method: 'POST',
      body: { format },
    });
  },

  async getNotePreview(noteId, format = 'pdf') {
    return rawRequest(
      `/v1/notes/${noteId}/preview?format=${encodeURIComponent(format)}`
    );
  },

  async deleteNote(noteId) {
    return rawRequest(`/v1/notes/${noteId}`, {
      method: 'DELETE',
    });
  },
};
