/**
 * FileViewer component
 * Combines Toolbar + VirtualList for a single file display
 */

import { useAppContext } from '../contexts/AppContext';
import { VirtualList } from './VirtualList';
import { Toolbar } from './Toolbar';

interface FileViewerProps {
  fileId: string;
}

export function FileViewer({ fileId }: FileViewerProps) {
  const { state } = useAppContext();
  const file = state.files.find((f) => f.id === fileId);

  if (!file) {
    return (
      <div className="flex items-center justify-center flex-1 text-zinc-500 text-sm">
        文件不存在
      </div>
    );
  }

  // Apply sort to filteredLines before rendering
  const displayLines =
    file.sortOrder === 'desc' ? [...file.filteredLines].reverse() : file.filteredLines;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Toolbar */}
      <Toolbar fileId={fileId} />

      {/* Error/warning banner */}
      {file.lineCount > 0 && file.filteredLines.length !== file.lines.length && (
        <div className="px-4 py-1 bg-zinc-800 border-b border-zinc-700 text-xs text-zinc-400">
          {file.searchText
            ? `过滤结果: ${file.filteredLines.length} / ${file.lineCount} 行`
            : `显示 ${file.filteredLines.length} 行`}
        </div>
      )}

      {/* Virtual list */}
      <VirtualList lines={displayLines} viewMode={state.viewMode} searchText={file.searchText} />
    </div>
  );
}
