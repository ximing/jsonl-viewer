/**
 * Toolbar component
 * Per-file toolbar with search filter, sort toggle, and global view mode switcher
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { debounce } from '../utils/file';

interface ToolbarProps {
  fileId: string;
}

export function Toolbar({ fileId }: ToolbarProps) {
  const { state, dispatch } = useAppContext();
  const file = state.files.find((f) => f.id === fileId);

  const [localSearch, setLocalSearch] = useState(file?.searchText ?? '');
  const isFirstRender = useRef(true);

  const fileSearchText = file?.searchText ?? '';

  // Keep localSearch in sync if file changes externally
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (fileSearchText !== localSearch) {
      setLocalSearch(fileSearchText);
    }
  }, [fileSearchText]);

  // Debounced dispatch to avoid excessive re-renders
  const debouncedSearch = useCallback(
    debounce((...args: unknown[]) => {
      const text = args[0] as string;
      dispatch({ type: 'SET_SEARCH', payload: { fileId, searchText: text } });
    }, 300),
    [fileId, dispatch]
  );

  const handleSearchChange = (e: React.ChangeEvent<React.ElementRef<'input'>>) => {
    const value = e.target.value;
    setLocalSearch(value);
    debouncedSearch(value);
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    dispatch({ type: 'SET_SEARCH', payload: { fileId, searchText: '' } });
  };

  const handleSortToggle = () => {
    const newOrder = file?.sortOrder === 'asc' ? 'desc' : 'asc';
    dispatch({ type: 'SET_SORT_ORDER', payload: { fileId, sortOrder: newOrder } });
  };

  const handleViewModeToggle = () => {
    const newMode = state.viewMode === 'raw' ? 'pretty' : 'raw';
    dispatch({ type: 'SET_VIEW_MODE', payload: newMode });
  };

  if (!file) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border-b border-zinc-700 shrink-0">
      {/* Search input */}
      <div className="relative flex-1 max-w-xs">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none">
          🔍
        </span>
        <input
          type="text"
          value={localSearch}
          onChange={handleSearchChange}
          placeholder="搜索..."
          className="w-full pl-7 pr-7 py-1.5 bg-zinc-800 border border-zinc-600 rounded-lg text-sm text-zinc-200 placeholder-zinc-500 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all"
          aria-label="搜索 JSON 内容"
        />
        {localSearch && (
          <button
            onClick={handleClearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors text-xs"
            aria-label="清除搜索"
          >
            ×
          </button>
        )}
      </div>

      {/* Line count info */}
      <span className="text-xs text-zinc-500 shrink-0">
        {file.searchText
          ? `${file.filteredLines.length} / ${file.lineCount}`
          : file.lineCount.toLocaleString()}{' '}
        行
      </span>

      <div className="h-4 w-px bg-zinc-700 shrink-0" />

      {/* Sort toggle */}
      <button
        onClick={handleSortToggle}
        title={file.sortOrder === 'asc' ? '当前: 升序，点击切换降序' : '当前: 降序，点击切换升序'}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs text-zinc-300 transition-colors shrink-0"
        aria-label="切换排序顺序"
      >
        {file.sortOrder === 'asc' ? '↑ 升序' : '↓ 降序'}
      </button>

      {/* View mode toggle */}
      <div className="flex rounded-lg overflow-hidden border border-zinc-600 shrink-0">
        <button
          onClick={() => state.viewMode !== 'raw' && handleViewModeToggle()}
          className={`px-2.5 py-1.5 text-xs transition-colors ${
            state.viewMode === 'raw'
              ? 'bg-blue-600 text-white'
              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
          }`}
          aria-label="原始模式"
          aria-pressed={state.viewMode === 'raw'}
        >
          Raw
        </button>
        <button
          onClick={() => state.viewMode !== 'pretty' && handleViewModeToggle()}
          className={`px-2.5 py-1.5 text-xs transition-colors ${
            state.viewMode === 'pretty'
              ? 'bg-blue-600 text-white'
              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
          }`}
          aria-label="格式化模式"
          aria-pressed={state.viewMode === 'pretty'}
        >
          Pretty
        </button>
      </div>
    </div>
  );
}

import React from 'react';
