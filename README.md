# SpriteForge 灵锻 — AI 游戏美术资产自动化生产线

![SpriteForge](https://img.shields.io/badge/SpriteForge-v2.0-8b5cf6)

## 项目简介

**SpriteForge 灵锻** 是一个基于 AI 的游戏美术资产自动化生产工具，提供从创意提示词到可交付游戏资源的完整工作流管线。支持通过 Seedream 生成角色图片、Seedance 生成动画视频，并自动完成视频抽帧、色度抠图（Chroma Key）、图片处理及雪碧图（Sprite Sheet）导出。

## 核心功能

- **AI 角色生成** — 输入文字描述，通过 Seedream API 生成角色设定图，支持像素风、二次元、写实多种风格
- **AI 动画生成** — 基于角色设定图，通过 Seedance API 生成高质量动画视频，绿幕背景便于后续抠图
- **视频上传抽帧** — 支持上传本地视频，自动提取序列帧
- **序列帧预览** — 实时逐帧预览动画播放，支持缩放和帧率调节（1-30 FPS，4-30 帧）
- **色度抠图** — 内置 Chroma Key 抠图引擎，支持容差和边缘羽化调节
- **图片处理** — 像素化、颜色量化、描边、分辨率调整，支持批量处理
- **雪碧图导出** — 一键导出 PNG 序列帧 + 雪碧图 + 元数据 JSON（ZIP 打包）

## 工作流

```
用户输入提示词 → 角色规格化 → 生成设定图 → 生成动画视频 → 视频抽帧 → 色度抠图 → 导出资产
```

## 技术栈

- **前端框架**: React 19 + TypeScript
- **构建工具**: Vite 8
- **AI 模型**: 火山引擎 Seedream（生图）+ Seedance（生视频）
- **样式**: 纯 CSS（毛玻璃设计语言）
- **导出**: JSZip（打包）、Gifshot（预览）

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产构建
npm run build

# 预览构建结果
npm run preview
```

## 配置说明

API 配置（Key、URL、模型）存储在浏览器 `localStorage` 中，通过应用内的 API 管理面板进行设置。支持三类 API：

| API 类型 | 用途 | 支持 Provider |
|---------|------|--------------|
| 提示词 API | 角色规格化 | Gemini、OpenAI、Mock |
| 生图 API | 设定图生成 | Seedream、Mock |
| 生视频 API | 动画生成 | Seedance、Mock |

当 API 不可用时，系统会自动回退到本地程序化生成，保证工作流不中断。

## 项目结构

```
SpriteForge/
├── src/
│   ├── App.tsx          # 主应用组件
│   ├── api.ts           # 统一 API 调用层
│   ├── ApiManager.tsx   # API 配置管理面板
│   ├── prompts.ts       # 提示词构建与动作预设
│   ├── types.ts         # TypeScript 类型定义
│   ├── main.tsx         # 入口文件
│   └── index.css        # 全局样式
├── rule.md              # 模型操作规则（AI 行为约束）
└── index.html           # 入口 HTML
```

## 许可证

MIT