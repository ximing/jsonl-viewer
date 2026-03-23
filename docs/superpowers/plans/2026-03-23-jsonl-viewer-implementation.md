# JSONL Viewer 实现计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个支持 PWA、多文件并行展示、拖拽分栏、IndexedDB 持久化的 JSONL 文件查看器

**Architecture:** 纯前端 SPA（React + TypeScript + Vite）+ Nginx 静态服务器 + Docker 部署。使用 Context + useReducer 管理状态，@tanstack/react-virtual 实现虚拟滚动，dnd-kit 实现拖拽，idb 封装 IndexedDB 操作，vite-plugin-pwa 提供 PWA 支持。

**Tech Stack:** React 18, TypeScript, Vite 7.x, Tailwind CSS, @tanstack/react-virtual, dnd-kit, idb, vite-plugin-pwa, ESLint 9, Prettier

**Spec Document:** `docs/superpowers/specs/2026-03-23-jsonl-viewer-design.md`

---

## 实现策略

本计划分为 8 个主要阶段，每个阶段产出可工作的软件增量：

1. **项目初始化** - 配置工具链和代码质量工具
2. **核心数据层** - 类型、状态管理、IndexedDB
3. **文件处理** - 上传、解析（Web Worker）、持久化
4. **基础 UI** - 欢迎页、文件列表、通用组件
5. **文件查看器** - 虚拟滚动、搜索、排序、双视图
6. **布局系统** - Tab、分栏、拖拽（dnd-kit）
7. **PWA 与部署** - PWA 配置、Docker、GitHub Actions
8. **质量保证** - 类型检查、Lint、格式化、最终验收

每个阶段结束时都会进行代码质量检查（type-check + lint + format）并提交。

---

## Chunk 1: 项目初始化与配置

### Task 1: 初始化 pnpm workspace

**Files:**
- Create: `pnpm-workspace.yaml`
- Create: `package.json`
- Create: `.gitignore`

- [ ] **创建 pnpm-workspace.yaml**
```yaml
packages:
  - 'packages/*'
```

- [ ] **创建根 package.json**
```json
{
  "name": "jsonl-viewer",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "pnpm --filter web dev",
    "build": "pnpm --filter web build",
    "check": "pnpm --filter web check"
  }
}
```

- [ ] **创建 .gitignore**
```
node_modules
dist
*.local
.DS_Store
pnpm-lock.yaml
```

- [ ] **提交**
```bash
git add .
git commit -m "chore: initialize pnpm workspace"
```

---

### Task 2: 创建 Web 应用基础

**Files:**
- Create: `packages/web/package.json`
- Create: `packages/web/index.html`
- Create: `packages/web/vite.config.ts`
- Create: `packages/web/tsconfig.json`
- Create: `packages/web/src/main.tsx`
- Create: `packages/web/src/App.tsx`
- Create: `packages/web/src/index.css`

- [ ] **创建目录结构**
```bash
mkdir -p packages/web/{src,public/icons}
```

- [ ] **创建 packages/web/package.json**（参考设计文档中的依赖列表）

- [ ] **创建 vite.config.ts**（包含 PWA 插件配置）

- [ ] **创建 tsconfig.json**（启用严格模式）

- [ ] **创建 index.html**

- [ ] **创建 main.tsx 和 App.tsx**（基础 React 应用）

- [ ] **安装依赖**
```bash
cd packages/web && pnpm install
```

- [ ] **测试开发服务器**
```bash
pnpm run dev
```
预期：http://localhost:5173 显示应用

- [ ] **提交**
```bash
git add packages/web
git commit -m "feat: create web app basic structure"
```

---

### Task 3: 配置 Tailwind CSS

**Files:**
- Create: `packages/web/tailwind.config.js`
- Create: `packages/web/postcss.config.js`
- Modify: `packages/web/src/index.css`

- [ ] **配置 Tailwind**（参考设计文档中的配置）

- [ ] **添加暗色主题样式到 index.css**

- [ ] **测试样式**
```bash
pnpm run dev
```

- [ ] **提交**
```bash
git add .
git commit -m "chore: configure Tailwind CSS"
```

---

### Task 4: 配置 ESLint 9 和 Prettier

**Files:**
- Create: `packages/web/eslint.config.js`
- Create: `packages/web/.prettierrc`
- Create: `packages/web/.prettierignore`

- [ ] **创建 ESLint 9 扁平配置**（参考设计文档）

- [ ] **创建 Prettier 配置**

- [ ] **运行检查**
```bash
pnpm run check
```
预期：✓ All checks passed

- [ ] **提交**
```bash
git add .
git commit -m "chore: configure ESLint 9 and Prettier"
```

---

## Chunk 2: 核心数据层

### Task 5: 定义类型系统

**Files:**
- Create: `packages/web/src/types/index.ts`

- [ ] **定义所有核心类型**（FileData, PaneLayout, AppState 等，参考设计文档）

- [ ] **运行类型检查**
```bash
pnpm run type-check
```

- [ ] **提交**
```bash
git add src/types
git commit -m "feat: define global types"
```

---

### Task 6: 实现全局状态管理

**Files:**
- Create: `packages/web/src/contexts/AppContext.tsx`
- Modify: `packages/web/src/App.tsx`

- [ ] **创建 AppContext**（Context + useReducer，参考设计文档）

- [ ] **实现 reducer actions**（ADD_FILE, REMOVE_FILE, UPDATE_FILE 等）

- [ ] **在 App.tsx 中集成 AppProvider**

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/contexts src/App.tsx
git commit -m "feat: implement global state management"
```

---

### Task 7: 初始化 IndexedDB

**Files:**
- Create: `packages/web/src/utils/db.ts`
- Create: `packages/web/src/hooks/useIndexedDB.ts`

- [ ] **创建 db.ts**（使用 idb 初始化数据库）

- [ ] **创建 useIndexedDB hook**（CRUD 操作 + 存储配额检测）

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/utils/db.ts src/hooks/useIndexedDB.ts
git commit -m "feat: initialize IndexedDB with CRUD operations"
```

---

## Chunk 3: 文件处理

### Task 8: 创建文件工具函数

**Files:**
- Create: `packages/web/src/utils/file.ts`

- [ ] **实现工具函数**（generateUniqueId, formatFileSize, getUniqueName, validateJsonlFile, readFileAsText）

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/utils/file.ts
git commit -m "feat: create file utility functions"
```

---

### Task 9: 实现 Web Worker 解析器

**Files:**
- Create: `packages/web/src/workers/jsonl-parser.worker.ts`
- Create: `packages/web/src/hooks/useFileWorker.ts`

- [ ] **创建 Worker**（解析 JSONL，支持进度报告）

- [ ] **创建 useFileWorker hook**（封装 Worker 通信）

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/workers src/hooks/useFileWorker.ts
git commit -m "feat: implement Web Worker for JSONL parsing"
```

---

### Task 10: 实现文件上传

**Files:**
- Create: `packages/web/src/hooks/useFileUpload.ts`

- [ ] **创建 useFileUpload hook**（集成文件验证、Worker 解析、IndexedDB 保存）

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/hooks/useFileUpload.ts
git commit -m "feat: implement file upload with parsing and persistence"
```

---

## Chunk 4: 基础 UI 组件

### Task 11: 创建通用 UI 组件

**Files:**
- Create: `packages/web/src/components/common/Toast.tsx`
- Create: `packages/web/src/components/common/ConfirmDialog.tsx`
- Create: `packages/web/src/components/common/EmptyState.tsx`
- Create: `packages/web/src/components/ErrorBoundary.tsx`

- [ ] **创建 Toast 组件**（使用 framer-motion 动画）

- [ ] **创建 ConfirmDialog 组件**

- [ ] **创建 EmptyState 组件**

- [ ] **创建 ErrorBoundary 组件**

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/common src/components/ErrorBoundary.tsx
git commit -m "feat: create common UI components"
```

---

### Task 12: 创建欢迎页

**Files:**
- Create: `packages/web/src/components/WelcomePage.tsx`
- Modify: `packages/web/src/App.tsx`

- [ ] **创建 WelcomePage**（拖拽上传 + 文件选择）

- [ ] **在 App.tsx 中集成 WelcomePage**

- [ ] **测试拖拽上传功能**
```bash
pnpm run dev
```
预期：可以拖拽 .jsonl 文件上传

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/WelcomePage.tsx src/App.tsx
git commit -m "feat: create WelcomePage with drag-and-drop upload"
```

---

### Task 13: 创建文件管理侧边栏

**Files:**
- Create: `packages/web/src/components/FileManagerSidebar/index.tsx`
- Create: `packages/web/src/components/FileManagerSidebar/FileList.tsx`
- Create: `packages/web/src/components/FileManagerSidebar/FileItem.tsx`

- [ ] **创建 FileManagerSidebar**（显示文件列表）

- [ ] **创建 FileList 和 FileItem**（支持重命名、删除、导出）

- [ ] **在 App.tsx 中集成**

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/FileManagerSidebar
git commit -m "feat: create file manager sidebar"
```

---

## Chunk 5: 文件查看器

### Task 14: 实现虚拟滚动列表

**Files:**
- Create: `packages/web/src/components/FileViewer/index.tsx`
- Create: `packages/web/src/components/FileViewer/VirtualList.tsx`
- Create: `packages/web/src/components/FileViewer/LineItem.tsx`

- [ ] **创建 VirtualList**（使用 @tanstack/react-virtual）

- [ ] **创建 LineItem**（支持 raw 和 pretty 模式）

- [ ] **创建 FileViewer 容器**

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/FileViewer
git commit -m "feat: implement virtual scrolling list"
```

---

### Task 15: 实现工具栏（搜索、视图、排序）

**Files:**
- Create: `packages/web/src/components/FileViewer/Toolbar.tsx`

- [ ] **创建 Toolbar**（搜索框、视图切换、排序按钮）

- [ ] **实现搜索过滤逻辑**（debounce 300ms）

- [ ] **实现排序逻辑**

- [ ] **测试功能**
```bash
pnpm run dev
```

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/FileViewer/Toolbar.tsx
git commit -m "feat: implement toolbar with search, view mode, and sorting"
```

---

## Chunk 6: 布局系统（Tab 和分栏）

### Task 16: 实现 Tab 布局

**Files:**
- Create: `packages/web/src/components/ViewerLayout/index.tsx`
- Create: `packages/web/src/components/ViewerLayout/TabBar.tsx`
- Create: `packages/web/src/components/ViewerLayout/PaneContainer.tsx`

- [ ] **创建 TabBar**（显示文件 Tabs）

- [ ] **创建 PaneContainer**（递归渲染布局树）

- [ ] **创建 ViewerLayout 容器**

- [ ] **在 App.tsx 中集成**

- [ ] **测试 Tab 切换**
```bash
pnpm run dev
```

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/ViewerLayout
git commit -m "feat: implement Tab layout"
```

---

### Task 17: 实现拖拽分栏

**Files:**
- Create: `packages/web/src/components/ViewerLayout/DropZone.tsx`
- Create: `packages/web/src/components/ViewerLayout/ResizeHandle.tsx`
- Modify: `packages/web/src/components/ViewerLayout/TabBar.tsx`

- [ ] **集成 dnd-kit**

- [ ] **创建 DropZone**（显示拖拽目标区域）

- [ ] **实现拖拽逻辑**（Tab 拖拽到边缘创建分栏）

- [ ] **创建 ResizeHandle**（调整面板大小）

- [ ] **测试拖拽分栏**
```bash
pnpm run dev
```

- [ ] **运行检查**
```bash
pnpm run check
```

- [ ] **提交**
```bash
git add src/components/ViewerLayout
git commit -m "feat: implement drag-and-drop split pane layout"
```

---

## Chunk 7: PWA 与部署

### Task 18: 配置 PWA

**Files:**
- Modify: `packages/web/vite.config.ts`
- Create: `packages/web/public/icons/icon-192.png`
- Create: `packages/web/public/icons/icon-512.png`

- [ ] **配置 vite-plugin-pwa**（已在 Task 2 中完成基础配置）

- [ ] **创建 PWA 图标**（192x192 和 512x512）

- [ ] **测试 PWA 安装**
```bash
pnpm run build
pnpm run preview
```
预期：可以在浏览器中安装 PWA

- [ ] **提交**
```bash
git add public/icons vite.config.ts
git commit -m "feat: configure PWA with icons"
```

---

### Task 19: 创建 Docker 部署

**Files:**
- Create: `docker/Dockerfile`
- Create: `docker/nginx.conf`

- [ ] **创建 Dockerfile**（多阶段构建，参考设计文档）

- [ ] **创建 nginx.conf**（包含安全头，参考设计文档）

- [ ] **测试 Docker 构建**
```bash
docker build -t jsonl-viewer -f docker/Dockerfile .
docker run -p 8080:80 jsonl-viewer
```
预期：http://localhost:8080 可访问

- [ ] **提交**
```bash
git add docker
git commit -m "feat: create Docker deployment configuration"
```

---

### Task 20: 配置 GitHub Actions

**Files:**
- Create: `.github/workflows/docker-build.yml`

- [ ] **创建 GitHub Actions 工作流**（参考设计文档中的配置）

- [ ] **提交**
```bash
git add .github
git commit -m "ci: add GitHub Actions for Docker build"
```

---

## Chunk 8: 质量保证与完成

### Task 21: 全面代码质量检查

- [ ] **运行 TypeScript 类型检查**
```bash
pnpm run type-check
```
预期：✓ No TypeScript errors

- [ ] **运行 ESLint**
```bash
pnpm run lint
```
预期：✓ No linting errors (0 errors, 0 warnings)

- [ ] **运行 Prettier 格式检查**
```bash
pnpm run format:check
```
预期：✓ All files formatted

- [ ] **运行综合检查**
```bash
pnpm run check
```
预期：✓ All checks passed

- [ ] **修复所有发现的问题**

- [ ] **提交修复**
```bash
git add .
git commit -m "fix: resolve all type and lint errors"
```

---

### Task 22: 构建验证

- [ ] **运行生产构建**
```bash
pnpm run build
```
预期：✓ Build completed successfully

- [ ] **检查构建产物**
```bash
ls -lh packages/web/dist
```
预期：包含 index.html, assets/ 等文件

- [ ] **测试生产预览**
```bash
pnpm run preview
```
预期：应用正常运行

- [ ] **提交（如有必要）**

---

### Task 23: 功能验收测试

- [ ] **测试文件上传**
  - 拖拽 .jsonl 文件
  - 点击按钮上传文件
  - 上传多个文件

- [ ] **测试文件查看**
  - 虚拟滚动流畅性
  - 搜索过滤功能
  - 排序功能
  - Raw/Pretty 视图切换

- [ ] **测试布局功能**
  - Tab 切换
  - 拖拽分栏
  - 调整面板大小

- [ ] **测试文件管理**
  - 重命名文件
  - 删除文件
  - 导出文件
  - 刷新后数据保留（IndexedDB）

- [ ] **测试 PWA**
  - 安装到桌面
  - 离线访问

- [ ] **记录所有发现的问题并修复**

---

### Task 24: 创建 README

**Files:**
- Create: `README.md`

- [ ] **编写 README**（包含项目介绍、功能列表、开发指南、部署说明）

- [ ] **提交**
```bash
git add README.md
git commit -m "docs: add README"
```

---

### Task 25: 最终验收

- [ ] **检查最终验收清单**（参考设计文档中的"项目完成标准"）
  - [ ] 所有功能已实现
  - [ ] `pnpm run type-check` 通过
  - [ ] `pnpm run lint` 通过
  - [ ] `pnpm run format:check` 通过
  - [ ] `pnpm run build` 成功
  - [ ] Docker 镜像构建成功
  - [ ] 本地测试通过
  - [ ] 代码已提交到 git
  - [ ] README.md 完整

- [ ] **创建最终提交**
```bash
git add .
git commit -m "chore: final release preparation"
```

- [ ] **创建 git tag**
```bash
git tag v1.0.0
git push origin v1.0.0
```

---

## 实现完成 ✅

所有任务完成后，项目应满足设计文档中定义的所有功能和质量标准。

