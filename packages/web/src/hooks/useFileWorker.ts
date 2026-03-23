/**
 * Custom hook for managing Web Worker file parsing
 * Handles worker lifecycle, message passing, and progress tracking
 */

import { useRef, useCallback, useEffect } from 'react';
import { ParseRequest, WorkerMessage, UploadProgress } from '../types';

/**
 * Worker parsing result
 */
export interface ParseResult {
  fileId: string;
  lines: unknown[];
  errors: Array<{ line: number; error: string }>;
}

/**
 * Worker parsing callbacks
 */
export interface WorkerCallbacks {
  onProgress?: (fileId: string, percent: number, parsedLines: number) => void;
  onComplete?: (result: ParseResult) => void;
  onError?: (fileId: string, error: string) => void;
}

/**
 * Hook return type
 */
export interface UseFileWorkerReturn {
  isWorkerAvailable: boolean;
  parseFile: (fileId: string, content: string, callbacks: WorkerCallbacks) => void;
  terminateWorker: () => void;
}

/**
 * Threshold for using worker (files under this size are parsed in main thread)
 */
const WORKER_SIZE_THRESHOLD = 1000; // lines

/**
 * Custom hook for Web Worker file parsing
 */
export function useFileWorker(): UseFileWorkerReturn {
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef<Map<string, WorkerCallbacks>>(new Map());

  /**
   * Check if Web Worker is available
   */
  const isWorkerAvailable = typeof Worker !== 'undefined';

  /**
   * Initialize worker
   */
  const initializeWorker = useCallback(() => {
    if (!isWorkerAvailable || workerRef.current) {
      return;
    }

    try {
      // Create worker from the worker file
      workerRef.current = new Worker(
        new URL('../workers/jsonl-parser.worker.ts', import.meta.url),
        { type: 'module' }
      );

      // Set up message handler
      workerRef.current.onmessage = (event: MessageEvent<WorkerMessage>) => {
        const message = event.data;
        const callbacks = callbacksRef.current.get(message.fileId);

        if (!callbacks) {
          return;
        }

        switch (message.type) {
          case 'progress':
            callbacks.onProgress?.(message.fileId, message.percent, message.parsedLines);
            break;

          case 'complete':
            callbacks.onComplete?.({
              fileId: message.fileId,
              lines: message.lines,
              errors: message.errors,
            });
            // Clean up callbacks after completion
            callbacksRef.current.delete(message.fileId);
            break;

          case 'error':
            callbacks.onError?.(message.fileId, message.error);
            // Clean up callbacks after error
            callbacksRef.current.delete(message.fileId);
            break;
        }
      };

      // Set up error handler
      workerRef.current.onerror = (error) => {
        console.error('Worker error:', error);
        // Notify all pending callbacks
        callbacksRef.current.forEach((callbacks, fileId) => {
          callbacks.onError?.(fileId, 'Worker error occurred');
        });
        callbacksRef.current.clear();
      };
    } catch (err) {
      console.error('Failed to initialize worker:', err);
    }
  }, [isWorkerAvailable]);

  /**
   * Parse file content using worker or main thread
   */
  const parseFile = useCallback(
    (fileId: string, content: string, callbacks: WorkerCallbacks) => {
      const lineCount = content.split('\n').length;

      // Use main thread for small files
      if (lineCount < WORKER_SIZE_THRESHOLD || !isWorkerAvailable) {
        parseInMainThread(fileId, content, callbacks);
        return;
      }

      // Initialize worker if needed
      if (!workerRef.current) {
        initializeWorker();
      }

      if (!workerRef.current) {
        // Fallback to main thread if worker failed to initialize
        parseInMainThread(fileId, content, callbacks);
        return;
      }

      // Store callbacks
      callbacksRef.current.set(fileId, callbacks);

      // Send parse request to worker
      const request: ParseRequest = {
        type: 'parse',
        content,
        fileId,
      };

      workerRef.current.postMessage(request);
    },
    [isWorkerAvailable, initializeWorker]
  );

  /**
   * Parse file in main thread (fallback for small files or when worker unavailable)
   */
  const parseInMainThread = useCallback(
    (fileId: string, content: string, callbacks: WorkerCallbacks) => {
      try {
        const lines: unknown[] = [];
        const errors: Array<{ line: number; error: string }> = [];
        const rawLines = content.split('\n');
        const maxLines = 10000;
        const linesToProcess = rawLines.slice(0, maxLines);

        linesToProcess.forEach((line, index) => {
          const trimmedLine = line.trim();

          if (!trimmedLine) {
            return;
          }

          try {
            const parsed = JSON.parse(trimmedLine);
            lines.push(parsed);
          } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Invalid JSON';
            errors.push({
              line: index + 1,
              error: errorMessage,
            });
          }

          // Report progress periodically
          if ((index + 1) % 1000 === 0 || index === linesToProcess.length - 1) {
            const percent = Math.round(((index + 1) / linesToProcess.length) * 100);
            callbacks.onProgress?.(fileId, percent, lines.length);
          }
        });

        // Call completion callback
        callbacks.onComplete?.({
          fileId,
          lines,
          errors,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown parsing error';
        callbacks.onError?.(fileId, errorMessage);
      }
    },
    []
  );

  /**
   * Terminate worker
   */
  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
      callbacksRef.current.clear();
    }
  }, []);

  /**
   * Clean up on unmount
   */
  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  return {
    isWorkerAvailable,
    parseFile,
    terminateWorker,
  };
}
