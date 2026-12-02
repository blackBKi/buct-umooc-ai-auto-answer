<div align="center">
  <img src="docs/assets/banner.svg" alt="北化优慕课 AI 自动答题" width="100%" />
</div>

# 北化优慕课 AI 自动答题

[简体中文](README.md) | [English](README_EN.md)

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-required-black)](https://www.tampermonkey.net/)
[![Version](https://img.shields.io/badge/version-1.0.3-1f6feb)](CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Edge%20%7C%20Chrome-4c8bf5)](#安装)
[![API](https://img.shields.io/badge/API-OpenAI%20Compatible-10a37f)](#支持的-ai-接口)
[![Default](https://img.shields.io/badge/default-DeepSeek-536dfe)](#支持的-ai-接口)
[![License](https://img.shields.io/badge/license-unlicensed-lightgrey)](#许可证)
[![For Study](https://img.shields.io/badge/use-for%20study%20only-orange)](#免责声明)

> 一个用于 **北京化工大学优慕课（course.buct.edu.cn）在线测试** 的 Tampermonkey 用户脚本。
> 自动读取题目和选项，调用 OpenAI 兼容接口（默认 DeepSeek）生成答案，自动点选并交卷；内置答题间隔与超时自动降速，尽量避免平台因答题过快导致页面超时。

---

## 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [界面预览](#界面预览)
- [快速开始](#快速开始)
- [安装](#安装)
- [首次配置](#首次配置)
- [使用流程](#使用流程)
- [配置项](#配置项)
- [支持的 AI 接口](#支持的-ai-接口)
- [常见问题](#常见问题)
- [项目结构](#项目结构)
- [更新日志](#更新日志)
- [免责声明](#免责声明)
- [许可证](#许可证)

## 项目简介

北化优慕课平台的在线测试页面会随机抽取题目、限制答题时间，手动逐题查答案比较耗时。本项目通过 Tampermonkey 在测试页面注入一个悬浮面板：

- 自动遍历题目，抓取题干、选项和题型；
- 把整份试卷一次性交给 AI，返回结构化的选项答案；
- 自动点选单选/多选，按平台节奏保存并交卷；
- 全程可配置答题间隔，遇到页面超时自动降速重试。

脚本只在你本机的浏览器里运行，API Key 保存在 Tampermonkey 本地存储中，不会上传到任何服务器（除了你自己配置的 AI 接口）。

## 功能特性

| 功能 | 说明 |
|---|---|
| 自动抓题 | 识别优慕课测试页的题干、选项、单选/不定项 |
| AI 作答 | 支持任意 OpenAI 兼容接口，默认 DeepSeek `deepseek-chat` |
| 自动选择 | 按 AI 返回的 A/B/C/D 自动点选对应选项 |
| 自动交卷 | 答完自动提交；可关闭后人工检查再交卷 |
| 答题间隔 | 默认 1000 ms，可调 300–10000 ms，降低平台超时概率 |
| 超时降速 | 检测到页面超时后自动 1s → 2s → 4s → 8s → 10s 降速并重试 |
| Key 持久化 | 首次填写 API Key，之后自动复用，无需重复输入 |
| 面板常驻 | 课程页/测试页右下角显示面板，随时可设置或开始 |
| 安全隔离 | API Key 只存本机 Tampermonkey 存储；仓库不含任何真实 Key |

## 界面预览

<p align="center">
  <img src="docs/assets/panel-preview.svg" alt="优慕课 AI 答题面板预览" width="560" />
</p>

<p align="center"><sub>面板示意图，实际样式以运行页面为准</sub></p>

## 快速开始

1. **安装 Tampermonkey**：在 Edge/Chrome 扩展商店安装 Tampermonkey；
2. **安装脚本**：打开 [`buct-ai-answer.user.js`](buct-ai-answer.user.js)，点击 **Raw**，Tampermonkey 会弹出安装页；也可以下载后把 `.user.js` 拖进浏览器；
3. **打开北化优慕课**：进入课程页或测试答题页，右下角会出现「优慕课 AI 答题」面板；
4. **首次配置**：点击「设置」，填入 API Key（默认 DeepSeek），保存；
5. **开始答题**：进入测试答题页，点「开始答题」。如果是在测试答题页首次保存配置，脚本会自动开始。

> 详细步骤见 [安装说明](docs/INSTALL.md)。

## 安装

### 1. 安装 Tampermonkey

- Edge：打开 Edge 加载项商店，搜索 **Tampermonkey** 并安装；
- Chrome：打开 Chrome 应用商店，搜索 **Tampermonkey** 并安装；
- 安装后建议在 `edge://extensions` 或 `chrome://extensions` 中确认 Tampermonkey 已启用。

### 2. 安装脚本

方式一（推荐）：

1. 打开本仓库的 [`buct-ai-answer.user.js`](buct-ai-answer.user.js)；
2. 点击右上角 **Raw**；
3. Tampermonkey 会自动弹出安装页面，点击「安装」。

方式二：

1. 下载 `buct-ai-answer.user.js`；
2. 把文件拖入 Edge/Chrome 窗口；
3. 在 Tampermonkey 安装页点击「安装」。

> 如果双击 `.user.js` 只显示源码，请使用拖拽或 Tampermonkey 管理面板 →「添加新脚本」→ 粘贴内容 → Ctrl+S。

### 3. 确认脚本启用

打开 Tampermonkey 管理面板 →「已安装脚本」，确认 **北化优慕课 AI 自动答题** 处于启用状态。

## 首次配置

1. 登录北化优慕课；
2. 打开任意课程页或测试答题页，右下角出现面板；
3. 点击 **「设置」**：
   - **API Key**：填入 DeepSeek 或任意 OpenAI 兼容服务的 Key；
   - **Base URL**：默认 `https://api.deepseek.com/v1`；
   - **模型**：默认 `deepseek-chat`；
   - **答题间隔**：默认 `1000` ms；
   - **页面超时自动降速**：建议开启；
   - **答完自动交卷**：按需开启；
4. 点击 **保存**。

首次调用 AI 时，Tampermonkey 可能提示「一个用户脚本试图访问跨源资源」，请选择 **「总是允许此域名」**（例如 `api.deepseek.com`），之后不再提示。

## 使用流程

```mermaid
flowchart LR
    A["进入测试答题页"] --> B["读取题目与选项"]
    B --> C["调用 AI 接口"]
    C --> D["自动点选答案"]
    D --> E{"答完自动交卷?"}
    E -->|是| F["自动交卷并查看结果"]
    E -->|否| G["人工检查后手动交卷"]
```

1. 进入「在线测试」并开始一个测试；
2. 进入测试答题页后，面板显示「就绪」；
3. 点击 **「开始答题」**；
4. 脚本按答题间隔逐题读取、作答、保存，最后自动交卷；
5. 如果面板没有出现，**刷新一次页面**。

## 配置项

| 配置 | 默认值 | 说明 |
|---|---|---|
| API Key | 空 | 只保存在本机 Tampermonkey 存储中 |
| Base URL | `https://api.deepseek.com/v1` | 任意 OpenAI 兼容接口 |
| 模型 | `deepseek-chat` | 按服务商文档填写 |
| 答题间隔 | `1000` ms | 每道题读取/作答之间的等待时间，范围 300–10000 |
| 页面超时自动降速 | 开启 | 超时后自动加倍间隔并重试，最高 10000 ms |
| 答完自动交卷 | 开启 | 关闭后只答题，需人工检查并交卷 |

> 详细配置见 [配置说明](docs/CONFIG.md)。

## 支持的 AI 接口

脚本调用标准的 `POST {Base URL}/chat/completions`，因此支持所有 OpenAI 兼容服务：

| 服务 | Base URL | 模型示例 |
|---|---|---|
| DeepSeek（默认） | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| 智谱 | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |
| 其他 | 服务商提供的兼容地址 | 按文档填写 |

> 具体模型名称与价格以各服务商文档为准。脚本只把请求发送到你填写的 Base URL。

## 常见问题

<details>
<summary><b>面板没有出现怎么办？</b></summary>

- 刷新测试页面（脚本升级后需要重新加载才会注入）；
- 确认 Tampermonkey 和脚本都已启用；
- 只有 `stu_qtest_main.jsp` 测试答题页才会出现「开始答题」；课程页只显示设置面板；
- 如果仍然没有，打开 Tampermonkey 图标 →「设置 API Key」确认脚本在运行。
</details>

<details>
<summary><b>提示“页面超时”？</b></summary>

- 把「答题间隔」调到 `2000`–`3000` ms；
- 保持「页面超时自动降速」开启；
- 避免同时打开多个测试页面。
</details>

<details>
<summary><b>提示 HTTP 401 / 403？</b></summary>

- API Key 无效或过期，重新填写；
- Base URL 与模型不匹配，检查服务商文档；
- 余额不足也会返回 401/403，请检查账户。
</details>

<details>
<summary><b>提示“AI 没有返回合法 JSON”？</b></summary>

- 换一个模型（如 `deepseek-chat`）后重试；
- 某些模型会输出解释文字，脚本会尝试提取 JSON；如果仍失败，换模型即可。
</details>

> 更多问题见 [常见问题](docs/FAQ.md)。

## 项目结构

```text
.
├── buct-ai-answer.user.js    # Tampermonkey 用户脚本
├── README.md                 # 中文说明
├── README_EN.md              # English README
├── CHANGELOG.md              # 更新日志
├── api-key.example.txt       # API Key 模板（不含真实 Key）
├── .gitignore                # 排除 api-key.txt 等敏感文件
└── docs/
    ├── INSTALL.md            # 安装说明
    ├── CONFIG.md             # 配置说明
    ├── FAQ.md                # 常见问题
    └── assets/
        ├── banner.svg        # 顶部横幅
        └── panel-preview.svg # 面板示意图
```

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)。

- **v1.0.3**：答题间隔 + 超时自动降速，避免平台页面超时；
- **v1.0.2**：修复 Tampermonkey 沙箱下无法获取 `jumpto` / `formSubmit`；
- **v1.0.1**：支持在课程页/测试页配置 API Key；
- **v1.0.0**：首次发布。

## 免责声明

- 本项目与北京化工大学、优慕课官方无关，仅供学习交流使用；
- 自动交卷会消耗该次测试的机会，请自行确认后再使用；
- AI 答案不保证 100% 正确，尤其是多选题；
- 使用本项目产生的一切后果由使用者自行承担，请遵守学校相关规定。

## 许可证

本仓库暂未添加开源许可证。未添加许可证时默认保留所有权利。

如果你希望允许他人自由使用、修改和分发，建议在仓库根目录添加 `LICENSE` 文件（例如 MIT License）。

---

<p align="center">如果这个项目对你有帮助，欢迎点一个 ⭐ Star</p>
