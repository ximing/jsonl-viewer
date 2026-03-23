/**
 * TabBar component
 * Displays file tabs in a pane with active state and close button
 */

import { useAppContext } from '../contexts/AppContext';
import { PaneLayout } from '../types';

interface TabBarProps {
  pane: PaneLayout;
  onTabClose: (fileId: string, paneId: string) => void;
  onTabSelect: (fileId: string, paneId: string) => void;
}

export function TabBar({ pane, onTabClose, onTabSelect }: TabBarProps) {
  const { state } = useAppContext();
  const fileIds = pane.fileIds ?? [];

  if (fileIds.length === 0) return null;

  return (
    <div className="flex items-end overflow-x-auto shrink-0 bg-zinc-900 border-b border-zinc-700 scrollbar-none">
      {fileIds.map((fileId) => {
        const file = state.files.find((f) => f.id === fileId);
        if (!file) return null;

        const isActive = pane.activeFileId === fileId;

        return (
          <div
            key={fileId}
            className={`flex items-center gap-1.5 px-3 py-2 min-w-0 max-w-[180px] shrink-0 border-r border-zinc-700 cursor-pointer transition-colors select-none
              ${isActive ? 'bg-zinc-800 border-b-2 border-b-blue-500 -mb-px' : 'bg-zinc-900 hover:bg-zinc-800/50'}`}
            onClick={() => onTabSelect(fileId, pane.id)}
            role="tab"
            aria-selected={isActive}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onTabSelect(fileId, pane.id);
            }}
            title={file.name}
          >
            <span className="text-xs truncate flex-1 text-zinc-300">{file.name}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTabClose(fileId, pane.id);
              }}
              className="shrink-0 w-4 h-4 flex items-center justify-center rounded hover:bg-zinc-600 text-zinc-500 hover:text-white transition-colors text-xs"
              aria-label={`关闭 ${file.name}`}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
