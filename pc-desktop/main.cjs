const {app, BrowserWindow, dialog, ipcMain, shell} = require('electron');
const {execFile} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

let mainWindow = null;

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'public', 'pwa-512x512.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 940,
    minHeight: 640,
    title: 'BoosterFire PC — Optimizador & OptiRig',
    backgroundColor: '#0B0F17',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  mainWindow.loadFile(indexPath);

  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return {action: 'deny'};
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function stripTrailingPause(cmdText) {
  return String(cmdText || '')
    .replace(/\r?\n\s*pause\s*(?:>nul\s*)?$/i, '\r\n')
    .replace(/\r?\n\s*pause\s*\r?\n/gi, '\r\n');
}

function checkIsAdmin() {
  return new Promise((resolve) => {
    execFile('net', ['session'], {windowsHide: true}, (err) => {
      resolve(!err);
    });
  });
}

ipcMain.handle('bf:run-cmd', async (_event, payload) => {
  const script = payload && typeof payload.script === 'string' ? payload.script : '';
  const requireAdmin = payload && payload.requireAdmin !== false;

  if (!script.trim()) {
    return {ok: false, message: 'No hay comandos para ejecutar.'};
  }

  const tmpDir = os.tmpdir();
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const cmdFile = path.join(tmpDir, `BoosterFire-Run-${stamp}.cmd`);

  // Ensure UTF-8 without BOM and clean non-blocking exit /b 0
  const cleanScript = `${stripTrailingPause(script).trimEnd()}\r\nexit /b 0\r\n`;
  fs.writeFileSync(cmdFile, cleanScript, 'utf8');

  const cleanup = () => {
    try {
      if (fs.existsSync(cmdFile)) fs.unlinkSync(cmdFile);
    } catch {}
  };

  try {
    const alreadyAdmin = await checkIsAdmin();

    if (alreadyAdmin || !requireAdmin) {
      return await new Promise((resolve) => {
        execFile(
          'cmd.exe',
          ['/c', cmdFile],
          {windowsHide: true, timeout: 180000, maxBuffer: 4 * 1024 * 1024},
          (err, stdout, stderr) => {
            cleanup();
            if (err) {
              resolve({
                ok: false,
                message: stderr?.trim() || err.message || 'Error ejecutando el script.',
                output: (stdout || '').slice(0, 1500),
              });
              return;
            }
            resolve({
              ok: true,
              message: 'Ajustes aplicados correctamente en Windows.',
              output: (stdout || '').slice(0, 1500),
            });
          },
        );
      });
    }

    // Request UAC elevation cleanly via PowerShell Start-Process -Verb RunAs -Wait
    const escapedCmd = cmdFile.replace(/'/g, "''");
    const psCommand = `$p = Start-Process -FilePath '${escapedCmd}' -Verb RunAs -WindowStyle Hidden -PassThru -Wait; if ($p) { exit $p.ExitCode } else { exit 0 }`;

    return await new Promise((resolve) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psCommand],
        {windowsHide: true, timeout: 240000},
        (err) => {
          cleanup();
          if (err) {
            const cancelled = /canceled|cancelado|1223/i.test(String(err.message || ''));
            resolve({
              ok: false,
              message: cancelled
                ? 'Permiso de Administrador cancelado por el usuario.'
                : err.message || 'No se pudo aplicar con permisos de Administrador.',
            });
            return;
          }
          resolve({
            ok: true,
            message: 'Ajustes aplicados en Windows con permisos de Administrador.',
          });
        },
      );
    });
  } catch (error) {
    cleanup();
    return {
      ok: false,
      message: error && error.message ? error.message : 'Error inesperado ejecutando ajustes.',
    };
  }
});

ipcMain.handle('bf:pick-folder', async () => {
  const res = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Elegir carpeta del disco duro',
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
    return null;
  }
  return res.filePaths[0];
});

ipcMain.handle('bf:pick-file', async () => {
  const res = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Elegir archivo del disco duro',
    properties: ['openFile'],
  });
  if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
    return null;
  }
  return res.filePaths[0];
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
