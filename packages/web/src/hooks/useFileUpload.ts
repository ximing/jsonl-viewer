/**
 * Custom hook for file upload handling
 * Integrates validation, Worker parsing, and IndexedDB saving
 */

import { useState, useCallback } from 'react';
import { FileData, UploadProgress } from '../types';
import { useFileWorker } from './useFileWorker';
import { useIndexedDB } from './useIndexedDB';
import {
  validateJsonlFile,
  readFileAsText,
  createFileData,
  getUniqueName,
  generateUniqueId,
} from '../utils/file';

/**
 * Upload result for a single file
 */
export interface UploadResult {
  success: boolean;
  fileData?: FileData;
  error?: string;
}

/**
 * Hook return type
 */
export interface UseFileUploadReturn {
  uploadProgress: Map<string, UploadProgress>;
  isUploading: boolean;
  uploadFiles: (files: File[], existingFileNames: string[]) => Promise<UploadResult[]>;
  cancelUpload: (fileId: string) => void;
  clearProgress: () => void;
}

/**
 * Custom hook for file upload operations
 */
export function useFileUpload(): UseFileUploadReturn {
  const [uploadProgress, setUploadProgress] = useState<Map<string, UploadProgress>>(new Map());
  const [isUploading, setIsUploading] = useState(false);

  const { parseFile } = useFileWorker();
  const { addFile, checkStorageSpace } = useIndexedDB();

  /**
   * Update progress for a specific file
   */
  const updateProgress = useCallback((fileId: string, updates: Partial<UploadProgress>) => {
    setUploadProgress((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(fileId);

      if (current) {
        newMap.set(fileId, { ...current, ...updates });
      }

      return newMap;
    });
  }, []);

  /**
   * Upload multiple files
   */
  const uploadFiles = useCallback(
    async (files: File[], existingFileNames: string[]): Promise<UploadResult[]> => {
      if (files.length === 0) {
        return [];
      }

      setIsUploading(true);

      const results: UploadResult[] = [];
      const progressMap = new Map<string, UploadProgress>();

      // Initialize progress for all files
      files.forEach((file) => {
        const fileId = generateUniqueId();
        progressMap.set(fileId, {
          fileId,
          fileName: file.name,
          percent: 0,
          status: 'pending',
        });
      });

      setUploadProgress(progressMap);

      // Process files sequentially
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileId = Array.from(progressMap.keys())[i];

        try {
          // Validate file
          const validation = validateJsonlFile(file);
          if (!validation.valid) {
            updateProgress(fileId, {
              status: 'error',
              error: validation.error,
            });
            results.push({
              success: false,
              error: validation.error,
            });
            continue;
          }

          // Check storage space
          const storageCheck = await checkStorageSpace(file.size);
          if (!storageCheck.canStore) {
            updateProgress(fileId, {
              status: 'error',
              error: storageCheck.reason,
            });
            results.push({
              success: false,
              error: storageCheck.reason,
            });
            continue;
          }

          // Read file content
          updateProgress(fileId, {
            status: 'parsing',
            percent: 10,
          });

          const content = await readFileAsText(file);

          // Parse file using worker
          await new Promise<void>((resolve, reject) => {
            parseFile(fileId, content, {
              onProgress: (id, percent, parsedLines) => {
                updateProgress(id, {
                  percent: 10 + Math.floor(percent * 0.8), // 10% to 90%
                });
              },
              onComplete: async (result) => {
                try {
                  updateProgress(fileId, {
                    status: 'saving',
                    percent: 95,
                  });

                  // Create FileData object
                  const allExistingNames = [
                    ...existingFileNames,
                    ...results
                      .filter((r) => r.success && r.fileData)
                      .map((r) => r.fileData!.name),
                  ];

                  const fileData = createFileData(file, result.lines, allExistingNames);

                  // Save to IndexedDB
                  await addFile(fileData);

                  updateProgress(fileId, {
                    status: 'complete',
                    percent: 100,
                  });

                  results.push({
                    success: true,
                    fileData,
                  });

                  // Show warning if there were parse errors
                  if (result.errors.length > 0) {
                    console.warn(
                      `File ${file.name} had ${result.errors.length} parse errors:`,
                      result.errors
                    );
                  }

                  resolve();
                } catch (err) {
                  const errorMessage = err instanceof Error ? err.message : 'Failed to save file';
                  updateProgress(fileId, {
                    status: 'error',
                    error: errorMessage,
                  });
                  results.push({
                    success: false,
                    error: errorMessage,
                  });
                  reject(err);
                }
              },
              onError: (id, error) => {
                updateProgress(id, {
                  status: 'error',
                  error,
                });
                results.push({
                  success: false,
                  error,
                });
                reject(new Error(error));
              },
            });
          });
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown upload error';
          updateProgress(fileId, {
            status: 'error',
            error: errorMessage,
          });

          if (!results[i]) {
            results.push({
              success: false,
              error: errorMessage,
            });
          }
        }
      }

      setIsUploading(false);
      return results;
    },
    [parseFile, addFile, checkStorageSpace, updateProgress]
  );

  /**
   * Cancel an ongoing upload
   */
  const cancelUpload = useCallback((fileId: string) => {
    updateProgress(fileId, {
      status: 'error',
      error: 'Upload cancelled',
    });
  }, [updateProgress]);

  /**
   * Clear all progress
   */
  const clearProgress = useCallback(() => {
    setUploadProgress(new Map());
  }, []);

  return {
    uploadProgress,
    isUploading,
    uploadFiles,
    cancelUpload,
    clearProgress,
  };
}
