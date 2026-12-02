<div align="center">
  <img src="docs/assets/banner.svg" alt="BUCT UMOOC AI Auto Answer" width="100%" />
</div>

# BUCT UMOOC AI Auto Answer

**English** | [简体中文](README.md)

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-required-black)](https://www.tampermonkey.net/)
[![Version](https://img.shields.io/badge/version-1.0.3-1f6feb)](CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Edge%20%7C%20Chrome-4c8bf5)](#installation)
[![API](https://img.shields.io/badge/API-OpenAI%20Compatible-10a37f)](#supported-ai-providers)
[![Default](https://img.shields.io/badge/default-DeepSeek-536dfe)](#supported-ai-providers)
[![License](https://img.shields.io/badge/license-unlicensed-lightgrey)](#license)
[![For Study](https://img.shields.io/badge/use-for%20study%20only-orange)](#disclaimer)

> A Tampermonkey userscript for **online tests on the UMOOC platform of Beijing University of Chemical Technology (course.buct.edu.cn)**.
> It reads the questions and options, asks an OpenAI-compatible API (DeepSeek by default) for answers, selects the options automatically, and submits the test. A configurable answer interval and automatic slowdown help avoid page timeouts caused by answering too quickly.

> The detailed documentation under `docs/` is currently written in Chinese.

---

## Table of Contents

- [Introduction](#introduction)
- [Features](#features)
- [Preview](#preview)
- [Quick Start](#quick-start)
- [Installation](#installation)
- [Configuration](#configuration)
- [How It Works](#how-it-works)
- [Supported AI Providers](#supported-ai-providers)
- [FAQ](#faq)
- [Security and Privacy](#security-and-privacy)
- [Project Structure](#project-structure)
- [Disclaimer](#disclaimer)
- [License](#license)

## Introduction

Online tests on UMOOC are timed and often contain randomized questions. Checking each answer manually is slow. This userscript injects a floating panel into the test page and automates the workflow:

- Walk through every question and collect the stem, options and question type;
- Send the whole test to an AI model in a single request;
- Parse the returned JSON and select the corresponding radio buttons / checkboxes;
- Save the answers and submit the test, with configurable pacing.

The script runs entirely in your browser. Your API key is stored in Tampermonkey's local storage and is sent only to the API endpoint you configure.

## Features

| Feature | Description |
|---|---|
| Automatic collection | Reads questions, options and single/multiple-choice types from the UMOOC test page |
| AI answers | Works with any OpenAI-compatible API; DeepSeek `deepseek-chat` by default |
| Automatic selection | Clicks the options returned by the AI (A/B/C/D) |
| Auto submit | Submits after the last question; can be disabled for manual review |
| Answer interval | Default 1000 ms; adjustable from 300 to 10000 ms |
| Timeout slowdown | Doubles the interval on timeout, up to 10000 ms, then retries |
| Persistent key | Enter the API key once; it is reused on later visits |
| Floating panel | Available on course pages and test pages |
| Local-only secrets | No real API key is included in this repository |

## Preview

<p align="center">
  <img src="docs/assets/panel-preview.svg" alt="UMOOC AI answer panel preview" width="560" />
</p>

<p align="center"><sub>Illustrative preview; the actual panel may differ slightly.</sub></p>

## Quick Start

1. Install **Tampermonkey** in Edge or Chrome;
2. Open [`buct-ai-answer.user.js`](buct-ai-answer.user.js), click **Raw**, and confirm the installation;
3. Log in to UMOOC and open a course page or a test page; the panel appears in the bottom-right corner;
4. Click **设置 (Settings)**, enter your API key, and save;
5. On a test page, click **开始答题 (Start)**.

> See [docs/INSTALL.md](docs/INSTALL.md) for detailed installation steps (in Chinese).

## Installation

### 1. Install Tampermonkey

- **Edge**: open the Edge Add-ons store, search for **Tampermonkey**, and install it;
- **Chrome**: open the Chrome Web Store, search for **Tampermonkey**, and install it;
- Make sure the extension is enabled in `edge://extensions` or `chrome://extensions`.

### 2. Install the userscript

Recommended:

1. Open [`buct-ai-answer.user.js`](buct-ai-answer.user.js) in this repository;
2. Click **Raw** in the top-right corner;
3. Tampermonkey opens its installation page; click **Install**.

Alternative:

1. Download `buct-ai-answer.user.js`;
2. Drag the file into an Edge/Chrome window;
3. Confirm the installation in Tampermonkey.

> If double-clicking the file only shows its source, drag it into the browser or create a new script in Tampermonkey and paste the content.

### 3. Verify

Open the Tampermonkey dashboard → **Installed userscripts** and confirm that **北化优慕课 AI 自动答题** is enabled.

## Configuration

Open the panel and click **设置 (Settings)**:

| Setting | Default | Description |
|---|---|---|
| API Key | empty | Stored locally in Tampermonkey |
| Base URL | `https://api.deepseek.com/v1` | Any OpenAI-compatible endpoint |
| Model | `deepseek-chat` | Use the model name from your provider |
| Answer interval | `1000` ms | Delay between question actions, 300–10000 ms |
| Auto slowdown on timeout | on | Doubles the interval and retries after a timeout |
| Auto submit | on | Disable it to review the answers before submitting |

When the script calls a new API domain for the first time, Tampermonkey may ask for cross-origin permission. Choose **Always allow this domain** (for example, `api.deepseek.com`).

> See [docs/CONFIG.md](docs/CONFIG.md) for all options and recommendations (in Chinese).

## How It Works

```mermaid
flowchart LR
    A["Open a test page"] --> B["Collect questions and options"]
    B --> C["Call the AI API"]
    C --> D["Select the returned options"]
    D --> E{"Auto submit?"}
    E -->|Yes| F["Submit and view the result"]
    E -->|No| G["Review and submit manually"]
```

1. Start an online test and wait for the test page to load;
2. The panel shows **就绪 (Ready)**;
3. Click **开始答题 (Start)**;
4. The script reads, answers and saves each question at the configured interval, then submits;
5. Refresh the page once if the panel does not appear.

## Supported AI Providers

The script sends a standard `POST {Base URL}/chat/completions` request, so any OpenAI-compatible service can be used:

| Provider | Base URL | Example model |
|---|---|---|
| DeepSeek (default) | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Qwen (DashScope) | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi (Moonshot) | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| Zhipu AI | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |
| Other | The compatible endpoint from your provider | See the provider's documentation |

> Model names and pricing are subject to each provider's documentation. The script only sends requests to the Base URL you configure.

## FAQ

**The panel does not appear.**
Refresh the page, confirm that Tampermonkey and the userscript are enabled, and make sure you are on a `https://course.buct.edu.cn/meol/*` page.

**The Start button is missing.**
The Start button is only shown on `stu_qtest_main.jsp` test pages. Open a test first.

**“页面超时” (page timeout).**
Increase the answer interval to 2000–3000 ms and keep automatic slowdown enabled. Avoid running multiple test tabs at the same time.

**HTTP 401 / 403.**
Check the API key, Base URL and model; insufficient balance can also cause these errors.

**“AI 没有返回合法 JSON”.**
Use a model that follows the JSON instruction, such as `deepseek-chat`, and try again.

> More questions: [docs/FAQ.md](docs/FAQ.md) (in Chinese).

## Security and Privacy

- The API key is stored in Tampermonkey's local storage, not in this repository;
- The script sends requests only to the AI endpoint you configure;
- There is no backend, telemetry or account collection;
- Do not paste your API key into issues, screenshots or logs;
- `api-key.txt` is excluded by `.gitignore`; use `api-key.example.txt` as a template.

## Project Structure

```text
.
├── buct-ai-answer.user.js    # Tampermonkey userscript
├── README.md                 # Chinese README
├── README_EN.md              # English README
├── CHANGELOG.md              # Changelog
├── api-key.example.txt       # API key template (no real key)
├── .gitignore                # Excludes api-key.txt and other secrets
└── docs/
    ├── INSTALL.md            # Installation guide
    ├── CONFIG.md             # Configuration guide
    ├── FAQ.md                # Frequently asked questions
    └── assets/
        ├── banner.svg        # README banner
        └── panel-preview.svg # Panel preview
```

## Disclaimer

- This project is not affiliated with Beijing University of Chemical Technology or UMOOC;
- It is provided for learning and exchange only;
- Submitting a test automatically consumes that attempt; use it at your own risk;
- AI answers are not guaranteed to be correct, especially for multiple-choice questions;
- You are responsible for complying with your school's rules and for any consequences of using this project.

## License

No open-source license has been added to this repository yet. Without a license, all rights are reserved by default.

If you want to allow others to use, modify and distribute the project, add a `LICENSE` file (for example, the MIT License) to the repository root.

---

<p align="center">If this project helps you, please consider giving it a ⭐ Star.</p>
