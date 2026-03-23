/**
 * DropZone component
 * Overlaid drop targets that appear when dragging a tab over a pane.
 * Supports top/bottom/left/right/center drop positions.
 */

import { useDroppable } from '@dnd-kit/core';
import { DropZoneInfo } from '../types';

interface DropZoneProps {
  paneId: string;
  position: DropZoneInfo['position'];
  isActive: boolean;
}

const positionStyles: Record<NonNullable<DropZoneInfo['position']>, string> = {
  top: 'inset-x-0 top-0 h-1/3',
  bottom: 'inset-x-0 bottom-0 h-1/3',
  left: 'inset-y-0 left-0 w-1/3',
  right: 'inset-y-0 right-0 w-1/3',
  center: 'inset-0',
};

export function DropZone({ paneId, position, isActive }: DropZoneProps) {
  const droppableId = `${paneId}:${position}`;

  const { isOver, setNodeRef } = useDroppable({ id: droppableId });

  if (!isActive && !isOver) return null;

  const posStyle = position ? positionStyles[position] : 'inset-0';

  return (
    <div
      ref={setNodeRef}
      className={`absolute pointer-events-auto z-20 ${posStyle} transition-all duration-150 ${
        isOver
          ? 'bg-blue-500/30 border-2 border-dashed border-blue-400'
          : 'bg-blue-500/10 border-2 border-dashed border-blue-700'
      }`}
      style={{ borderRadius: 6 }}
      aria-label={`拖拽到${positionLabel(position)}`}
    />
  );
}

function positionLabel(pos: DropZoneInfo['position']): string {
  const map: Record<NonNullable<DropZoneInfo['position']>, string> = {
    top: '上方新面板',
    bottom: '下方新面板',
    left: '左侧新面板',
    right: '右侧新面板',
    center: '当前面板',
  };
  return pos ? map[pos] : '面板';
}
