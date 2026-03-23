/**
 * Empty state component
 * Displays contextual messages when there's no content
 */

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 text-center ${className}`}>
      {icon && <div className="text-5xl mb-4 text-zinc-500">{icon}</div>}
      <h3 className="text-base font-semibold text-zinc-300 mb-1">{title}</h3>
      {description && <p className="text-sm text-zinc-500 max-w-xs">{description}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Specific empty states for common scenarios
 */
export function NoFilesEmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <EmptyState
      icon="📂"
      title="暂无保存的文件"
      description="上传 .jsonl 文件即可开始使用"
      action={{ label: '上传文件', onClick: onUpload }}
    />
  );
}

export function NoSearchResultsEmptyState({ searchText }: { searchText: string }) {
  return (
    <EmptyState
      icon="🔍"
      title="未找到匹配项"
      description={`没有包含 "${searchText}" 的行`}
    />
  );
}

export function EmptyFileEmptyState() {
  return (
    <EmptyState
      icon="📄"
      title="文件为空"
      description="该文件不包含任何 JSON 行"
    />
  );
}
