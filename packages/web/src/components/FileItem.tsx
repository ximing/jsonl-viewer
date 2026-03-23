/**
 * FileItem component
 * Displays a single file entry in the sidebar with inline rename and actions
 */

import { useState, useRef, useEffect } from 'react';
import React from 'react';
import { FileData } from '../types';
import { formatFileSize, formatTimestamp, formatLineCount } from '../utils/file';

interface FileItemProps {
  file: FileData;
  isActive: boolean;
  onOpen: (fileId: string) => void;
  onRename: (fileId: string, newName: string) => void;
  onDelete: (fileId: string) => void;
  onExport: (fileId: string) => void;
}

export function FileItem({ file, isActive, onOpen, onRename, onDelete, onExport }: FileItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(file.name);
  const [showActions, setShowActions] = useState(false);
  const inputRef = useRef<React.ElementRef<'input'>>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    setEditValue(file.name);
    setIsEditing(true);
  };

  const handleRenameSubmit = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== file.name) {
      onRename(file.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      setEditValue(file.name);
      setIsEditing(false);
    }
  };

  return (
    <div
      className={`group relative flex flex-col gap-0.5 px-3 py-2 rounded-lg cursor-pointer transition-colors
        ${isActive ? 'bg-blue-900/40 border border-blue-700/50' : 'hover:bg-zinc-700/50 border border-transparent'}`}
      onClick={() => !isEditing && onOpen(file.id)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !isEditing) onOpen(file.id);
      }}
      aria-current={isActive ? 'true' : undefined}
    >
      {/* File name row */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-base shrink-0">📄</span>

        {isEditing ? (
          <input
            ref={inputRef}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={handleRenameKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 bg-zinc-900 border border-blue-500 rounded px-1.5 py-0.5 text-sm text-white outline-none min-w-0"
          />
        ) : (
          <span
            className="text-sm text-zinc-200 truncate flex-1"
            onDoubleClick={(e) => {
              e.stopPropagation();
              handleDoubleClick();
            }}
            title={file.name}
          >
            {file.name}
          </span>
        )}
      </div>

      {/* Meta info */}
      <div className="flex items-center gap-2 text-xs text-zinc-500 pl-6">
        <span>{formatLineCount(file.lineCount)} 行</span>
        <span>·</span>
        <span>{formatFileSize(file.size)}</span>
        <span>·</span>
        <span>{formatTimestamp(file.createdAt)}</span>
      </div>

      {/* Action buttons */}
      {(showActions || isActive) && !isEditing && (
        <div
          className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            title="重命名"
            onClick={() => handleDoubleClick()}
            className="p-1 rounded hover:bg-zinc-600 text-zinc-400 hover:text-white transition-colors text-xs"
            aria-label="重命名文件"
          >
            ✏️
          </button>
          <button
            title="导出"
            onClick={() => onExport(file.id)}
            className="p-1 rounded hover:bg-zinc-600 text-zinc-400 hover:text-white transition-colors text-xs"
            aria-label="导出文件"
          >
            ⬇️
          </button>
          <button
            title="删除"
            onClick={() => onDelete(file.id)}
            className="p-1 rounded hover:bg-red-900/60 text-zinc-400 hover:text-red-400 transition-colors text-xs"
            aria-label="删除文件"
          >
            🗑️
          </button>
        </div>
      )}
    </div>
  );
}
