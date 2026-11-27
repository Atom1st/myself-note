/**
 * Studio Desktop · 预加载脚本
 * 通过 contextBridge 只暴露必要的原生能力给渲染进程，保持 contextIsolation。
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studioDesktop', {
  /** 打开系统文件夹选择框，返回选中的路径；取消返回 null */
  pickFolder: (defaultPath) => ipcRenderer.invoke('dialog:pick-folder', defaultPath),
  /** 获取软件版本信息 */
  getInfo: () => ipcRenderer.invoke('app:info'),
  /** 监听主进程菜单触发的「选择文章目录」 */
  onMenuPickDir: (callback) => ipcRenderer.on('menu:pick-dir', () => callback()),
  isElectron: true,
});
