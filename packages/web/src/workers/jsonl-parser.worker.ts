/**
 * Web Worker for parsing JSONL files in background thread
 * Prevents UI blocking when parsing large files
 */

import { ParseRequest, ProgressMessage, CompleteMessage, ErrorMessage } from '../types';

/**
 * Configuration
 */
const PROGRESS_INTERVAL = 1000; // Report progress every 1000 lines

/**
 * Parse JSONL content in chunks with progress reporting
 */
function parseJsonlWithProgress(content: string, fileId: string, maxLines: number = 10000) {
  const lines: unknown[] = [];
  const errors: Array<{ line: number; error: string }> = [];
  const rawLines = content.split('\n');
  let truncated = false;

  // Limit number of lines
  const linesToProcess = rawLines.slice(0, maxLines);
  if (rawLines.length > maxLines) {
    truncated = true;
  }

  const totalLines = linesToProcess.length;

  linesToProcess.forEach((line, index) => {
    const trimmedLine = line.trim();

    // Skip empty lines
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

    // Report progress every N lines
    if ((index + 1) % PROGRESS_INTERVAL === 0 || index === totalLines - 1) {
      const percent = Math.round(((index + 1) / totalLines) * 100);
      const progressMessage: ProgressMessage = {
        type: 'progress',
        fileId,
        percent,
        parsedLines: lines.length,
      };

      self.postMessage(progressMessage);
    }
  });

  return { lines, errors, truncated };
}

/**
 * Message handler
 */
self.onmessage = (event: MessageEvent<ParseRequest>) => {
  const { type, content, fileId } = event.data;

  if (type !== 'parse') {
    const errorMessage: ErrorMessage = {
      type: 'error',
      fileId,
      error: 'Invalid message type',
    };
    self.postMessage(errorMessage);
    return;
  }

  try {
    // Parse the JSONL content
    const { lines, errors, truncated } = parseJsonlWithProgress(content, fileId);

    // Send completion message
    const completeMessage: CompleteMessage = {
      type: 'complete',
      fileId,
      lines,
      errors,
    };

    self.postMessage(completeMessage);

    // Optionally log truncation warning
    if (truncated) {
      console.warn(`File ${fileId} was truncated to 10000 lines`);
    }
  } catch (err) {
    const errorMessage: ErrorMessage = {
      type: 'error',
      fileId,
      error: err instanceof Error ? err.message : 'Unknown parsing error',
    };

    self.postMessage(errorMessage);
  }
};

// Export empty object for TypeScript
export {};
