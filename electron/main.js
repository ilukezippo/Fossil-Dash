// Desktop shell (Windows / Linux). The game is served from http://localhost so that Google and
// Facebook sign-in (Firebase) work; they refuse file:// pages and embedded-browser user agents.
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

app.userAgentFallback = app.userAgentFallback.replace(/\s?(Electron|fossil-arcade)\/\S+/g, '');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };

function serve() {
  const root = path.join(__dirname, '..', 'www');
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
      const file = path.join(root, rel);
      if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(buf);
      });
    });
    const listen = port => srv.once('error', () => listen(0)).listen(port, '127.0.0.1', () => ok(srv.address().port));
    listen(47615); // a fixed port keeps your saved progress in the same place between launches
  });
}

async function createWindow() {
  const port = await serve();
  const win = new BrowserWindow({
    width: 1280, height: 760, minWidth: 640, minHeight: 400,
    backgroundColor: '#120d1c', title: 'Fossil Arcade', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadURL(`http://localhost:${port}/index.html`);
}

ipcMain.on('quit', () => app.quit());
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
