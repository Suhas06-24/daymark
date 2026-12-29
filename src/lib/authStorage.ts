import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { chunkUtf8 } from '../domain/secureStorage';

export interface AuthStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

interface ChunkMetadata {
  version: 1;
  count: number;
}

const META_SUFFIX = '.daymark.meta';
const chunkKey = (key: string, index: number) => `${key}.daymark.chunk.${index}`;
const metaKey = (key: string) => `${key}${META_SUFFIX}`;

function parseMetadata(raw: string | null): ChunkMetadata | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<ChunkMetadata>;
    return value.version === 1 && Number.isInteger(value.count) && (value.count ?? 0) > 0
      ? { version: 1, count: value.count as number }
      : null;
  } catch {
    return null;
  }
}

async function readMetadata(key: string): Promise<ChunkMetadata | null> {
  return parseMetadata(await SecureStore.getItemAsync(metaKey(key)));
}

async function deleteQuietly(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Cleanup is best-effort; the original storage error is more useful.
  }
}

const nativeStorage: AuthStorage = {
  async getItem(key) {
    const rawMetadata = await SecureStore.getItemAsync(metaKey(key));
    if (!rawMetadata) {
      // Read sessions written by the earlier foundation client. The next write
      // upgrades them to chunked storage.
      return SecureStore.getItemAsync(key);
    }
    const metadata = parseMetadata(rawMetadata);
    if (!metadata) {
      await nativeStorage.removeItem(key);
      return null;
    }
    const chunks = await Promise.all(
      Array.from({ length: metadata.count }, (_, index) => SecureStore.getItemAsync(chunkKey(key, index))),
    );
    if (chunks.some((chunk) => chunk === null)) {
      await nativeStorage.removeItem(key);
      return null;
    }
    return chunks.join('');
  },

  async setItem(key, value) {
    const previous = await readMetadata(key);
    const chunks = chunkUtf8(value);
    try {
      await Promise.all(chunks.map((chunk, index) => (
        SecureStore.setItemAsync(chunkKey(key, index), chunk)
      )));
      await SecureStore.setItemAsync(metaKey(key), JSON.stringify({ version: 1, count: chunks.length }));
      // Remove the unchunked legacy value only after the new value is durable.
      await deleteQuietly(key);
      if (previous) {
        await Promise.all(
          Array.from({ length: Math.max(0, previous.count - chunks.length) }, (_, index) => (
            deleteQuietly(chunkKey(key, chunks.length + index))
          )),
        );
      }
    } catch (error) {
      await nativeStorage.removeItem(key);
      throw error;
    }
  },

  async removeItem(key) {
    const metadata = await readMetadata(key);
    const removals: Promise<void>[] = [deleteQuietly(key), deleteQuietly(metaKey(key))];
    if (metadata) {
      for (let index = 0; index < metadata.count; index += 1) {
        removals.push(deleteQuietly(chunkKey(key, index)));
      }
    }
    await Promise.all(removals);
  },
};

const webStorage: AuthStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: async (key, value) => {
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key) => {
    await AsyncStorage.removeItem(key);
  },
};

export function createAuthStorage(): AuthStorage {
  return Platform.OS === 'web' ? webStorage : nativeStorage;
}
