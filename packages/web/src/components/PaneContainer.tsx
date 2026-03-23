/**
 * PaneContainer component
 * Recursive container for tab groups and split panes.
 * Includes DropZone overlays for drag-to-split functionality.
 */

import { useState } from 'react';
import { useDndMonitor } from '@dnd-kit/core';
import { useAppContext } from '../contexts/AppContext';
import { PaneLayout } from '../types';
import { TabBar } from './TabBar';
import { FileViewer } from './FileViewer';
import { ResizeHandle } from './ResizeHandle';
import { EmptyState } from './EmptyState';
import { DropZone } from './DropZone';

interface PaneContainerProps {
  pane: PaneLayout;
  depth?: number;
}

export function PaneContainer({ pane, depth = 0 }: PaneContainerProps) {
  const { state, dispatch } = useAppContext();
  const [isAnyDragActive, setIsAnyDragActive] = useState(false);

  // Monitor global drag events to show/hide drop zones
  useDndMonitor({
    onDragStart: () => setIsAnyDragActive(true),
    onDragEnd: () => setIsAnyDragActive(false),
    onDragCancel: () => setIsAnyDragActive(false),
  });

  const handleTabClose = (fileId: string, _paneId: string) => {
    dispatch({ type: 'REMOVE_FILE', payload: { fileId } });
  };

  const handleTabSelect = (fileId: string, paneId: string) => {
    dispatch({
      type: 'SET_LAYOUT',
      payload: updateLayoutActiveFile(state.layout, paneId, fileId),
    });
  };

  if (pane.type === 'tab') {
    const fileIds = pane.fileIds ?? [];
    const activeFileId = pane.activeFileId ?? fileIds[0];

    return (
      <div className="flex flex-col h-full min-h-0 bg-zinc-900 relative">
        {fileIds.length > 0 && (
          <TabBar
            pane={{ ...pane, activeFileId }}
            onTabClose={handleTabClose}
            onTabSelect={handleTabSelect}
          />
        )}

        <div className="flex-1 min-h-0 overflow-hidden relative">
          {activeFileId ? (
            <FileViewer fileId={activeFileId} />
          ) : (
            <EmptyState
              icon="📄"
              title="没有打开的文件"
              description="从侧边栏选择文件，或拖拽 .jsonl 文件到此处"
            />
          )}

          {/* Drop zones shown during drag */}
          {isAnyDragActive && (
            <div className="absolute inset-0 pointer-events-none">
              <DropZone paneId={pane.id} position="top" isActive={isAnyDragActive} />
              <DropZone paneId={pane.id} position="bottom" isActive={isAnyDragActive} />
              <DropZone paneId={pane.id} position="left" isActive={isAnyDragActive} />
              <DropZone paneId={pane.id} position="right" isActive={isAnyDragActive} />
              <DropZone paneId={pane.id} position="center" isActive={isAnyDragActive} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Split pane
  if (pane.type === 'split' && pane.children && pane.children.length > 0) {
    const isRow = pane.direction === 'row';

    return (
      <div
        className={`flex h-full w-full ${isRow ? 'flex-row' : 'flex-col'}`}
        style={{ minHeight: 0 }}
      >
        {pane.children.map((child, idx) => (
          <div
            key={child.id}
            className="flex flex-col min-h-0 min-w-0 relative"
            style={{
              flex: `${child.size} 1 0%`,
              overflow: 'hidden',
            }}
          >
            <PaneContainer pane={child} depth={depth + 1} />
            {idx < pane.children!.length - 1 && (
              <ResizeHandle paneId={pane.id} childIndex={idx} direction={pane.direction ?? 'row'} />
            )}
          </div>
        ))}
      </div>
    );
  }

  return <EmptyState icon="📄" title="空面板" description="拖拽文件到此处开始查看" />;
}

/**
 * Utility: update active file id in a specific pane in the layout tree
 */
function updateLayoutActiveFile(layout: PaneLayout, paneId: string, fileId: string): PaneLayout {
  if (layout.id === paneId && layout.type === 'tab') {
    return { ...layout, activeFileId: fileId };
  }
  if (layout.children) {
    return {
      ...layout,
      children: layout.children.map((c) => updateLayoutActiveFile(c, paneId, fileId)),
    };
  }
  return layout;
}
