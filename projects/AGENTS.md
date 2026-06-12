# 项目上下文

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **数据库**: Supabase (PostgreSQL)
- **AI**: coze-coding-dev-sdk (LLM 翻译)

## 项目概述

和訳 — 日语沉浸式翻译器，支持划选即译、假名注音、中日双向翻译。

核心功能：
- **划选翻译 Tab**: 粘贴日文内容，划选文本后悬浮气泡显示翻译+假名注音；支持自动/手动触发模式切换；默认整句模式可切换为精确模式
- **快速翻译 Tab**: 输入框支持中日双向即时翻译，Enter 快速提交
- **历史记录 Tab**: 持久保存翻译记录，支持关键词搜索和靠谱/不靠谱反馈
- **暗色科技风 UI**: 深色背景+荧光青色高亮

## 目录结构

```
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── translate/route.ts       # 翻译 API（SSE 流式输出）
│   │   │   ├── history/route.ts         # 历史记录 CRUD + 搜索
│   │   │   └── history/[id]/feedback/   # 反馈更新 API
│   │   ├── layout.tsx                   # 根布局（暗色主题）
│   │   ├── page.tsx                     # 主页（三 Tab 布局）
│   │   └── globals.css                  # 全局样式（暗色科技主题）
│   ├── components/
│   │   ├── translator/
│   │   │   ├── selection-translator.tsx  # 划选翻译组件
│   │   │   ├── quick-translator.tsx      # 快速翻译组件
│   │   │   ├── history-tab.tsx           # 历史记录组件
│   │   │   └── use-translation.ts        # 翻译 Hook（流式处理）
│   │   └── ui/                          # Shadcn UI 组件库
│   ├── hooks/
│   ├── lib/
│   │   └── utils.ts
│   ├── storage/database/
│   │   ├── supabase-client.ts           # Supabase 客户端
│   │   └── shared/schema.ts             # Drizzle 表结构定义
│   └── server.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

## 包管理规范

**仅允许使用 pnpm** 作为包管理器，**严禁使用 npm 或 yarn**。

## 开发规范

### 编码规范

- 默认按 TypeScript `strict` 心智写代码；优先复用当前作用域已声明的变量、函数、类型和导入，禁止引用未声明标识符或拼错变量名。
- 禁止隐式 `any` 和 `as any`；函数参数、返回值、解构项、事件对象、`catch` 错误在使用前应有明确类型或先完成类型收窄，并清理未使用的变量和导入。

### next.config 配置规范

- 配置的路径不要写死绝对路径，必须使用 path.resolve(__dirname, ...)、import.meta.dirname 或 process.cwd() 动态拼接。

### Hydration 问题防范

1. 严禁在 JSX 渲染逻辑中直接使用 typeof window、Date.now()、Math.random() 等动态数据。**必须使用 'use client' 并配合 useEffect + useState 确保动态内容仅在客户端挂载后渲染**；同时严禁非法 HTML 嵌套（如 <p> 嵌套 <div>）。
2. **禁止使用 head 标签**，优先使用 metadata。

## UI 设计与组件规范 (UI & Styling Standards)

- 项目采用 shadcn/ui 组件库，位于 `src/components/ui/` 目录下
- 暗色科技风主题：深蓝黑背景 + 荧光青色 (neon) 高亮
- 自定义 CSS 变量：`--neon`（荧光色）、`--neon-dim`（暗荧光色）、`--surface`（卡片背景）、`--surface-light`（浅卡片背景）

## API 接口清单

| 接口 | 方法 | 功能 |
|------|------|------|
| `/api/translate` | POST | SSE 流式翻译（参数: text, direction） |
| `/api/history` | GET | 获取翻译历史（参数: keyword, page, pageSize, direction） |
| `/api/history` | POST | 创建翻译记录（参数: source_text, translated_text, reading, direction） |
| `/api/history/[id]/feedback` | PATCH | 更新反馈（参数: feedback: "good"\|"bad"） |

## 数据库表

### translation_history

| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) | UUID 主键 |
| source_text | text | 原文 |
| translated_text | text | 翻译 |
| reading | text | 假名注音 |
| direction | varchar(10) | 翻译方向 (ja2zh/zh2ja) |
| feedback | varchar(10) | 反馈 (good/bad/null) |
| created_at | timestamptz | 创建时间 |

RLS: 场景 A（公开读写，使用 service_role_key）

## 构建与测试命令

- 开发: `pnpm dev`
- 构建: `pnpm build`
- 类型检查: `pnpm ts-check`
- Lint: `pnpm lint:build`
- 数据库同步: `coze-coding-ai db upgrade`
- 数据库模型生成: `coze-coding-ai db generate-models`
