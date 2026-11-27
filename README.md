# Studio Desktop · 离线写作工作台

一个完全离线的桌面写作软件：左边管文章、中间写 Markdown、右边改属性，附带一整套写作习惯机制（每日目标、连续天数、专注冲刺、热力图、草稿箱、定时提醒）。

它是从博客写作工作台剥离出来的**独立桌面版**——原来的「一键发布 / 构建 / git 推送 / 加密 / 本地预览」等所有跟网站绑定的功能都已移除，只保留纯粹的写作能力。**不联网、不上传、没有任何外部依赖。**

## 和原版的区别

| | 原版（博客工作台） | 本桌面版 |
| --- | --- | --- |
| 发布 | 一键 publish 到 GitHub | ✗ 已移除 |
| 构建 / 预览 | astro build / dev | ✗ 已移除 |
| git 操作 | status / log / pull | ✗ 已移除 |
| 加密索引 | articles.json + 加密 | ✗ 已移除 |
| 文章目录 | 固定 `src/content/posts` | ✓ 可自由指定任意文件夹 |
| 数据存储 | 项目目录内 | ✓ 独立数据目录（可写、随软件走） |
| 运行形态 | Node 脚本 + 浏览器 | ✓ 原生桌面窗口（Electron） |

## 下载

Windows x64 安装包（NSIS 安装版 + 免安装 portable 版）在仓库页面的 **Releases** 中下载。软件完全离线运行，不需要登录、不上传任何数据。

## 从源码构建

需要 Node.js 18 或更高版本。

```bash
npm install
npm start          # 开发模式：打开 Electron 窗口
npm run server     # 只起后端，用浏览器打开提示的地址
npm run build      # 打包，产物在 dist/
```

国内网络下 Electron 与 electron-builder 的二进制默认从 GitHub 下载，容易卡住，建议先设国内镜像再安装和打包：

```bash
# Windows（Git Bash）
export ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
export ELECTRON_BUILDER_BINARIES_MIRROR=https://registry.npmmirror.com/-/binary/electron-builder-binaries/
npm install --registry=https://registry.npmmirror.com
CSC_IDENTITY_AUTO_DISCOVERY=false npm run build
```

PowerShell 用户把 `export` 换成 `$env:ELECTRON_MIRROR = "..."` 的形式即可。

### 指定文章文件夹

顶部「设置」标签 → 「选择文件夹」，或用菜单「文件 → 选择文章目录…」。
选中后软件会把所有 `*.md` 读写到该目录，左侧列表立即刷新。路径会记住，下次打开还在。
「打开目录」按钮可在系统文件管理器里定位到当前文章目录。

## 数据在哪

| 内容 | 位置 |
| --- | --- |
| 文章 `*.md` | 你指定的「文章目录」（设置里选，默认在 数据目录/articles） |
| 写作习惯 | 数据目录 `.studio-habit.json` |
| 草稿箱 | 数据目录 `drafts/` |
| 图片上传 | 数据目录 `uploads/YYYYMM/` |
| 设置 | 数据目录 `settings.json` |
| 主题 / 选题标签 | 浏览器（窗口）localStorage |

数据目录在 Windows 上默认为 `%APPDATA%\Studio Desktop\studio-data`，由 Electron 主进程注入，保证打包后（asar 只读）依然可写。

## 功能一览

- 文章：按分类筛选、全文搜索、新建、复制、改名、删除、标记（加密属性 / 热门 / PDF / 资源 / 页面）
- 编辑：Vditor（所见即所得 / 分屏 / 源码），图片拖入自动存盘，公式编辑期内联渲染、保存时还原
- 属性：标题 / slug / 日期 / 分类 / 类型 / 来源 / 访问权限 / 摘要 / PDF / 标签
- 无损保存：日期写法、frontmatter 原有字段、结尾换行都原样保留；内容没变不碰文件
- 习惯：每日目标 + 连续天数（7 天宽限）、最长记录、30 天达标率、写作热力图（时段配色）、专注冲刺、净增量字数统计
- 草稿箱：随手记，打字计入每日字数，「发成文章」一键转正式 md
- 提醒：到点（默认 21:00）Windows 系统通知（需软件保持运行）
- 快捷键：`Ctrl+S` 保存、`Ctrl+Shift+N` 新建、`Ctrl+Shift+F` 专注、`Ctrl+Shift+D` 存草稿、`Ctrl+K` 搜索、`Esc` 退出

## 技术

- 后端 `server.mjs`：纯 Node 内置模块，零依赖，监听 `127.0.0.1`，端口自动分配
- 前端 `public/`：原生 HTML/CSS/JS + 离线 Vditor（`vendor/`）
- 外壳 `main.js` + `preload.js`：Electron，负责原生窗口与文件夹选择对话框

## 许可

- 本项目：MIT，见 [LICENSE](LICENSE)
- 内置编辑器 Vditor v3.11.3：MIT，版权归 B3log 开源，见 [vendor/LICENSE-VDITOR.md](vendor/LICENSE-VDITOR.md)
- 内置 highlight.js：BSD-3-Clause，见 `vendor/dist/js/highlight.js/LICENSE`
- Electron / electron-builder 仅在开发与打包时使用，按各自许可证分发
