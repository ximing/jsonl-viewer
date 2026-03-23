/**
 * File utility functions for JSONL file handling
 */

import { FileData } from '../types';

/**
 * Generate a unique ID (UUID v4)
 */
export function generateUniqueId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Format file size to human-readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
}

/**
 * Get a unique file name by appending (n) if name already exists
 * @param name - Original file name
 * @param existingNames - Array of existing file names
 * @returns Unique file name
 */
export function getUniqueName(name: string, existingNames: string[]): string {
  if (!existingNames.includes(name)) {
    return name;
  }

  // Extract base name and extension
  const lastDotIndex = name.lastIndexOf('.');
  const baseName = lastDotIndex > 0 ? name.substring(0, lastDotIndex) : name;
  const extension = lastDotIndex > 0 ? name.substring(lastDotIndex) : '';

  let counter = 2;
  let newName = `${baseName} (${counter})${extension}`;

  while (existingNames.includes(newName)) {
    counter++;
    newName = `${baseName} (${counter})${extension}`;
  }

  return newName;
}

/**
 * Validate if a file is a valid JSONL file
 * @param file - File to validate
 * @returns Validation result with error message if invalid
 */
export function validateJsonlFile(file: File): {
  valid: boolean;
  error?: string;
} {
  // Check file extension
  if (!file.name.toLowerCase().endsWith('.jsonl')) {
    return {
      valid: false,
      error: 'Only .jsonl files are supported',
    };
  }

  // Check if file is empty
  if (file.size === 0) {
    return {
      valid: false,
      error: 'File is empty',
    };
  }

  // Check file size limit (50MB)
  const MAX_SIZE = 50 * 1024 * 1024; // 50MB
  if (file.size > MAX_SIZE) {
    return {
      valid: false,
      error: `File exceeds maximum size of ${formatFileSize(MAX_SIZE)}`,
    };
  }

  return { valid: true };
}

/**
 * Read file content as text
 * @param file - File to read
 * @returns Promise resolving to file content
 */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as text'));
      }
    };

    reader.onerror = () => {
      reject(new Error(`Failed to read file: ${reader.error?.message || 'Unknown error'}`));
    };

    reader.readAsText(file);
  });
}

/**
 * Parse JSONL content into array of JSON objects
 * @param content - JSONL file content
 * @param maxLines - Maximum number of lines to parse (default: 10000)
 * @returns Parsed result with lines and errors
 */
export function parseJsonlContent(
  content: string,
  maxLines: number = 10000
): {
  lines: unknown[];
  errors: Array<{ line: number; error: string }>;
  truncated: boolean;
} {
  const lines: unknown[] = [];
  const errors: Array<{ line: number; error: string }> = [];
  const rawLines = content.split('\n');
  let truncated = false;

  // Limit number of lines
  const linesToProcess = rawLines.slice(0, maxLines);
  if (rawLines.length > maxLines) {
    truncated = true;
  }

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
  });

  return { lines, errors, truncated };
}

/**
 * Create a FileData object from a file and parsed content
 */
export function createFileData(
  file: File,
  lines: unknown[],
  existingFileNames: string[]
): FileData {
  const id = generateUniqueId();
  const name = getUniqueName(file.name, existingFileNames);
  const now = Date.now();

  return {
    id,
    name,
    originalName: file.name,
    lines,
    filteredLines: lines,
    searchText: '',
    sortOrder: 'asc',
    createdAt: now,
    updatedAt: now,
    size: file.size,
    lineCount: lines.length,
  };
}

/**
 * Export FileData back to JSONL format
 */
export function exportToJsonl(fileData: FileData): string {
  return fileData.lines.map((line) => JSON.stringify(line)).join('\n');
}

/**
 * Download a file
 */
export function downloadFile(content: string, fileName: string, mimeType: string = 'text/plain') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();

  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export and download a FileData as JSONL
 */
export function exportFileData(fileData: FileData): void {
  const content = exportToJsonl(fileData);
  downloadFile(content, fileData.name, 'application/x-ndjson');
}

/**
 * Format timestamp to readable date string
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  // Less than 1 minute
  if (diffMins < 1) {
    return 'Just now';
  }

  // Less than 1 hour
  if (diffMins < 60) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }

  // Less than 24 hours
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }

  // Less than 7 days
  if (diffDays < 7) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }

  // More than 7 days - show full date
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format line count to readable string with commas
 */
export function formatLineCount(count: number): string {
  return count.toLocaleString('en-US');
}

/**
 * Truncate text to specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Debounce function for search input
 */
export function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
    }, delay);
  };
}
