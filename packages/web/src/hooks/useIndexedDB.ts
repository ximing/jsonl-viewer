/**
 * Custom hook for IndexedDB operations
 * Provides reactive interface to database with loading states
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getAllFiles,
  getFile,
  saveFile,
  saveFiles,
  deleteFile,
  deleteFiles,
  clearAllFiles,
  getFileCount,
  getStorageEstimate,
  getTotalStorageSize,
  canStoreFile,
  getFilesSorted,
  StorageEstimate,
} from '../utils/db';
import { FileData } from '../types';

/**
 * Hook return type
 */
export interface UseIndexedDBReturn {
  // Data
  files: FileData[];
  storageEstimate: StorageEstimate | null;
  isLoading: boolean;
  error: string | null;

  // Operations
  loadFiles: () => Promise<void>;
  getFileById: (id: string) => Promise<FileData | undefined>;
  addFile: (file: FileData) => Promise<void>;
  addFiles: (files: FileData[]) => Promise<void>;
  updateFile: (id: string, updates: Partial<FileData>) => Promise<void>;
  removeFile: (id: string) => Promise<void>;
  removeFiles: (ids: string[]) => Promise<void>;
  clearAll: () => Promise<void>;
  refreshStorageEstimate: () => Promise<void>;
  checkStorageSpace: (fileSize: number) => Promise<{
    canStore: boolean;
    reason?: string;
  }>;
  getFilesSortedBy: (
    sortBy: 'name' | 'created' | 'updated',
    order?: 'asc' | 'desc'
  ) => Promise<FileData[]>;
}

/**
 * Custom hook for IndexedDB operations
 */
export function useIndexedDB(): UseIndexedDBReturn {
  const [files, setFiles] = useState<FileData[]>([]);
  const [storageEstimate, setStorageEstimate] = useState<StorageEstimate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load all files from database
   */
  const loadFiles = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const loadedFiles = await getAllFiles();
      setFiles(loadedFiles);
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load files';
      setError(errorMessage);
      console.error('Error loading files:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get a single file by ID
   */
  const getFileById = useCallback(async (id: string): Promise<FileData | undefined> => {
    try {
      return await getFile(id);
    } catch (err) {
      console.error('Error getting file:', err);
      throw err;
    }
  }, []);

  /**
   * Add a new file
   */
  const addFile = useCallback(async (file: FileData) => {
    setError(null);

    try {
      // Check storage capacity
      const storageCheck = await canStoreFile(file.size);
      if (!storageCheck.canStore) {
        throw new Error(storageCheck.reason);
      }

      await saveFile(file);
      setFiles((prev) => [...prev, file]);
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add file';
      setError(errorMessage);
      console.error('Error adding file:', err);
      throw err;
    }
  }, []);

  /**
   * Add multiple files
   */
  const addFiles = useCallback(async (newFiles: FileData[]) => {
    setError(null);

    try {
      // Check storage capacity for all files
      const totalSize = newFiles.reduce((sum, file) => sum + file.size, 0);
      const storageCheck = await canStoreFile(totalSize);
      if (!storageCheck.canStore) {
        throw new Error(storageCheck.reason);
      }

      await saveFiles(newFiles);
      setFiles((prev) => [...prev, ...newFiles]);
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add files';
      setError(errorMessage);
      console.error('Error adding files:', err);
      throw err;
    }
  }, []);

  /**
   * Update an existing file
   */
  const updateFile = useCallback(async (id: string, updates: Partial<FileData>) => {
    setError(null);

    try {
      const existingFile = await getFile(id);
      if (!existingFile) {
        throw new Error(`File with id ${id} not found`);
      }

      const updatedFile = {
        ...existingFile,
        ...updates,
        updatedAt: Date.now(),
      };

      await saveFile(updatedFile);
      setFiles((prev) => prev.map((f) => (f.id === id ? updatedFile : f)));
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update file';
      setError(errorMessage);
      console.error('Error updating file:', err);
      throw err;
    }
  }, []);

  /**
   * Remove a file
   */
  const removeFile = useCallback(async (id: string) => {
    setError(null);

    try {
      await deleteFile(id);
      setFiles((prev) => prev.filter((f) => f.id !== id));
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove file';
      setError(errorMessage);
      console.error('Error removing file:', err);
      throw err;
    }
  }, []);

  /**
   * Remove multiple files
   */
  const removeFiles = useCallback(async (ids: string[]) => {
    setError(null);

    try {
      await deleteFiles(ids);
      setFiles((prev) => prev.filter((f) => !ids.includes(f.id)));
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove files';
      setError(errorMessage);
      console.error('Error removing files:', err);
      throw err;
    }
  }, []);

  /**
   * Clear all files
   */
  const clearAll = useCallback(async () => {
    setError(null);

    try {
      await clearAllFiles();
      setFiles([]);
      await refreshStorageEstimate();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to clear all files';
      setError(errorMessage);
      console.error('Error clearing files:', err);
      throw err;
    }
  }, []);

  /**
   * Refresh storage estimate
   */
  const refreshStorageEstimate = useCallback(async () => {
    try {
      const estimate = await getStorageEstimate();
      setStorageEstimate(estimate);
    } catch (err) {
      console.error('Error refreshing storage estimate:', err);
    }
  }, []);

  /**
   * Check if there's enough storage space
   */
  const checkStorageSpace = useCallback(
    async (fileSize: number): Promise<{ canStore: boolean; reason?: string }> => {
      try {
        return await canStoreFile(fileSize);
      } catch (err) {
        console.error('Error checking storage space:', err);
        return {
          canStore: false,
          reason: 'Failed to check storage space',
        };
      }
    },
    []
  );

  /**
   * Get files sorted by criteria
   */
  const getFilesSortedBy = useCallback(
    async (sortBy: 'name' | 'created' | 'updated', order: 'asc' | 'desc' = 'desc') => {
      try {
        return await getFilesSorted(sortBy, order);
      } catch (err) {
        console.error('Error getting sorted files:', err);
        throw err;
      }
    },
    []
  );

  /**
   * Load files on mount
   */
  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return {
    files,
    storageEstimate,
    isLoading,
    error,
    loadFiles,
    getFileById,
    addFile,
    addFiles,
    updateFile,
    removeFile,
    removeFiles,
    clearAll,
    refreshStorageEstimate,
    checkStorageSpace,
    getFilesSortedBy,
  };
}
