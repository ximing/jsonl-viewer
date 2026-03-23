/**
 * IndexedDB wrapper using idb library
 * Handles persistent storage of JSONL files
 */

import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { FileData } from '../types';

/**
 * Database schema definition
 */
interface JsonlViewerDB extends DBSchema {
  files: {
    key: string;
    value: FileData;
    indexes: {
      'by-name': string;
      'by-created': number;
      'by-updated': number;
    };
  };
}

/**
 * Database configuration
 */
const DB_NAME = 'jsonl-viewer';
const DB_VERSION = 1;
const STORE_NAME = 'files';

/**
 * Storage limits
 */
export const STORAGE_LIMITS = {
  MAX_FILES: 50,
  MAX_SIZE_BYTES: 100 * 1024 * 1024, // 100MB
  SINGLE_FILE_LIMIT: 50 * 1024 * 1024, // 50MB
  MAX_LINES: 10000,
  WARNING_THRESHOLD: 0.8, // Warn at 80% usage
};

/**
 * Storage estimate information
 */
export interface StorageEstimate {
  usage: number;
  quota: number;
  usagePercent: number;
  available: number;
  isNearLimit: boolean;
}

/**
 * Open database connection
 */
let dbInstance: IDBPDatabase<JsonlViewerDB> | null = null;

export async function openDatabase(): Promise<IDBPDatabase<JsonlViewerDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDB<JsonlViewerDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Create object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });

        // Create indexes
        store.createIndex('by-name', 'name');
        store.createIndex('by-created', 'createdAt');
        store.createIndex('by-updated', 'updatedAt');
      }
    },
    blocked() {
      console.warn('Database upgrade blocked by another tab');
    },
    blocking() {
      console.warn('This tab is blocking database upgrade');
    },
  });

  return dbInstance;
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Get all files from the database
 */
export async function getAllFiles(): Promise<FileData[]> {
  const db = await openDatabase();
  return db.getAll(STORE_NAME);
}

/**
 * Get a single file by ID
 */
export async function getFile(id: string): Promise<FileData | undefined> {
  const db = await openDatabase();
  return db.get(STORE_NAME, id);
}

/**
 * Save a file to the database
 */
export async function saveFile(file: FileData): Promise<void> {
  const db = await openDatabase();
  await db.put(STORE_NAME, file);
}

/**
 * Save multiple files to the database
 */
export async function saveFiles(files: FileData[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, 'readwrite');

  await Promise.all([...files.map((file) => tx.store.put(file)), tx.done]);
}

/**
 * Delete a file from the database
 */
export async function deleteFile(id: string): Promise<void> {
  const db = await openDatabase();
  await db.delete(STORE_NAME, id);
}

/**
 * Delete multiple files from the database
 */
export async function deleteFiles(ids: string[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, 'readwrite');

  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
}

/**
 * Clear all files from the database
 */
export async function clearAllFiles(): Promise<void> {
  const db = await openDatabase();
  await db.clear(STORE_NAME);
}

/**
 * Get the count of files in the database
 */
export async function getFileCount(): Promise<number> {
  const db = await openDatabase();
  return db.count(STORE_NAME);
}

/**
 * Get storage quota estimate
 */
export async function getStorageEstimate(): Promise<StorageEstimate> {
  if (!navigator.storage || !navigator.storage.estimate) {
    // Return default values if API not available
    return {
      usage: 0,
      quota: STORAGE_LIMITS.MAX_SIZE_BYTES,
      usagePercent: 0,
      available: STORAGE_LIMITS.MAX_SIZE_BYTES,
      isNearLimit: false,
    };
  }

  const estimate = await navigator.storage.estimate();
  const usage = estimate.usage || 0;
  const quota = estimate.quota || STORAGE_LIMITS.MAX_SIZE_BYTES;
  const usagePercent = (usage / quota) * 100;
  const available = quota - usage;
  const isNearLimit = usagePercent >= STORAGE_LIMITS.WARNING_THRESHOLD * 100;

  return {
    usage,
    quota,
    usagePercent,
    available,
    isNearLimit,
  };
}

/**
 * Calculate total size of all stored files
 */
export async function getTotalStorageSize(): Promise<number> {
  const files = await getAllFiles();
  return files.reduce((total, file) => total + file.size, 0);
}

/**
 * Check if storage has enough space for a new file
 */
export async function canStoreFile(fileSize: number): Promise<{
  canStore: boolean;
  reason?: string;
}> {
  // Check file count limit
  const fileCount = await getFileCount();
  if (fileCount >= STORAGE_LIMITS.MAX_FILES) {
    return {
      canStore: false,
      reason: `Maximum file count reached (${STORAGE_LIMITS.MAX_FILES})`,
    };
  }

  // Check single file size limit
  if (fileSize > STORAGE_LIMITS.SINGLE_FILE_LIMIT) {
    return {
      canStore: false,
      reason: `File exceeds maximum size (${(STORAGE_LIMITS.SINGLE_FILE_LIMIT / 1024 / 1024).toFixed(0)}MB)`,
    };
  }

  // Check total storage limit
  const totalSize = await getTotalStorageSize();
  if (totalSize + fileSize > STORAGE_LIMITS.MAX_SIZE_BYTES) {
    return {
      canStore: false,
      reason: `Total storage limit exceeded (${(STORAGE_LIMITS.MAX_SIZE_BYTES / 1024 / 1024).toFixed(0)}MB)`,
    };
  }

  // Check browser storage quota
  const estimate = await getStorageEstimate();
  if (fileSize > estimate.available) {
    return {
      canStore: false,
      reason: 'Insufficient browser storage available',
    };
  }

  return { canStore: true };
}

/**
 * Get files sorted by a specific criteria
 */
export async function getFilesSorted(
  sortBy: 'name' | 'created' | 'updated',
  order: 'asc' | 'desc' = 'desc'
): Promise<FileData[]> {
  const db = await openDatabase();
  const indexName =
    sortBy === 'name' ? 'by-name' : sortBy === 'created' ? 'by-created' : 'by-updated';
  const direction: IDBCursorDirection = order === 'asc' ? 'next' : 'prev';

  const tx = db.transaction(STORE_NAME, 'readonly');
  const index = tx.store.index(indexName);
  const cursor = await index.openCursor(null, direction);
  const results: FileData[] = [];

  if (cursor) {
    for await (const c of tx.store.index(indexName).iterate(null, direction)) {
      results.push(c.value);
    }
  }

  return results;
}
