import { getAccessToken } from '../auth/authStorage.js';

export const defaultEffects = { background: 'none' };
const preferenceKey = (userId) => `classroom-camera-effects:${userId}`;

export function getEffectsUserId() {
  try {
    const payload = getAccessToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { userId } = JSON.parse(atob(payload));
    return typeof userId === 'string' ? userId : null;
  } catch {
    return null;
  }
}

export function loadEffects(userId) {
  try {
    if (!userId) return defaultEffects;
    const saved = JSON.parse(localStorage.getItem(preferenceKey(userId)));
    return { background: saved?.background ?? defaultEffects.background };
  } catch {
    return defaultEffects;
  }
}

export function saveEffects(userId, effects) {
  try {
    if (userId) localStorage.setItem(preferenceKey(userId), JSON.stringify(effects));
  } catch { /* Cài đặt vẫn hoạt động trong phiên hiện tại. */ }
}

export function customBackground(userId, image) {
  if (!userId || !globalThis.indexedDB) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('diichi-classroom-effects', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('backgrounds');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      try {
        const transaction = database.transaction('backgrounds', image ? 'readwrite' : 'readonly');
        const store = transaction.objectStore('backgrounds');
        const operation = image ? store.put(image, userId) : store.get(userId);
        transaction.oncomplete = () => {
          database.close();
          resolve(operation.result ?? null);
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error);
        };
      } catch (error) {
        database.close();
        reject(error);
      }
    };
  });
}

export async function decodeBackground(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
