import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { SECURE_STORE_CHUNK_SIZE, splitIntoChunks } from "./chunking";

export { splitIntoChunks };

// Expo SecureStore enforces a ~2048-byte ceiling per item on Android/iOS; Supabase JWT sessions routinely exceed that.
const CHUNK_SIZE = SECURE_STORE_CHUNK_SIZE;
const CHUNK_SUFFIX = "__chunk_count";

function isSecureStoreUsable(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

function webMemoryFallback(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const memoryFallback = new Map<string, string>();

async function clearChunks(key: string): Promise<void> {
  const countRaw = await SecureStore.getItemAsync(`${key}${CHUNK_SUFFIX}`);
  const count = countRaw ? Number.parseInt(countRaw, 10) : 0;
  if (Number.isFinite(count) && count > 0) {
    await Promise.all(
      Array.from({ length: count }, (_, idx) => SecureStore.deleteItemAsync(`${key}__chunk_${idx}`)),
    );
  }
  await SecureStore.deleteItemAsync(`${key}${CHUNK_SUFFIX}`);
  await SecureStore.deleteItemAsync(key);
}

export const SecureStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    if (!isSecureStoreUsable()) {
      const store = webMemoryFallback();
      return store ? store.getItem(key) : memoryFallback.get(key) ?? null;
    }

    const countRaw = await SecureStore.getItemAsync(`${key}${CHUNK_SUFFIX}`);
    if (countRaw) {
      const count = Number.parseInt(countRaw, 10);
      if (Number.isFinite(count) && count > 0) {
        const parts = await Promise.all(
          Array.from({ length: count }, (_, idx) => SecureStore.getItemAsync(`${key}__chunk_${idx}`)),
        );
        if (parts.some((p) => p === null)) return null;
        return parts.join("");
      }
    }
    return SecureStore.getItemAsync(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    if (!isSecureStoreUsable()) {
      const store = webMemoryFallback();
      if (store) store.setItem(key, value);
      else memoryFallback.set(key, value);
      return;
    }

    await clearChunks(key);
    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return;
    }

    const chunks = splitIntoChunks(value, CHUNK_SIZE);
    await SecureStore.setItemAsync(`${key}${CHUNK_SUFFIX}`, String(chunks.length), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await Promise.all(
      chunks.map((chunk, idx) =>
        SecureStore.setItemAsync(`${key}__chunk_${idx}`, chunk, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
      ),
    );
  },

  async removeItem(key: string): Promise<void> {
    if (!isSecureStoreUsable()) {
      const store = webMemoryFallback();
      if (store) store.removeItem(key);
      else memoryFallback.delete(key);
      return;
    }
    await clearChunks(key);
  },
};
