/**
 * LineItem component
 * Renders a single JSON line in raw or pretty mode with optional text highlighting
 */

interface LineItemProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  line: any;
  index: number;
  viewMode: 'raw' | 'pretty';
  searchText?: string;
  isError?: boolean;
  errorMessage?: string;
}

/**
 * Highlight occurrences of searchText within a string
 */
function highlightText(text: string, searchText: string): React.ReactNode {
  if (!searchText) return text;

  const lowerText = text.toLowerCase();
  const lowerSearch = searchText.toLowerCase();

  if (!lowerText.includes(lowerSearch)) return text;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let index = lowerText.indexOf(lowerSearch);

  while (index !== -1) {
    if (index > lastIndex) {
      parts.push(text.slice(lastIndex, index));
    }
    parts.push(
      <mark key={index} className="bg-yellow-400/40 text-yellow-200 rounded-sm px-0.5">
        {text.slice(index, index + searchText.length)}
      </mark>
    );
    lastIndex = index + searchText.length;
    index = lowerText.indexOf(lowerSearch, lastIndex);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}

export function LineItem({
  line,
  index,
  viewMode,
  searchText,
  isError,
  errorMessage,
}: LineItemProps) {
  if (isError) {
    return (
      <div className="flex items-start gap-3 px-4 py-2 border-b border-zinc-800/60 bg-red-950/20">
        <span className="text-xs text-zinc-500 font-mono w-8 shrink-0 pt-0.5 text-right">
          {index + 1}
        </span>
        <span className="text-xs text-red-400 font-mono italic">[Parse Error: {errorMessage}]</span>
      </div>
    );
  }

  const rawText = viewMode === 'raw' ? JSON.stringify(line) : JSON.stringify(line, null, 2);

  return (
    <div className="flex items-start gap-3 px-4 py-2 border-b border-zinc-800/60 hover:bg-zinc-800/30 transition-colors group">
      {/* Line number */}
      <span className="text-xs text-zinc-600 font-mono w-8 shrink-0 pt-0.5 text-right select-none group-hover:text-zinc-500">
        {index + 1}
      </span>

      {/* JSON content */}
      <pre
        className={`text-xs font-mono leading-5 flex-1 whitespace-pre-wrap break-all ${viewMode === 'raw' ? 'text-zinc-300' : 'text-green-300'}`}
      >
        {searchText ? highlightText(rawText, searchText) : rawText}
      </pre>
    </div>
  );
}

// Need React for JSX
import React from 'react';
