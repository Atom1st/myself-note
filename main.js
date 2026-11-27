/**
 * Studio Desktop · Electron 主进程
 * ---------------------------------------------------------------
 * 职责：
 *   1. 拉起内置 server.mjs（作为子进程，端口自动分配）
 *   2. 创建无边框感的普通窗口加载本地 WebUI
 *   3. 提供「选择文件夹」原生对话框给渲染进程
 *   4. 退出时干净地关闭后端服务
 */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');

const APP_NAME = 'Studio Desktop';
let mainWindow = null;
let serverProc = null;
let serverPort = 0;
let serverReadyResolve = null;
const serverReady = new Promise((resolve) => { serverReadyResolve = resolve; });

// 单实例锁：重复打开直接聚焦已有窗口
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

/** 数据目录放在用户目录，保证打包后（asar 只读）也可写 */
function dataDir() {
  const dir = path.join(app.getPath('userData'), 'studio-data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** 启动后端服务，解析 __STUDIO_READY__:<port> 就绪信号 */
function startServer() {
  const isDev = !app.isPackaged;
  const serverFile = isDev
    ? path.join(__dirname, 'server.mjs')
    : path.join(process.resourcesPath, 'app.asar', 'server.mjs');

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',   // 用 Electron 自带的 Node 跑 server
    STUDIO_DATA_DIR: dataDir(),
    STUDIO_PORT: '0',            // 自动分配空闲端口
    STUDIO_NO_OPEN: '1',         // 不要让 server 自己开浏览器
  };

  serverProc = spawn(process.execPath, [serverFile], {
    env,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const onOutput = (buf) => {
    const text = String(buf.toString('utf8'));
    process.stdout.write(text);
    const m = text.match(/__STUDIO_READY__:(\d+)/);
    if (m) {
      serverPort = Number(m[1]);
      if (serverReadyResolve) { serverReadyResolve(serverPort); serverReadyResolve = null; }
    }
  };
  serverProc.stdout?.on('data', onOutput);
  serverProc.stderr?.on('data', onOutput);
  serverProc.on('exit', (code) => {
    if (!app.isQuitting && code && code !== 0) {
      dialog.showErrorBox(APP_NAME, `内置服务意外退出（退出码 ${code}），软件将关闭。`);
      app.quit();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 620,
    title: APP_NAME,
    backgroundColor: '#FFFFFF',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // 等待后端就绪后加载页面
  serverReady.then((port) => {
    if (!mainWindow) return;
    mainWindow.loadURL(`http://127.0.0.1:${port}/`);
    mainWindow.once('ready-to-show', () => mainWindow.show());
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  // 屏蔽外部链接在系统浏览器打开，防止误点外链
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1')) return { action: 'allow' };
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
}

function buildMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '选择文章目录…', click: () => mainWindow?.webContents.send('menu:pick-dir') },
        { type: 'separator' },
        { label: '退出', accelerator: 'Alt+F4', click: () => app.quit() },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'toggleFullScreen', label: '全屏' },
      ],
    },
    { role: 'help', label: '帮助', submenu: [{ label: `关于 ${APP_NAME}`, click: () => {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: `关于 ${APP_NAME}`,
        message: `${APP_NAME}  v1.0.0`,
        detail: '完全离线的本地写作软件。文章、习惯、草稿全部只存在你的电脑上。',
      });
    } }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ── IPC：原生选择文件夹 ── */
ipcMain.handle('dialog:pick-folder', async (_event, defaultPath) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择文章文件夹',
    defaultPath: defaultPath || undefined,
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

/* ── IPC：获取版本信息 ── */
ipcMain.handle('app:info', () => ({ name: APP_NAME, version: app.getVersion() }));

app.whenReady().then(() => {
  buildMenu();
  startServer();
  createWindow();
});

app.on('window-all-closed', () => {
  app.isQuitting = true;
  if (serverProc && !serverProc.killed) {
    try { serverProc.kill(); } catch { /* ignore */ }
  }
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (serverProc && !serverProc.killed) {
    try { serverProc.kill(); } catch { /* ignore */ }
  }
});
