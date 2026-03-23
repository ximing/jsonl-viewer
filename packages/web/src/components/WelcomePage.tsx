/**
 * Welcome page component
 * Shown when no files have been opened yet.
 * Supports drag-and-drop upload and file picker.
 */

import React, { useState, useCallback, useRef } from 'react';
import { useFileUpload } from '../hooks/useFileUpload';
import { useAppContext } from '../contexts/AppContext';

interface WelcomePageProps {
  onFilesLoaded?: () => void;
}

export function WelcomePage({ onFilesLoaded }: WelcomePageProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<React.ElementRef<'input'>>(null);

  const { state, dispatch } = useAppContext();
  const { uploadFiles, isUploading, uploadProgress } = useFileUpload();

  const existingFileNames = state.files.map((f) => f.name);

  const handleFiles = useCallback(
    async (files: File[]) => {
      setErrorMsg(null);

      const jsonlFiles = files.filter((f) => f.name.toLowerCase().endsWith('.jsonl'));
      const nonJsonl = files.filter((f) => !f.name.toLowerCase().endsWith('.jsonl'));

      if (nonJsonl.length > 0) {
        setErrorMsg(`仅支持 .jsonl 文件，已跳过 ${nonJsonl.length} 个不支持的文件`);
      }

      if (jsonlFiles.length === 0) {
        if (nonJsonl.length > 0) setErrorMsg('仅支持 .jsonl 文件');
        return;
      }

      const results = await uploadFiles(jsonlFiles, existingFileNames);

      results.forEach((result) => {
        if (result.success && result.fileData) {
          dispatch({ type: 'ADD_FILE', payload: result.fileData });
        }
      });

      const successCount = results.filter((r) => r.success).length;
      if (successCount > 0) {
        onFilesLoaded?.();
      }
    },
    [uploadFiles, existingFileNames, dispatch, onFilesLoaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      handleFiles(files);
    },
    [handleFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    // Only set false if leaving the container entirely
    if (!e.currentTarget.contains(e.relatedTarget as Element)) {
      setIsDragOver(false);
    }
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<React.ElementRef<'input'>>) => {
      const files = Array.from(e.target.files ?? []);
      if (files.length > 0) {
        handleFiles(files);
      }
      // Reset so same file can be selected again
      e.target.value = '';
    },
    [handleFiles]
  );

  const progressEntries = Array.from(uploadProgress.values());

  return (
    <div className="flex flex-col items-center justify-center min-h-full p-8 bg-zinc-900">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">JSONL Viewer</h1>
          <p className="text-zinc-400 text-sm">
            快速查看、搜索和过滤 JSONL 文件，支持虚拟滚动与多文件并行展示
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative flex flex-col items-center justify-center w-full rounded-2xl border-2 border-dashed transition-all duration-200 py-16 px-8 text-center cursor-pointer
            ${isDragOver ? 'border-blue-400 bg-blue-900/20' : 'border-zinc-600 bg-zinc-800/50 hover:border-zinc-400 hover:bg-zinc-800'}`}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          aria-label="拖拽 .jsonl 文件到此处，或点击选择文件"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
          }}
        >
          {isDragOver ? (
            <>
              <div className="text-5xl mb-4">📥</div>
              <p className="text-blue-300 text-lg font-semibold">松开即可上传文件</p>
            </>
          ) : (
            <>
              <div className="text-5xl mb-4">📂</div>
              <p className="text-zinc-200 text-lg font-semibold mb-1">拖拽 .jsonl 文件到此处</p>
              <p className="text-zinc-500 text-sm mb-4">或点击选择文件（支持多文件同时上传）</p>
              <div className="flex gap-2 flex-wrap justify-center text-xs text-zinc-500">
                <span className="bg-zinc-700 rounded px-2 py-1">最大 50MB / 文件</span>
                <span className="bg-zinc-700 rounded px-2 py-1">最多 10 个文件同时打开</span>
                <span className="bg-zinc-700 rounded px-2 py-1">支持 1 万行虚拟滚动</span>
              </div>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".jsonl"
          multiple
          className="hidden"
          onChange={handleFileInputChange}
        />

        {/* Error message */}
        {errorMsg && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-red-900/60 border border-red-600 text-red-200 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Upload progress */}
        {isUploading && progressEntries.length > 0 && (
          <div className="mt-4 space-y-2">
            {progressEntries.map((progress) => (
              <div key={progress.fileId} className="bg-zinc-800 rounded-lg px-4 py-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-zinc-300 truncate max-w-xs">{progress.fileName}</span>
                  <span className="text-zinc-400 ml-2 shrink-0">
                    {progress.status === 'error'
                      ? '错误'
                      : progress.status === 'complete'
                        ? '完成'
                        : `${progress.percent}%`}
                  </span>
                </div>
                <div className="w-full bg-zinc-700 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      progress.status === 'error'
                        ? 'bg-red-500'
                        : progress.status === 'complete'
                          ? 'bg-green-500'
                          : 'bg-blue-500'
                    }`}
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                {progress.error && <p className="text-xs text-red-400 mt-1">{progress.error}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Features */}
        <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
          {[
            { icon: '⚡', title: '虚拟滚动', desc: '流畅处理 1 万行数据' },
            { icon: '🔍', title: '实时搜索', desc: '跨所有 JSON 键值过滤' },
            { icon: '📐', title: '多文件分栏', desc: 'Tab 布局 + 拖拽分屏' },
            { icon: '💾', title: '本地持久化', desc: 'IndexedDB 自动保存' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="bg-zinc-800 rounded-xl px-4 py-3 flex gap-3 items-start">
              <span className="text-xl mt-0.5">{icon}</span>
              <div>
                <p className="text-zinc-200 font-medium">{title}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
