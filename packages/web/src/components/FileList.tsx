/**
 * FileList component
 * Shows the list of open files in the sidebar
 */

import { FileData } from '../types';
import { FileItem } from './FileItem';
import { NoFilesEmptyState } from './EmptyState';

interface FileListProps {
  files: FileData[];
  activeFileId?: string;
  onOpen: (fileId: string) => void;
  onRename: (fileId: string, newName: string) => void;
  onDelete: (fileId: string) => void;
  onExport: (fileId: string) => void;
  onUpload: () => void;
}

export function FileList({
  files,
  activeFileId,
  onOpen,
  onRename,
  onDelete,
  onExport,
  onUpload,
}: FileListProps) {
  if (files.length === 0) {
    return <NoFilesEmptyState onUpload={onUpload} />;
  }

  return (
    <div className="flex flex-col gap-1 p-2">
      {files.map((file) => (
        <FileItem
          key={file.id}
          file={file}
          isActive={file.id === activeFileId}
          onOpen={onOpen}
          onRename={onRename}
          onDelete={onDelete}
          onExport={onExport}
        />
      ))}
    </div>
  );
}
