/**
 * FileManagerSidebar component
 * Left sidebar showing all open files with management actions
 */

import { useRef, useState } from 'react';
import React from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useIndexedDB } from '../hooks/useIndexedDB';
import { useFileUpload } from '../hooks/useFileUpload';
import { exportFileData } from '../utils/file';
import { FileList } from './FileList';
import { ConfirmDialog } from './ConfirmDialog';

interface FileManagerSidebarProps {
  activeFileId?: string;
  onFileOpen: (fileId: string) => void;
  onFilesLoaded?: () => void;
}

export function FileManagerSidebar({
  activeFileId,
  onFileOpen,
  onFilesLoaded,
}: FileManagerSidebarProps) {
  const { state, dispatch } = useAppContext();
  const { updateFile, removeFile } = useIndexedDB();
  const { uploadFiles, isUploading } = useFileUpload();
  const fileInputRef = useRef<React.ElementRef<'input'>>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    fileId: string;
    fileName: string;
  }>({ open: false, fileId: '', fileName: '' });

  const existingFileNames = state.files.map((f) => f.name);

  const handleRename = async (fileId: string, newName: string) => {
    try {
      await updateFile(fileId, { name: newName });
      dispatch({ type: 'UPDATE_FILE', payload: { fileId, updates: { name: newName } } });
    } catch (err) {
      console.error('Failed to rename file:', err);
    }
  };

  const handleDeleteRequest = (fileId: string) => {
    const file = state.files.find((f) => f.id === fileId);
    if (!file) return;
    setDeleteConfirm({ open: true, fileId, fileName: file.name });
  };

  const handleDeleteConfirm = async () => {
    const { fileId } = deleteConfirm;
    setDeleteConfirm({ open: false, fileId: '', fileName: '' });
    try {
      await removeFile(fileId);
      dispatch({ type: 'REMOVE_FILE', payload: { fileId } });
    } catch (err) {
      console.error('Failed to delete file:', err);
    }
  };

  const handleExport = (fileId: string) => {
    const file = state.files.find((f) => f.id === fileId);
    if (file) {
      exportFileData(file);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<React.ElementRef<'input'>>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const results = await uploadFiles(files, existingFileNames);
    results.forEach((result) => {
      if (result.success && result.fileData) {
        dispatch({ type: 'ADD_FILE', payload: result.fileData });
      }
    });

    if (results.some((r) => r.success)) {
      onFilesLoaded?.();
    }
  };

  return (
    <aside className="flex flex-col w-64 bg-zinc-900 border-r border-zinc-700 h-full shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-700">
        <h2 className="text-sm font-semibold text-zinc-300">文件列表</h2>
        <span className="text-xs text-zinc-500">{state.files.length} 个文件</span>
      </div>

      {/* File list */}
      <div className="flex-1 overflow-y-auto">
        <FileList
          files={state.files}
          activeFileId={activeFileId}
          onOpen={onFileOpen}
          onRename={handleRename}
          onDelete={handleDeleteRequest}
          onExport={handleExport}
          onUpload={() => fileInputRef.current?.click()}
        />
      </div>

      {/* Upload button */}
      <div className="p-3 border-t border-zinc-700">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
        >
          {isUploading ? (
            <>
              <span className="animate-spin text-base">⟳</span>
              上传中...
            </>
          ) : (
            <>
              <span className="text-base">+</span>
              上传文件
            </>
          )}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".jsonl"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Confirm dialog for delete */}
      <ConfirmDialog
        isOpen={deleteConfirm.open}
        title="删除文件"
        message={`确定要删除 "${deleteConfirm.fileName}" 吗？该操作不可撤销。`}
        confirmLabel="删除"
        cancelLabel="取消"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteConfirm({ open: false, fileId: '', fileName: '' })}
      />
    </aside>
  );
}
