/**
 * TabBar component
 * Displays file tabs in a pane with active state, close button, and drag support.
 * Each tab is a draggable item with id format "tab:<fileId>:<paneId>"
 */

import { useDraggable } from '@dnd-kit/core';
import { useAppContext } from '../contexts/AppContext';
import { PaneLayout } from '../types';

interface DraggableTabProps {
  fileId: string;
  paneId: string;
  fileName: string;
  isActive: boolean;
  onClose: () => void;
  onSelect: () => void;
}

function DraggableTab({
  fileId,
  paneId,
  fileName,
  isActive,
  onClose,
  onSelect,
}: DraggableTabProps) {
  const draggableId = `tab:${fileId}:${paneId}`;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: draggableId });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`flex items-center gap-1.5 px-3 py-2 min-w-0 max-w-[180px] shrink-0 border-r border-zinc-700 cursor-pointer transition-colors select-none
        ${isActive ? 'bg-zinc-800 border-b-2 border-b-blue-500 -mb-px' : 'bg-zinc-900 hover:bg-zinc-800/50'}
        ${isDragging ? 'opacity-50 cursor-grabbing' : 'cursor-grab'}`}
      onClick={onSelect}
      role="tab"
      aria-selected={isActive}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSelect();
      }}
      title={fileName}
    >
      <span className="text-xs truncate flex-1 text-zinc-300">{fileName}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="shrink-0 w-4 h-4 flex items-center justify-center rounded hover:bg-zinc-600 text-zinc-500 hover:text-white transition-colors text-xs"
        aria-label={`关闭 ${fileName}`}
      >
        ×
      </button>
    </div>
  );
}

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
          <DraggableTab
            key={fileId}
            fileId={fileId}
            paneId={pane.id}
            fileName={file.name}
            isActive={isActive}
            onClose={() => onTabClose(fileId, pane.id)}
            onSelect={() => onTabSelect(fileId, pane.id)}
          />
        );
      })}
    </div>
  );
}
