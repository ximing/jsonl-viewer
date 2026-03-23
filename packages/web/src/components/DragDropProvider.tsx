/**
 * DragDropProvider component
 * Wraps the application with DnD Kit context and handles tab drag-to-split logic
 */

import { useState, useCallback } from 'react';
import {
  DndContext,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import { useAppContext } from '../contexts/AppContext';
import { PaneLayout } from '../types';
import { generateUniqueId } from '../utils/file';

interface DragDropProviderProps {
  children: React.ReactNode;
}

interface DragState {
  fileId: string;
  sourcePaneId: string;
}

export function DragDropProvider({ children }: DragDropProviderProps) {
  const { state, dispatch } = useAppContext();
  const [activeDrag, setActiveDrag] = useState<DragState | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // require 8px movement to start drag
      },
    })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const id = event.active.id as string;
    // id format: "tab:<fileId>:<paneId>"
    if (id.startsWith('tab:')) {
      const [, fileId, paneId] = id.split(':');
      setActiveDrag({ fileId, sourcePaneId: paneId });
      setIsDragging(true);
    }
  }, []);

  const handleDragOver = useCallback((_event: DragOverEvent) => {
    // Visual feedback is handled by DropZone's useDroppable isOver state
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setIsDragging(false);
      const dragState = activeDrag;
      setActiveDrag(null);

      if (!dragState || !event.over) return;

      const overId = event.over.id as string;
      // overId format: "<paneId>:<position>"
      const colonIndex = overId.indexOf(':');
      if (colonIndex === -1) return;

      const targetPaneId = overId.slice(0, colonIndex);
      const position = overId.slice(colonIndex + 1) as
        | 'top'
        | 'bottom'
        | 'left'
        | 'right'
        | 'center';

      const { fileId, sourcePaneId } = dragState;

      if (position === 'center') {
        // Move tab to target pane
        if (targetPaneId === sourcePaneId) return;
        const newLayout = moveTabToPane(state.layout, fileId, sourcePaneId, targetPaneId);
        dispatch({ type: 'SET_LAYOUT', payload: newLayout });
      } else {
        // Split: create new pane in given direction
        const direction: 'row' | 'column' =
          position === 'left' || position === 'right' ? 'row' : 'column';
        const insertBefore = position === 'left' || position === 'top';

        const newLayout = splitPane(
          state.layout,
          fileId,
          sourcePaneId,
          targetPaneId,
          direction,
          insertBefore
        );
        dispatch({ type: 'SET_LAYOUT', payload: newLayout });
      }
    },
    [activeDrag, state.layout, dispatch]
  );

  const activeFile = activeDrag ? state.files.find((f) => f.id === activeDrag.fileId) : null;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      {children}

      {/* Drag overlay: ghost preview of dragged tab */}
      <DragOverlay dropAnimation={null}>
        {isDragging && activeFile && (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 border border-blue-500 rounded-lg shadow-2xl opacity-80 max-w-[180px]">
            <span className="text-xs truncate text-zinc-200">{activeFile.name}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/**
 * Move a file tab from sourcePaneId to targetPaneId (center drop)
 */
function moveTabToPane(
  layout: PaneLayout,
  fileId: string,
  sourcePaneId: string,
  targetPaneId: string
): PaneLayout {
  // Remove file from source pane
  const withRemoved = removeFileFromPane(layout, fileId, sourcePaneId);
  // Add file to target pane
  return addFileToPane(withRemoved, fileId, targetPaneId);
}

function removeFileFromPane(layout: PaneLayout, fileId: string, paneId: string): PaneLayout {
  if (layout.id === paneId && layout.type === 'tab') {
    const fileIds = (layout.fileIds ?? []).filter((id) => id !== fileId);
    const activeFileId = layout.activeFileId === fileId ? fileIds[0] : layout.activeFileId;
    return { ...layout, fileIds, activeFileId };
  }
  if (layout.children) {
    return {
      ...layout,
      children: layout.children.map((c) => removeFileFromPane(c, fileId, paneId)),
    };
  }
  return layout;
}

function addFileToPane(layout: PaneLayout, fileId: string, paneId: string): PaneLayout {
  if (layout.id === paneId && layout.type === 'tab') {
    const fileIds = [...(layout.fileIds ?? []), fileId];
    return { ...layout, fileIds, activeFileId: fileId };
  }
  if (layout.children) {
    return { ...layout, children: layout.children.map((c) => addFileToPane(c, fileId, paneId)) };
  }
  return layout;
}

/**
 * Split a pane: remove file from source and create a new split pane at target
 */
function splitPane(
  layout: PaneLayout,
  fileId: string,
  sourcePaneId: string,
  targetPaneId: string,
  direction: 'row' | 'column',
  insertBefore: boolean
): PaneLayout {
  // First remove from source pane
  const withRemoved = removeFileFromPane(layout, fileId, sourcePaneId);

  // Then wrap target pane in a split
  return wrapPaneInSplit(withRemoved, fileId, targetPaneId, direction, insertBefore);
}

function wrapPaneInSplit(
  layout: PaneLayout,
  fileId: string,
  targetPaneId: string,
  direction: 'row' | 'column',
  insertBefore: boolean
): PaneLayout {
  if (layout.id === targetPaneId) {
    const newPane: PaneLayout = {
      id: generateUniqueId(),
      type: 'tab',
      fileIds: [fileId],
      activeFileId: fileId,
      size: 50,
    };

    const splitLayout: PaneLayout = {
      id: generateUniqueId(),
      type: 'split',
      direction,
      size: layout.size,
      children: insertBefore
        ? [newPane, { ...layout, size: 50 }]
        : [{ ...layout, size: 50 }, newPane],
    };

    return splitLayout;
  }

  if (layout.children) {
    return {
      ...layout,
      children: layout.children.map((c) =>
        wrapPaneInSplit(c, fileId, targetPaneId, direction, insertBefore)
      ),
    };
  }

  return layout;
}

import React from 'react';
