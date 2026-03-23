/**
 * VirtualList component
 * Uses @tanstack/react-virtual for efficient rendering of large JSON line lists
 */

import { useRef, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { LineItem } from './LineItem';
import { EmptyFileEmptyState, NoSearchResultsEmptyState } from './EmptyState';

interface VirtualListProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lines: any[];
  viewMode: 'raw' | 'pretty';
  searchText?: string;
}

/** Estimated row height per mode */
const ESTIMATE_HEIGHT = {
  raw: 36,
  pretty: 100,
};

export function VirtualList({ lines, viewMode, searchText }: VirtualListProps) {
  const parentRef = useRef<React.ElementRef<'div'>>(null);

  const estimateSize = useCallback(() => ESTIMATE_HEIGHT[viewMode], [viewMode]);

  const virtualizer = useVirtualizer({
    count: lines.length,
    getScrollElement: () => parentRef.current,
    estimateSize,
    overscan: 5,
  });

  if (lines.length === 0) {
    return searchText ? (
      <NoSearchResultsEmptyState searchText={searchText} />
    ) : (
      <EmptyFileEmptyState />
    );
  }

  const virtualItems = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();

  return (
    <div ref={parentRef} className="flex-1 overflow-y-auto h-full" style={{ contain: 'strict' }}>
      {/* Spacer to maintain scroll height */}
      <div style={{ height: totalSize, width: '100%', position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            transform: `translateY(${virtualItems.length > 0 ? virtualItems[0].start : 0}px)`,
          }}
        >
          {virtualItems.map((virtualRow) => {
            const line = lines[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
              >
                <LineItem
                  line={line}
                  index={virtualRow.index}
                  viewMode={viewMode}
                  searchText={searchText}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Need React for JSX
import React from 'react';
