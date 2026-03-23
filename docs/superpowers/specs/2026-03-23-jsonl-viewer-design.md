---
name: JSONL Viewer 设计文档
description: 基于 React + Nginx 的 JSONL 文件查看器，支持 PWA、多文件并行展示、拖拽分栏、IndexedDB 持久化
type: design
date: 2026-03-23
---

# JSONL Viewer 设计文档

## 项目概述

构建一个现代化的 JSONL（JSON Lines）文件查看器，支持 PWA 离线使用、多文件并行展示、拖拽分栏布局、本地持久化存储等功能。

### 核心特性

- **PWA 支持** - 可安装为原生应用，支持所有设备
- **拖拽上传** - 拖拽 .jsonl 文件即可打开
- **快速过滤** - 文本搜索，跨所有 JSON 对象
- **虚拟滚动** - 高效处理数千行数据
- **双视图模式** - 原始/格式化 JSON 切换
- **排序控制** - 升序/降序切换
- **暗色主题** - 护眼的暗色界面
- **多文件并行** - 同时打开多个文件，支持 Tab 和分栏布局
- **本地持久化** - IndexedDB 存储，刷新后数据保留
- **文件管理** - 重命名、删除、导出功能

### 技术约束

- 使用 GitHub Actions 构建 Docker 镜像
- 前端：TypeScript + React
- 服务器：Nginx（静态文件服务）
- 工程能力：pnpm workspace

## 架构设计

### 整体架构

**方案选择：纯前端 SPA + Nginx 静态服务器**

- 前端：React 18 + TypeScript + Vite 7.x
- 服务器：Nginx（仅提供静态文件服务）
- 部署：单个 Docker 镜像，多阶段构建

**选择理由：**
1. 架构简单，维护成本低
2. 性能最优（无需 Node.js 运行时）
3. Docker 镜像体积小（~50MB）
4. 资源消耗少
5. 完全符合需求（服务器只需提供静态文件）

### 项目结构

```
jsonl-viewer/
├── .github/
│   └── workflows/
│       └── docker-build.yml       # GitHub Actions 构建 Docker 镜像
├── packages/
│   └── web/                       # React 前端应用
│       ├── src/
│       │   ├── components/        # React 组件
│       │   ├── contexts/          # Context 状态管理
│       │   ├── hooks/             # 自定义 Hooks
│       │   ├── utils/             # 工具函数
│       │   ├── types/             # TypeScript 类型定义
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── public/
│       │   ├── icons/             # PWA 图标
│       │   └── manifest.json      # PWA manifest
│       ├── package.json
│       ├── vite.config.ts
│       └── tsconfig.json
├── docker/
│   ├── Dockerfile                 # 多阶段构建
│   └── nginx.conf                 # Nginx 配置
├── pnpm-workspace.yaml
├── package.json                   # 根 package.json
├── eslint.config.js               # ESLint 9 配置（扁平配置）
├── .prettierrc                    # Prettier 配置
├── .prettierignore                # Prettier 忽略文件
├── .gitignore
└── README.md
```

### 技术栈

**前端框架与工具：**
- React 18 + TypeScript
- Vite 7.x（构建工具）
- Tailwind CSS（样式框架）
- @tanstack/react-virtual（虚拟滚动）
- idb（IndexedDB 封装库）
- vite-plugin-pwa（PWA 支持）
- dnd-kit（拖拽功能）
- framer-motion（动画）

**代码质量工具：**
- ESLint 9（扁平配置）
- Prettier（代码格式化）
- TypeScript 严格模式

**Web 服务器：**
- Nginx（生产环境）

**容器化：**
- Docker multi-stage build

**包管理：**
- pnpm workspace

## 核心功能设计

### 1. 文件处理流程

#### 单文件处理
```
用户拖拽 .jsonl 文件
  ↓
File API 读取文件内容
  ↓
逐行解析 JSON（split('\n') + JSON.parse）
  ↓
存储到 IndexedDB
  ↓
渲染到虚拟滚动列表
```

#### 多文件处理
```
用户拖拽多个 .jsonl 文件
  ↓
File API 并行读取所有文件
  ↓
每个文件独立解析为 JSON 数组
  ↓
存储为文件对象数组并保存到 IndexedDB
  ↓
默认以 Tab 模式显示
  ↓
可拖拽 Tab 到侧边/底部形成分栏布局
```

#### 文件大小限制
- 单文件最大：1万行 / 50MB
- 打开文件总数：10 个
- IndexedDB 总存储：100MB

### 2. 状态管理

使用 React Context + useReducer 管理应用状态。

#### 数据类型定义

```typescript
interface FileData {
  id: string;              // 唯一标识（UUID）
  name: string;            // 文件名（可重命名）
  originalName: string;    // 原始文件名
  lines: any[];            // 原始 JSON 数据
  filteredLines: any[];    // 过滤后的数据
  searchText: string;      // 该文件的搜索关键词
  sortOrder: 'asc' | 'desc';
  createdAt: number;       // 上传时间戳
  updatedAt: number;       // 最后修改时间戳
  size: number;            // 文件大小（字节）
  lineCount: number;       // 行数
}

interface PaneLayout {
  id: string;
  type: 'tab' | 'split';   // 面板类型：Tab 组或分割容器
  // Tab 模式
  fileIds?: string[];      // 该面板包含的文件（Tab 组）
  // Split 模式（递归树形结构）
  direction?: 'row' | 'column';  // 分割方向
  children?: PaneLayout[]; // 子面板（支持嵌套分割）
  size: number;            // 占比（百分比）
}

interface AppState {
  files: FileData[];       // 所有打开的文件
  layout: PaneLayout;      // 根布局节点（树形结构）
  viewMode: 'raw' | 'pretty';  // 全局视图模式
  theme: 'dark';           // 全局主题
}
```

### 3. 多文件并行展示

#### UI 布局设计

**混合模式（Tab + 分栏）：**

```
┌─────────────┬──────────────────────┐
│             │                      │
│  文件列表    │   文件查看器          │
│  (侧边栏)   │   (Tab + 分栏)       │
│             │                      │
│  - file1    │  ┌─Tab1─┬─Tab2─┐    │
│  - file2    │  │             │    │
│  - file3    │  │   内容区     │    │
│             │  │             │    │
│  [+ 上传]   │  └─────────────┘    │
│             │                      │
└─────────────┴──────────────────────┘
```

**默认模式（Tab）：**
- 所有文件在一个面板中以 Tab 显示
- Tab 栏支持横向滚动（文件多时）
- 每个 Tab 显示文件名 + 关闭按钮

**拖拽分栏：**
- 拖拽 Tab 到屏幕边缘（上/下/左/右）显示 Drop Zone
- 释放后创建新面板，形成分栏
- 支持嵌套分割（最多 4 个面板）
- 面板间可调整大小（拖拽分割线）

**面板功能：**
- 每个面板独立的虚拟滚动
- 每个文件独立的搜索框、过滤和排序
- 全局共享：viewMode、theme

#### 布局持久化
- 使用 localStorage 保存布局配置
- 刷新后恢复上次的分栏状态

### 4. 关键功能实现

#### 拖拽上传
- 使用 `onDrop` + `onDragOver` 事件
- 支持多文件选择和拖拽
- 验证文件扩展名（.jsonl）
- 显示拖拽悬停效果
- 显示上传进度（大文件时）
- 文件名去重处理：如 `file.jsonl` 已存在，则命名为 `file (2).jsonl`，依次递增

#### 文本过滤
- 每个文件独立的搜索框
- 使用 `JSON.stringify()` 将对象转为字符串
- 使用 `toLowerCase()` 进行不区分大小写的匹配
- Debounce 300ms 防抖
- 高亮匹配文本

#### 虚拟滚动
- 使用 `@tanstack/react-virtual`
- 每个面板独立滚动实例
- 固定行高模式（raw 模式：80px/行）
- 动态行高支持（pretty 模式）：
  - 使用 `@tanstack/react-virtual` 的 `estimateSize` 功能
  - 初始预估高度：100px
  - 渲染后测量实际高度并缓存
  - 滚动时动态调整位置
- 仅渲染可见区域 + 上下缓冲区（overscan: 5 行）

#### 双视图模式
- **Raw 模式**：`<pre>{JSON.stringify(line)}</pre>`
- **Pretty 模式**：`<pre>{JSON.stringify(line, null, 2)}</pre>` + 语法高亮
- 全局切换按钮

#### 排序控制
- 按行号排序（原始顺序 vs 倒序）
- 每个文件独立的排序控制（支持不同文件使用不同排序）
- 切换按钮在每个文件的工具栏中

#### 大文件解析（Web Worker）

**问题：** 大文件（接近 1万行）的 JSON 解析可能阻塞主线程，导致 UI 卡顿。

**解决方案：** 使用 Web Worker 在后台线程解析文件

**架构设计：**
```
主线程                          Worker 线程
  ↓                               ↓
读取文件内容（File API）
  ↓
postMessage(fileContent) ────→  接收文件内容
                                  ↓
                                逐行解析 JSON
                                  ↓
                                每 1000 行报告进度
                                  ↓
onMessage(progress) ←──────── postMessage({ type: 'progress', percent: 50 })
  ↓
更新进度条
                                  ↓
                                解析完成
                                  ↓
onMessage(result) ←────────── postMessage({ type: 'complete', lines: [...] })
  ↓
存储到 IndexedDB
```

**通信协议：**
```typescript
// 主线程 → Worker
interface ParseRequest {
  type: 'parse';
  content: string;
  fileId: string;
}

// Worker → 主线程
interface ProgressMessage {
  type: 'progress';
  fileId: string;
  percent: number;
  parsedLines: number;
}

interface CompleteMessage {
  type: 'complete';
  fileId: string;
  lines: any[];
  errors: { line: number; error: string }[];
}

interface ErrorMessage {
  type: 'error';
  fileId: string;
  error: string;
}
```

**降级策略：**
- 文件小于 1000 行：直接在主线程解析（避免 Worker 开销）
- Worker 不可用：降级为主线程解析 + 显示警告

#### 拖拽分栏实现

**库选型：dnd-kit**
- 理由：
  - 轻量级（~30KB gzipped）
  - 性能优秀（基于 CSS transforms）
  - TypeScript 支持完善
  - 维护活跃（react-dnd 已不再积极维护）
  - 支持触摸屏和键盘操作

**拖拽交互流程：**
```
用户按住 Tab 开始拖拽
  ↓
Tab 显示半透明拖拽预览
  ↓
拖拽到屏幕边缘（距离边缘 < 50px）
  ↓
显示 Drop Zone 高亮区域（蓝色半透明遮罩）
  ↓
释放鼠标
  ↓
创建新的 PaneLayout 节点
  ↓
更新布局树结构
  ↓
动画过渡到新布局
```

**Drop Zone 设计：**
- 上边缘：水平分割，新面板在上方
- 下边缘：水平分割，新面板在下方
- 左边缘：垂直分割，新面板在左侧
- 右边缘：垂直分割，新面板在右侧
- 中心区域：合并到当前面板的 Tab 组

**视觉反馈：**
- 拖拽中：Tab 半透明（opacity: 0.5）+ 光标变为 `grabbing`
- Drop Zone 高亮：蓝色半透明遮罩（background: rgba(59, 130, 246, 0.2)）+ 边框（border: 2px dashed #3b82f6）
- 动画：使用 `framer-motion` 实现平滑的布局过渡（300ms ease-in-out）

### 5. IndexedDB 持久化存储

#### 数据库结构

```typescript
Database: jsonl-viewer
  ↓
Object Store: files
  - id (primary key, string)
  - name (string, 可重命名)
  - originalName (string, 原始文件名)
  - lines (array, JSON 数组)
  - createdAt (number, 时间戳)
  - updatedAt (number, 时间戳)
  - size (number, 字节)
  - lineCount (number, 行数)
```

#### 存储策略
- 上传文件后自动保存到 IndexedDB
- 支持最多 50 个文件或 100MB 总大小
- 超出限制时提示用户清理
- 使用 `idb` 库简化 API 操作
- 存储配额检测：使用 `navigator.storage.estimate()` API 检查可用空间
  ```typescript
  const estimate = await navigator.storage.estimate();
  const usagePercent = (estimate.usage / estimate.quota) * 100;
  if (usagePercent > 80) {
    // 提示用户清理
  }
  ```

#### 文件管理功能

**文件列表页面：**
- 显示所有已保存的文件
- 信息：文件名、行数、大小、上传时间
- 操作：打开、重命名、删除、导出

**重命名：**
- 双击文件名或点击重命名按钮
- 内联编辑，实时保存到 IndexedDB

**删除：**
- 单个删除（确认对话框）
- 批量删除（多选 + 批量操作）
- 清空全部（二次确认）

**导出：**
- 导出为原始 .jsonl 文件
- 使用 Blob + download API

#### UI 流程

**首次访问：**
- 显示欢迎页 + 拖拽上传区

**再次访问：**
- 显示文件管理页（左侧栏）
- 可快速打开最近文件
- 或继续上传新文件

## PWA 支持

### 核心功能
- **离线可用**：缓存应用外壳（HTML、CSS、JS）
- **安装到桌面**：支持 iOS、Android、Desktop 安装
- **应用图标**：多尺寸 icon（192x192、512x512）
- **启动画面**：自定义 splash screen
- **独立窗口**：以独立应用方式运行（无浏览器 UI）

### Service Worker 策略

```
应用资源（HTML/CSS/JS）：Cache First（优先缓存）
  ↓
用户数据（.jsonl 文件）：IndexedDB 持久化
  ↓
离线时：可查看所有已保存的文件
```

### Manifest 配置

```json
{
  "name": "JSONL Viewer",
  "short_name": "JSONL",
  "description": "Fast JSONL file viewer with filtering and virtual scrolling",
  "display": "standalone",
  "theme_color": "#1a1a1a",
  "background_color": "#1a1a1a",
  "orientation": "any",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### 实现方案
- 使用 `vite-plugin-pwa` (v0.20.x)
- 自动生成 Service Worker
- 自动注入 manifest
- 开发环境禁用（避免缓存干扰）

## 国际化（i18n）

**当前版本：** 仅支持中文界面

**未来计划（V2）：**
- 使用 `react-i18next` 实现多语言支持
- 支持语言：中文、英文
- 语言切换保存到 localStorage

## 错误处理与边界情况

### 1. 文件解析错误

**无效 JSON 行：**
- 跳过无法解析的行
- 在该行位置显示错误提示：`[Parse Error: Invalid JSON at line X]`
- 继续解析后续行
- 文件顶部显示警告：`⚠️ 3 lines failed to parse`

**空文件：**
- 显示提示：`文件为空，请上传包含数据的 .jsonl 文件`

**非 .jsonl 文件：**
- 拖拽时验证扩展名
- 拒绝并提示：`仅支持 .jsonl 文件`

### 2. 性能边界

**文件大小限制：**
- 单文件最大 1万行 / 50MB
- 超出时提示：`文件过大，建议使用前 10000 行预览`
- 提供选项：仅加载前 N 行

**内存管理：**
- 打开文件总数限制：10 个
- IndexedDB 总存储限制：100MB
- 超出时提示清理旧文件

### 3. 用户体验优化

**加载状态：**
- 文件读取时显示进度条
- 大文件解析时显示 loading spinner
- 防止 UI 阻塞（使用 Web Worker 解析大文件）

**空状态提示：**
- 无文件时：显示拖拽引导动画
- 搜索无结果：显示 "未找到匹配项"
- 文件列表为空：显示 "暂无保存的文件"

**操作反馈：**
- 文件上传成功：Toast 提示
- 删除操作：确认对话框
- 重命名：实时保存提示

### 4. 降级方案

**Service Worker 注册失败：**
- 应用仍可正常使用（非 PWA 模式）
- 控制台记录错误

### 5. 错误监控

**当前版本：** 仅使用浏览器控制台记录错误

**实现方式：**
- 使用 React Error Boundary 捕获组件错误
- 使用 `window.onerror` 捕获全局 JavaScript 错误
- 使用 `window.onunhandledrejection` 捕获未处理的 Promise 错误
- 错误信息记录到控制台，包含：错误类型、错误消息、堆栈跟踪、用户操作上下文

**未来计划（V2）：**
- 集成 Sentry 或其他错误监控服务
- 收集生产环境错误统计

## Docker 部署与 CI/CD

### Dockerfile（多阶段构建）

```dockerfile
# 阶段 1: 构建
FROM node:20-alpine AS builder
WORKDIR /app

# 安装 pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# 复制依赖文件
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/web/package.json ./packages/web/

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制源码并构建
COPY packages/web ./packages/web
RUN pnpm --filter web build

# 阶段 2: 生产镜像
FROM nginx:alpine
COPY --from=builder /app/packages/web/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Nginx 配置

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:;" always;

    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
```

### GitHub Actions 工作流

```yaml
name: Build and Push Docker Image

on:
  push:
    branches: [main]
    tags:
      - 'v*.*.*'  # 语义化版本标签（如 v1.0.0）
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Docker meta
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ secrets.DOCKER_USERNAME }}/jsonl-viewer
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}
            type=sha

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Login to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./docker/Dockerfile
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

**版本发布流程：**
```bash
# 创建语义化版本标签
git tag v1.0.0
git push origin v1.0.0

# 自动触发构建，生成以下镜像标签：
# - username/jsonl-viewer:v1.0.0
# - username/jsonl-viewer:1.0
# - username/jsonl-viewer:latest
# - username/jsonl-viewer:sha-abc1234
```

### 部署说明

**本地运行：**
```bash
# 构建镜像
docker build -t jsonl-viewer -f docker/Dockerfile .

# 运行容器
docker run -p 8080:80 jsonl-viewer

# 访问应用
open http://localhost:8080
```

**镜像大小预估：**
- 构建阶段：~500MB（临时，包含 Node.js 和依赖）
- 最终镜像：~50MB（仅 Nginx + 静态文件）

**环境变量：**
- 无需环境变量（纯静态应用）

## 组件划分

### 核心组件

```
App
├── FileManagerSidebar          # 文件管理侧边栏
│   ├── FileList                # 文件列表
│   ├── FileItem                # 文件项
│   └── UploadButton            # 上传按钮
│
├── ViewerLayout                # 查看器布局容器
│   ├── PaneContainer           # 面板容器（支持递归分割）
│   │   ├── TabBar              # Tab 标签栏
│   │   ├── FileViewer          # 文件查看器
│   │   └── ResizeHandle        # 分割线调整手柄
│   │
│   └── DropZone                # 拖拽分栏的 Drop Zone
│
├── FileViewer                  # 单个文件查看器
│   ├── Toolbar                 # 工具栏（搜索、视图切换、排序）
│   ├── VirtualList             # 虚拟滚动列表
│   └── LineItem                # 单行显示组件
│
├── WelcomePage                 # 欢迎页（首次访问）
├── EmptyState                  # 空状态提示
├── Toast                       # Toast 通知
└── ConfirmDialog               # 确认对话框
```

### 自定义 Hooks

```typescript
// IndexedDB 操作
useIndexedDB()

// 文件上传和解析
useFileUpload()

// 虚拟滚动
useVirtualScroll()

// 布局管理
useLayout()

// 搜索过滤
useSearch()
```

## 代码质量标准

### ESLint 9 配置

使用 ESLint 9 的扁平配置（Flat Config）格式。

**eslint.config.js：**
```javascript
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import prettierConfig from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'react': reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off', // React 18 不需要
      '@typescript-eslint/no-explicit-any': 'warn', // 允许 any 但警告
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  prettierConfig, // 禁用与 Prettier 冲突的规则
];
```

### Prettier 配置

**.prettierrc：**
```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "arrowParens": "always"
}
```

**.prettierignore：**
```
dist
node_modules
pnpm-lock.yaml
.github
docker
```

### TypeScript 配置

**tsconfig.json（严格模式）：**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* 严格模式 */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,

    /* 模块解析 */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* 路径别名 */
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 代码检查脚本

**package.json scripts：**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0",
    "lint:fix": "eslint . --ext ts,tsx --fix",
    "format": "prettier --write \"src/**/*.{ts,tsx,css,md}\"",
    "format:check": "prettier --check \"src/**/*.{ts,tsx,css,md}\"",
    "type-check": "tsc --noEmit",
    "check": "pnpm run type-check && pnpm run lint && pnpm run format:check"
  }
}
```

### Git Hooks（可选）

使用 `husky` + `lint-staged` 在提交前自动检查：

**package.json：**
```json
{
  "lint-staged": {
    "*.{ts,tsx}": [
      "eslint --fix",
      "prettier --write"
    ]
  }
}
```

## 开发计划

### 阶段 1：基础架构（1-2 天）
- [ ] 初始化 pnpm workspace
- [ ] 配置 Vite + React + TypeScript
- [ ] 配置 ESLint 9（扁平配置）+ Prettier
- [ ] 配置 Tailwind CSS
- [ ] 搭建基础组件结构
- [ ] 实现 Context 状态管理
- [ ] 配置 TypeScript 严格模式

### 阶段 2：核心功能（3-4 天）
- [ ] 实现文件拖拽上传
- [ ] 实现 JSONL 解析
- [ ] 实现虚拟滚动列表
- [ ] 实现搜索过滤
- [ ] 实现双视图模式
- [ ] 实现排序功能

### 阶段 3：多文件支持（2-3 天）
- [ ] 实现 Tab 布局
- [ ] 实现拖拽分栏
- [ ] 实现面板调整大小
- [ ] 实现布局持久化

### 阶段 4：持久化存储（2 天）
- [ ] 集成 IndexedDB（idb 库）
- [ ] 实现文件保存/加载
- [ ] 实现文件管理侧边栏
- [ ] 实现重命名/删除/导出

### 阶段 5：PWA 支持（1 天）
- [ ] 配置 vite-plugin-pwa
- [ ] 创建 manifest.json
- [ ] 设计应用图标
- [ ] 测试离线功能

### 阶段 6：错误处理与优化（1-2 天）
- [ ] 实现错误边界
- [ ] 实现加载状态
- [ ] 实现空状态提示
- [ ] 性能优化（Web Worker）

### 阶段 7：Docker 部署（1 天）
- [ ] 编写 Dockerfile
- [ ] 配置 Nginx
- [ ] 编写 GitHub Actions
- [ ] 测试部署流程

### 阶段 8：代码质量验证（最终阶段）
- [ ] 运行 `pnpm run type-check` 确保 TypeScript 无错误
- [ ] 运行 `pnpm run lint` 确保 ESLint 无错误
- [ ] 运行 `pnpm run format:check` 确保代码格式符合 Prettier 规范
- [ ] 修复所有类型错误和 lint 错误
- [ ] 确保 `pnpm run check` 完全通过

**总计：11-15 天**

## 项目完成标准

项目必须满足以下所有标准才能视为完成：

### 功能完整性
- ✅ 支持拖拽上传 .jsonl 文件
- ✅ 支持多文件并行展示
- ✅ 支持 Tab 和分栏布局（拖拽分栏）
- ✅ 支持文本搜索过滤
- ✅ 支持虚拟滚动（1万行流畅）
- ✅ 支持双视图模式（raw/pretty）
- ✅ 支持排序控制（升序/降序）
- ✅ 支持 IndexedDB 持久化
- ✅ 支持文件管理（重命名/删除/导出）
- ✅ 支持 PWA 安装
- ✅ 支持暗色主题

### 代码质量标准（必须全部通过）

**1. TypeScript 类型检查通过：**
```bash
pnpm run type-check
# 输出：✓ No TypeScript errors
```
- 所有 TypeScript 类型错误已修复
- 启用严格模式（strict: true）
- 无 `@ts-ignore` 或 `@ts-expect-error`（除非有充分理由并附注释）

**2. ESLint 检查通过：**
```bash
pnpm run lint
# 输出：✓ No linting errors
```
- 所有 ESLint 错误已修复
- 警告数量为 0（--max-warnings 0）
- 代码符合 ESLint 规则

**3. Prettier 格式检查通过：**
```bash
pnpm run format:check
# 输出：✓ All files formatted
```
- 所有文件已格式化
- 代码风格一致

**4. 综合检查通过：**
```bash
pnpm run check
# 等同于依次运行：type-check + lint + format:check
# 输出：✓ All checks passed
```

**5. 构建成功：**
```bash
pnpm run build
# 输出：✓ Build completed successfully
```
- 构建无错误
- 生成的 dist 目录包含所有必要文件

### 部署标准
- ✅ Docker 镜像构建成功
- ✅ GitHub Actions 工作流运行成功
- ✅ 本地 Docker 容器运行正常
- ✅ 应用可通过浏览器访问

### 性能标准
- 首次加载时间 < 2s
- 1万行文件解析时间 < 3s
- 虚拟滚动 FPS > 55
- Docker 镜像大小 < 60MB

### 最终验收清单

在提交项目前，必须确认以下所有项：

- [ ] 所有功能已实现并可正常使用
- [ ] `pnpm run type-check` 通过（0 errors）
- [ ] `pnpm run lint` 通过（0 errors, 0 warnings）
- [ ] `pnpm run format:check` 通过
- [ ] `pnpm run build` 成功
- [ ] Docker 镜像构建成功
- [ ] 本地测试通过（上传文件、搜索、分栏、PWA 安装等）
- [ ] 代码已提交到 git
- [ ] README.md 包含使用说明

**完成定义：** 所有上述验收清单项目打勾 ✅

## 技术风险与缓解

### 风险 1：大文件解析阻塞 UI
**缓解措施：**
- 使用 Web Worker 在后台线程解析
- 显示解析进度
- 分块解析（chunk-based parsing）

### 风险 2：虚拟滚动性能问题
**缓解措施：**
- 使用成熟的 `@tanstack/react-virtual` 库
- 固定行高优化（raw 模式）
- 合理设置缓冲区大小

### 风险 3：IndexedDB 存储配额不足
**缓解措施：**
- 提前检测存储配额
- 提示用户清理旧文件
- 设置合理的存储上限

### 风险 4：拖拽分栏实现复杂度高
**缓解措施：**
- 使用成熟的拖拽库（dnd-kit）
- 限制最大面板数量（4 个）
- 提供简化的布局预设

## 未来扩展

### 可选功能（V2）
- 支持更多文件格式（CSV、JSON、NDJSON）
- 支持列级别的过滤和排序
- 支持导出为其他格式
- 支持文件对比功能
- 支持云端同步（可选）
- 支持主题切换（亮色主题）
- 支持自定义语法高亮配色

### 性能优化（V2）
- 使用 IndexedDB 索引加速搜索
- 实现增量加载（超大文件）
- 使用 WebAssembly 加速解析

---

**文档版本：** 1.0
**最后更新：** 2026-03-23
**作者：** Claude Sonnet 4.6
