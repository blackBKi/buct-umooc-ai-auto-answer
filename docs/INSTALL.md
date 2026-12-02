# 安装说明

[返回 README](../README.md)

本文档介绍如何在 Edge / Chrome 中安装并启用「北化优慕课 AI 自动答题」用户脚本。

## 适用环境

| 项目 | 要求 |
|---|---|
| 浏览器 | Microsoft Edge、Google Chrome、Chromium 内核浏览器 |
| 扩展 | Tampermonkey（篡改猴） |
| 系统 | Windows / macOS / Linux |
| 目标网站 | `https://course.buct.edu.cn/meol/*` |

脚本不依赖 Node.js、Python 或本地服务器，安装后由 Tampermonkey 在页面加载时自动注入。

> 手机浏览器通常无法安装 Tampermonkey 扩展，因此不支持手机端使用。

## 第一步：安装 Tampermonkey

### Edge

1. 打开 Edge，访问 Edge 加载项商店；
2. 搜索 **Tampermonkey**；
3. 点击「获取」→「添加扩展」；
4. 在地址栏输入 `edge://extensions`，确认 Tampermonkey 已启用。

### Chrome

1. 打开 Chrome，访问 Chrome 应用商店；
2. 搜索 **Tampermonkey**；
3. 点击「添加至 Chrome」→「添加扩展程序」；
4. 在地址栏输入 `chrome://extensions`，确认 Tampermonkey 已启用。

安装完成后，浏览器工具栏会出现 Tampermonkey 的图标。如果图标被折叠，点击工具栏的「扩展」按钮把它固定到工具栏。

## 第二步：安装用户脚本

### 方式一：从 GitHub 安装（推荐）

1. 打开本仓库中的 [`buct-ai-answer.user.js`](../buct-ai-answer.user.js)；
2. 点击文件右上角的 **Raw**；
3. 浏览器会跳转到 Tampermonkey 的安装页面；
4. 核对脚本名称和版本号，点击 **安装**。

> 安装页面的地址通常以 `.user.js` 结尾。如果只看到一片源代码、没有安装按钮，说明 Tampermonkey 没有接管该页面，请改用方式二。

### 方式二：拖拽安装

1. 下载 `buct-ai-answer.user.js` 到本地；
2. 打开 Edge / Chrome 窗口；
3. 把 `.user.js` 文件拖入浏览器窗口；
4. 在 Tampermonkey 安装页点击 **安装**。

### 方式三：手动新建

适用于浏览器拦截下载、或无法访问安装页的情况：

1. 点击 Tampermonkey 图标 → **管理面板**；
2. 点击「+」→ **添加新脚本**；
3. 删除编辑器中的默认内容；
4. 用文本编辑器打开 `buct-ai-answer.user.js`，全选并复制；
5. 粘贴到 Tampermonkey 编辑器；
6. 按 `Ctrl + S` 保存。

## 第三步：确认安装成功

1. 点击 Tampermonkey 图标 → **管理面板**；
2. 在「已安装脚本」中找到 **北化优慕课 AI 自动答题**；
3. 确认左侧开关处于启用状态；
4. 打开 `https://course.buct.edu.cn/meol/` 下的任意页面，右下角应出现「优慕课 AI 答题」面板。

如果面板没有出现：

- 刷新页面；
- 确认当前页面地址属于 `https://course.buct.edu.cn/meol/*`；
- 检查是否有其他脚本或扩展拦截了页面；
- 打开 Tampermonkey 管理面板，确认脚本没有被禁用。

## 第四步：授权跨域请求

脚本需要通过 `GM_xmlhttpRequest` 调用 AI 接口。首次请求某个 API 域名时，Tampermonkey 可能弹出提示：

> 一个用户脚本试图访问跨源资源……

请选择 **「总是允许此域名」**（例如 `api.deepseek.com`），否则脚本无法获取 AI 答案。

如果误点了「拒绝」，可以这样恢复：

1. 打开 Tampermonkey 管理面板；
2. 进入「设置」→「安全」或「用户脚本」相关设置；
3. 找到跨域请求白名单，删除对应的拒绝记录；
4. 重新运行脚本，在弹窗出现时选择「总是允许此域名」。

不同 Tampermonkey 版本的设置位置略有差异，核心是清除之前的拒绝记录。

## 第五步：首次配置

1. 登录北化优慕课；
2. 打开任意课程页或测试答题页；
3. 点击右下角面板的 **「设置」**；
4. 填写 API Key、Base URL 和模型；
5. 点击 **保存**。

默认配置：

```text
Base URL: https://api.deepseek.com/v1
模型:     deepseek-chat
```

API Key 只保存在本机 Tampermonkey 存储中，不会写入本仓库，也不会上传到其他服务器。

更详细的配置说明见 [配置说明](CONFIG.md)。

## 更新脚本

本脚本目前没有配置自动更新地址，推荐手动更新：

1. 打开仓库中的 `buct-ai-answer.user.js`；
2. 点击 **Raw**；
3. Tampermonkey 会显示新版本安装页；
4. 点击 **安装** 覆盖旧版本；
5. 刷新优慕课页面。

更新后建议检查 Tampermonkey 管理面板中的版本号是否为新版本。升级不会清除已保存的 API Key。

## 卸载脚本

1. 点击 Tampermonkey 图标 → **管理面板**；
2. 找到 **北化优慕课 AI 自动答题**；
3. 点击右侧的删除按钮；
4. 确认删除。

如需同时清除 API Key，可在删除脚本前打开 Tampermonkey 的存储管理，或删除脚本时勾选清除脚本存储（不同版本选项名称略有差异）。

## 常见安装问题

| 问题 | 处理方法 |
|---|---|
| 打开 `.user.js` 只显示源码 | 用拖拽安装，或手动新建脚本并粘贴内容 |
| 没有弹出安装页 | 确认 Tampermonkey 已启用；尝试重启浏览器 |
| 安装按钮灰色不可点 | 检查浏览器是否禁止安装用户脚本；换用 Edge/Chrome 官方商店版本 |
| 面板不出现 | 刷新页面；确认地址匹配 `https://course.buct.edu.cn/meol/*` |
| 面板出现但没有「开始答题」 | 当前不是测试答题页，先进入一个在线测试 |
| 提示跨域失败 | 在 Tampermonkey 弹窗中选择「总是允许此域名」 |
| 更新后仍是旧版本 | 卸载旧脚本后重新安装，或检查是否安装了多个副本 |

更多问题见 [常见问题](FAQ.md)。
