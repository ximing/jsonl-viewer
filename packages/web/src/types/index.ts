/**
 * Core type definitions for JSONL Viewer application
 */

/**
 * Represents a single opened file with its data and metadata
 */
export interface FileData {
  id: string; // 唯一标识（UUID）
  name: string; // 文件名（可重命名）
  originalName: string; // 原始文件名
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lines: any[]; // 原始 JSON 数据
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  filteredLines: any[]; // 过滤后的数据
  searchText: string; // 该文件的搜索关键词
  sortOrder: 'asc' | 'desc'; // 排序顺序
  createdAt: number; // 上传时间戳
  updatedAt: number; // 最后修改时间戳
  size: number; // 文件大小（字节）
  lineCount: number; // 行数
}

/**
 * Represents the layout structure of panes (supports recursive tree structure)
 */
export interface PaneLayout {
  id: string; // 唯一标识
  type: 'tab' | 'split'; // 面板类型：Tab 组或分割容器
  // Tab 模式
  fileIds?: string[]; // 该面板包含的文件（Tab 组）
  activeFileId?: string; // 当前活跃的文件 ID
  // Split 模式（递归树形结构）
  direction?: 'row' | 'column'; // 分割方向
  children?: PaneLayout[]; // 子面板（支持嵌套分割）
  size: number; // 占比（百分比 0-100）
}

/**
 * Represents the global application state
 */
export interface AppState {
  files: FileData[]; // 所有打开的文件
  layout: PaneLayout; // 根布局节点（树形结构）
  viewMode: 'raw' | 'pretty'; // 全局视图模式
  theme: 'dark'; // 全局主题
}

/**
 * Worker communication - request from main thread
 */
export interface ParseRequest {
  type: 'parse';
  content: string;
  fileId: string;
}

/**
 * Worker communication - progress message
 */
export interface ProgressMessage {
  type: 'progress';
  fileId: string;
  percent: number;
  parsedLines: number;
}

/**
 * Worker communication - completion message
 */
export interface CompleteMessage {
  type: 'complete';
  fileId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lines: any[];
  errors: Array<{ line: number; error: string }>;
}

/**
 * Worker communication - error message
 */
export interface ErrorMessage {
  type: 'error';
  fileId: string;
  error: string;
}

/**
 * Union type for all worker messages
 */
export type WorkerMessage = ProgressMessage | CompleteMessage | ErrorMessage;

/**
 * Upload progress tracking
 */
export interface UploadProgress {
  fileId: string;
  fileName: string;
  percent: number;
  status: 'pending' | 'parsing' | 'saving' | 'complete' | 'error';
  error?: string;
}

/**
 * File drop zone information
 */
export interface DropZoneInfo {
  active: boolean;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

/**
 * Keyboard navigation state
 */
export interface KeyboardState {
  isCtrlPressed: boolean;
  isShiftPressed: boolean;
  isAltPressed: boolean;
}
