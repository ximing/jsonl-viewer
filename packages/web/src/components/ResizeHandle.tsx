/**
 * ResizeHandle component
 * Draggable handle between split panes for resizing
 */

import { useRef, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { PaneLayout } from '../types';

interface ResizeHandleProps {
  paneId: string;
  childIndex: number;
  direction: 'row' | 'column';
}

export function ResizeHandle({ paneId, childIndex, direction }: ResizeHandleProps) {
  const { state, dispatch } = useAppContext();
  const isDragging = useRef(false);
  const startPos = useRef(0);
  const startSizes = useRef<number[]>([]);

  const findPane = useCallback((layout: PaneLayout, id: string): PaneLayout | null => {
    if (layout.id === id) return layout;
    if (layout.children) {
      for (const child of layout.children) {
        const found = findPane(child, id);
        if (found) return found;
      }
    }
    return null;
  }, []);

  const updatePaneSizes = useCallback(
    (newSizes: number[]) => {
      const updateLayout = (layout: PaneLayout): PaneLayout => {
        if (layout.id === paneId && layout.children) {
          return {
            ...layout,
            children: layout.children.map((child, idx) => ({
              ...child,
              size: newSizes[idx] ?? child.size,
            })),
          };
        }
        if (layout.children) {
          return {
            ...layout,
            children: layout.children.map(updateLayout),
          };
        }
        return layout;
      };
      dispatch({ type: 'SET_LAYOUT', payload: updateLayout(state.layout) });
    },
    [paneId, state.layout, dispatch]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isDragging.current = true;
      startPos.current = direction === 'row' ? e.clientX : e.clientY;

      const pane = findPane(state.layout, paneId);
      startSizes.current = pane?.children?.map((c) => c.size) ?? [];

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isDragging.current || startSizes.current.length === 0) return;

        const currentPos = direction === 'row' ? moveEvent.clientX : moveEvent.clientY;
        const delta = currentPos - startPos.current;

        // Find the container element to calculate percentage
        const container = (e.target as HTMLElement).parentElement;
        if (!container) return;

        const containerSize = direction === 'row' ? container.clientWidth : container.clientHeight;
        if (containerSize === 0) return;

        const deltaPercent = (delta / containerSize) * 100;
        const totalSize =
          (startSizes.current[childIndex] ?? 50) + (startSizes.current[childIndex + 1] ?? 50);

        const newLeft = Math.max(
          10,
          Math.min(totalSize - 10, (startSizes.current[childIndex] ?? 50) + deltaPercent)
        );
        const newRight = totalSize - newLeft;

        const newSizes = [...startSizes.current];
        newSizes[childIndex] = newLeft;
        newSizes[childIndex + 1] = newRight;
        updatePaneSizes(newSizes);
      };

      const handleMouseUp = () => {
        isDragging.current = false;
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = direction === 'row' ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';
    },
    [direction, childIndex, findPane, state.layout, updatePaneSizes]
  );

  const isRow = direction === 'row';

  return (
    <div
      className={`absolute z-10 group
        ${isRow ? 'top-0 right-0 w-1 h-full cursor-col-resize' : 'bottom-0 left-0 h-1 w-full cursor-row-resize'}`}
      onMouseDown={handleMouseDown}
      role="separator"
      aria-orientation={isRow ? 'vertical' : 'horizontal'}
      tabIndex={0}
      aria-label="拖拽调整面板大小"
    >
      <div
        className={`${isRow ? 'w-1 h-full' : 'h-1 w-full'} bg-zinc-700 group-hover:bg-blue-500 transition-colors`}
      />
    </div>
  );
}

import React from 'react';
