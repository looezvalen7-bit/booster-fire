import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  SystemTweaks,
} from '../types/optimizer';

export function buildGameLaunchArgs(game: GameProfile): string {
  const {settings} = game;
  if (game.platform === 'mobile') {
    const mode =
      settings.preset === 'battery'
        ? 'battery'
        : settings.preset === 'balanced'
          ? 'standard'
          : 'performance';
    const downscale = (settings.renderScale / 100).toFixed(2);
    const fpsFlag = settings.fpsLimit > 0 ? ` --fps ${settings.fpsLimit}` : '';
    return `--mode ${mode} --downscale ${downscale}${fpsFlag} | wm size ${settings.resolutionWidth}x${settings.resolutionHeight}`;
  }

  const args: string[] = [
    `-w ${settings.resolutionWidth}`,
    `-h ${settings.resolutionHeight}`,
    `-screen-width ${settings.resolutionWidth}`,
    `-screen-height ${settings.resolutionHeight}`,
    '-fullscreen',
  ];

  if (settings.fpsLimit > 0) {
    args.push(`+fps_max ${settings.fpsLimit}`);
  } else {
    args.push('+fps_max 0');
  }

  if (settings.graphicsApi === 'dx11') args.push('-dx11');
  if (settings.graphicsApi === 'dx12') args.push('-dx12');
  if (settings.graphicsApi === 'vulkan') args.push('-vulkan');
  if (settings.graphicsApi === 'opengl') args.push('-force-glcore');

  if (settings.processPriority === 'alta') {
    args.push('-high');
  }

  if (game.launchArgs?.trim()) {
    args.push(game.launchArgs.trim());
  }

  return args.join(' ');
}

function buildDisplayModePowershellCommand(
  w: number,
  h: number,
  hz: number,
  forceMaxHz: boolean,
): string {
  const csharp = [
    'using System;',
    'using System.Runtime.InteropServices;',
    'public class Disp{',
    '[StructLayout(LayoutKind.Sequential)]',
    'public struct DEVMODE{',
    '[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string dmDeviceName;',
    'public short dmSpecVersion,dmDriverVersion,dmSize,dmDriverExtra;',
    'public int dmFields,dmPosX,dmPosY,dmDispOrient,dmFixedOutput;',
    'public short dmColor,dmDuplex,dmYRes,dmTTOption,dmCollate;',
    '[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string dmFormName;',
    'public short dmLogPixels;',
    'public int dmBitsPerPel,dmPelsWidth,dmPelsHeight,dmDisplayFlags,dmDisplayFrequency;',
    'public int dmICMMethod,dmICMIntent,dmMediaType,dmDitherType,dmReserved1,dmReserved2,dmPanningWidth,dmPanningHeight;',
    '}',
    '[DllImport(\\"user32.dll\\")]public static extern int EnumDisplaySettings(string d,int m,ref DEVMODE dm);',
    '[DllImport(\\"user32.dll\\")]public static extern int ChangeDisplaySettings(ref DEVMODE dm,int f);',
    'public static void Set(int w,int h,int hz,bool maxHz){',
    'DEVMODE m=new DEVMODE();m.dmSize=(short)Marshal.SizeOf(m);',
    'DEVMODE best=new DEVMODE();bool found=false;int bestHz=0;',
    'for(int i=0;EnumDisplaySettings(null,i,ref m)!=0;i++){',
    'if(m.dmPelsWidth==w&&m.dmPelsHeight==h){',
    'if(maxHz){if(m.dmDisplayFrequency>=bestHz){bestHz=m.dmDisplayFrequency;best=m;found=true;}}',
    'else if(m.dmDisplayFrequency==hz){best=m;bestHz=m.dmDisplayFrequency;found=true;break;}',
    'else if(!found||m.dmDisplayFrequency>bestHz){best=m;bestHz=m.dmDisplayFrequency;found=true;}',
    '}}',
    'if(found){best.dmFields=0x180000|0x400000;int r=ChangeDisplaySettings(ref best,1);if(r!=0){ChangeDisplaySettings(ref best,0);}Console.WriteLine(\\"Monitor forzado a \\"+best.dmPelsWidth+\\"x\\"+best.dmPelsHeight+\\" @ \\"+best.dmDisplayFrequency+\\"Hz\\");}',
    'else{DEVMODE cur=new DEVMODE();cur.dmSize=(short)Marshal.SizeOf(cur);if(EnumDisplaySettings(null,-1,ref cur)!=0){cur.dmPelsWidth=w;cur.dmPelsHeight=h;cur.dmFields=0x180000;ChangeDisplaySettings(ref cur,0);Console.WriteLine(\\"Resolucion aplicada: \\"+w+\\"x\\"+h);}}',
    '}}',
  ].join('');

  return `powershell -NoProfile -ExecutionPolicy Bypass -Command "$code='${csharp}';Add-Type -TypeDefinition $code;[Disp]::Set(${w},${h},${hz},$${forceMaxHz ? 'true' : 'false'})"`;
}

export function generatePcCmdInstaller(options: {
  tweaks: SystemTweaks['pc'];
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
  linkedGame?: GameProfile;
}): string {
  const {tweaks, processes, cleanups, cleanupAuthorized, linkedGame} = options;
  const activeProcs = processes.filter((p) => p.platform === 'pc' && p.selected);
  const activeCleanups = cleanupAuthorized
    ? cleanups.filter((c) => c.platform === 'pc' && c.selected)
    : [];

  const powerGuid =
    tweaks.powerPlan === 'alto_rendimiento'
      ? '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
      : tweaks.powerPlan === 'ahorro'
        ? 'a1841308-3541-4fab-bc81-f71556f20b4a'
        : '381b4222-f694-41f0-9685-ff5bb260df2e';

  const targetW = linkedGame ? linkedGame.settings.resolutionWidth : tweaks.targetResolutionWidth;
  const targetH = linkedGame ? linkedGame.settings.resolutionHeight : tweaks.targetResolutionHeight;
  const targetFps = linkedGame ? linkedGame.settings.fpsLimit : tweaks.fpsLimit;
  const targetScale = linkedGame ? linkedGame.settings.renderScale : tweaks.renderScale;
  const targetApi = linkedGame ? linkedGame.settings.graphicsApi : tweaks.graphicsApi;

  const lines: string[] = [
    '@echo off',
    'title BoosterFire - Instalador de Ajustes para PC (Windows)',
    'color 0B',
    'echo ==============================================================',
    'echo   BoosterFire PC Optimizer - Aplicando integracion completa',
    `echo   Resolucion: ${targetW}x${targetH} @ ${tweaks.refreshRate}Hz ^| Escala: ${targetScale}%`,
    `echo   FPS Objetivo: ${targetFps === 0 ? 'Ilimitado' : targetFps} ^| API: ${targetApi.toUpperCase()}`,
    'echo ==============================================================',
    'echo.',
    '',
  ];
  lines.push('echo [1/5] Configurando plan de energia y CPU al 100%%...');
  lines.push(`powercfg /setactive ${powerGuid} >nul 2>&1`);
  if (tweaks.unlockFpsDisableVsync) {
    lines.push('powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN 100 >nul 2>&1');
    lines.push('powercfg /setactive SCHEME_CURRENT >nul 2>&1');
  }
  lines.push('');

  lines.push('echo [2/5] Configurando Modo Juego y desbloqueando tope de 60 FPS (GameDVR/FSE)...');
  lines.push(
    `reg add "HKCU\\Software\\Microsoft\\GameBar" /v "AutoGameModeEnabled" /t REG_DWORD /d ${tweaks.gameModeEnabled ? 1 : 0} /f >nul 2>&1`,
  );

  if (tweaks.disableGameBar) {
    lines.push(
      'reg add "HKCU\\Software\\Microsoft\\GameBar" /v "UseNexusForGameBarEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    );
  }
  if (tweaks.unlockFpsDisableVsync) {
    lines.push(
      'reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_Enabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_FSEBehaviorMode" /t REG_DWORD /d 2 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_HonorUserFSEBehaviorMode" /t REG_DWORD /d 1 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR" /v "AppCaptureEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    );
  }
  if (tweaks.lowLatencyMode) {
    lines.push(
      'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" /v "SystemResponsiveness" /t REG_DWORD /d 0 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "GPU Priority" /t REG_DWORD /d 8 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Priority" /t REG_DWORD /d 6 /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Scheduling Category" /t REG_SZ /d "High" /f >nul 2>&1',
    );
    lines.push(
      'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\PowerThrottling" /v "PowerThrottlingOff" /t REG_DWORD /d 1 /f >nul 2>&1',
    );
  }
  if (tweaks.hardwareAcceleratedGpu) {
    lines.push(
      'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers" /v "HwSchMode" /t REG_DWORD /d 2 /f >nul 2>&1',
    );
  }
  lines.push('');

  if (tweaks.applyResolutionChange) {
    lines.push(
      `echo [3/5] Forzando resolucion ${targetW}x${targetH} y ${tweaks.forceMaxRefreshRate ? 'maximos Hz del monitor' : `${tweaks.refreshRate}Hz`}...`,
    );
    lines.push(
      buildDisplayModePowershellCommand(
        targetW,
        targetH,
        tweaks.refreshRate,
        tweaks.forceMaxRefreshRate,
      ),
    );
  } else {
    lines.push('echo [3/5] Cambio de resolucion global omitido (solo perfil).');
  }
  lines.push('');

  lines.push('echo [4/5] Optimizando memoria RAM y procesos en segundo plano...');
  for (const proc of activeProcs) {
    lines.push(`taskkill /IM "${proc.processName}" /F >nul 2>&1`);
  }
  if (tweaks.standbyRamTrim) {
    lines.push(
      'powershell -NoProfile -Command "Get-Process | Where-Object {$_.WorkingSet64 -gt 50MB} | ForEach-Object { try { $_.MinWorkingSet = [IntPtr]1048576 } catch {} }" >nul 2>&1',
    );
  }
  lines.push('');

  if (activeCleanups.length > 0) {
    lines.push('echo [5/5] Ejecutando limpieza de archivos temporales autorizada...');
    for (const item of activeCleanups) {
      if (item.id === 'clean-pc-temp') {
        lines.push('del /q /f /s "%TEMP%\\*" >nul 2>&1');
      } else if (item.id === 'clean-pc-wintemp') {
        lines.push('del /q /f /s "C:\\Windows\\Temp\\*" >nul 2>&1');
      } else if (item.id === 'clean-pc-dx') {
        lines.push('del /q /f /s "%LOCALAPPDATA%\\D3DSCache\\*" >nul 2>&1');
      } else if (item.id === 'clean-pc-recycle') {
        lines.push('powershell -NoProfile -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue" >nul 2>&1');
      }
    }
  } else {
    lines.push('echo [5/5] Limpieza de temporales omitida (sin permiso autorizado).');
  }
  lines.push('');

  if (linkedGame) {
    const args = buildGameLaunchArgs(linkedGame);
    const customFolderOrPath = linkedGame.executablePath?.trim() || '';
    let targetExec = linkedGame.identifier;
    if (customFolderOrPath) {
      if (/\.(exe|bat|lnk)$/i.test(customFolderOrPath)) {
        targetExec = customFolderOrPath;
      } else {
        const cleanDir = customFolderOrPath.replace(/[\\/]+$/, '');
        const rel = linkedGame.relativeExePath?.trim() || linkedGame.identifier;
        targetExec = `${cleanDir}\\${rel}`;
      }
    } else if (linkedGame.relativeExePath?.trim()) {
      targetExec = `%~dp0${linkedGame.relativeExePath.trim()}`;
    }

    lines.push(`echo Iniciando juego vinculado: ${linkedGame.name}...`);
    lines.push(`start "" /high "${targetExec}" ${args}`);
  }

  lines.push('echo.');
  lines.push('echo ==============================================================');
  lines.push('echo   LISTO: Todos los ajustes de PC fueron aplicados.');
  lines.push('echo ==============================================================');
  lines.push('pause');

  return lines.join('\r\n');
}

export function generatePcRestoreCmd(): string {
  return [
    '@echo off',
    'title BoosterFire - Restaurar ajustes originales de PC',
    'echo Restaurando plan de energia Equilibrado y barra de juegos...',
    'powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\GameBar" /v "UseNexusForGameBarEnabled" /t REG_DWORD /d 1 /f >nul 2>&1',
    'echo Restaurando resolucion 1920x1080 @ 60Hz...',
    buildDisplayModePowershellCommand(1920, 1080, 60, false),
    'echo Ajustes restaurados.',
    'pause',
  ].join('\r\n');
}

export function generateMobileShizukuScript(options: {
  tweaks: SystemTweaks['mobile'];
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
  linkedGame?: GameProfile;
}): string {
  const {tweaks, processes, cleanups, cleanupAuthorized, linkedGame} = options;
  const activeProcs = processes.filter((p) => p.platform === 'mobile' && p.selected);
  const activeCleanups = cleanupAuthorized
    ? cleanups.filter((c) => c.platform === 'mobile' && c.selected)
    : [];

  const targetW = linkedGame ? linkedGame.settings.resolutionWidth : tweaks.targetWidth;
  const targetH = linkedGame ? linkedGame.settings.resolutionHeight : tweaks.targetHeight;
  const targetDpi = linkedGame?.settings.dpiOverride || tweaks.targetDpi;
  const targetScale = linkedGame ? linkedGame.settings.renderScale : tweaks.renderScale;
  const targetFps = linkedGame ? linkedGame.settings.fpsLimit : tweaks.fpsLimit;
  const downscale = (targetScale / 100).toFixed(2);

  const lines: string[] = [
    '#!/system/bin/sh',
    '# ==============================================================',
    '# BoosterFire - Script para Celular Android con Shizuku (rish) o ADB',
    '# Sin Root. Ejecutalo en Termux con: sh boosterfire-shizuku.sh',
    '# (o usando rish de Shizuku: ./rish boosterfire-shizuku.sh)',
    '# ==============================================================',
    '',
    'echo "Aplicando ajustes BoosterFire en Android..."',
    '',
  ];

  if (tweaks.applyResolutionChange) {
    lines.push(`# 1. Resolucion y densidad DPI (${targetW}x${targetH} @ ${targetDpi} DPI)`);
    lines.push(`wm size ${targetW}x${targetH}`);
    lines.push(`wm density ${targetDpi}`);
    lines.push('');
  }

  if (tweaks.forceMaxRefreshRate) {
    const targetHz = Math.max(60, tweaks.refreshRate || 120);
    lines.push(`# 1b. Forzar tasa de refresco de pantalla a ${targetHz}Hz (>60 FPS)`);
    lines.push(`settings put system peak_refresh_rate ${targetHz}.0`);
    lines.push(`settings put system min_refresh_rate ${targetHz}.0`);
    lines.push(`settings put secure user_refresh_rate ${targetHz}`);
    lines.push('');
  }

  if (tweaks.disableAnimations) {
    lines.push('# 2. Reducir animaciones de ventana para mayor fluidez');
    lines.push('settings put global window_animation_scale 0.5');
    lines.push('settings put global transition_animation_scale 0.5');
    lines.push('settings put global animator_duration_scale 0.5');
    lines.push('');
  }

  if (tweaks.limitBackgroundProcesses > 0) {
    lines.push(`# 3. Limitar procesos en segundo plano (max ${tweaks.limitBackgroundProcesses})`);
    lines.push(`settings put global background_process_limit ${tweaks.limitBackgroundProcesses}`);
    lines.push('');
  }

  if (activeProcs.length > 0) {
    lines.push('# 4. Cerrar apps seleccionadas para liberar RAM');
    for (const proc of activeProcs) {
      lines.push(`am force-stop ${proc.processName}`);
    }
    lines.push('');
  }

  if (activeCleanups.length > 0) {
    lines.push('# 5. Limpieza de cache autorizada por el usuario');
    for (const item of activeCleanups) {
      if (item.id === 'clean-mob-trim') {
        lines.push('pm trim-caches 4G');
      } else if (item.id === 'clean-mob-logcat') {
        lines.push('logcat -c');
      } else if (item.id === 'clean-mob-thumbs') {
        lines.push('rm -rf /sdcard/DCIM/.thumbnails/*');
      }
    }
    lines.push('');
  }

  if (linkedGame) {
    lines.push(`# 6. Integracion grafica para ${linkedGame.name}`);
    lines.push(`cmd game mode ${tweaks.gameDriverMode} ${linkedGame.identifier}`);
    lines.push(
      `cmd game set --mode ${tweaks.gameDriverMode} --downscale ${downscale}${targetFps > 0 ? ` --fps ${targetFps}` : ''} ${linkedGame.identifier}`,
    );
    lines.push(`monkey -p ${linkedGame.identifier} -c android.intent.category.LAUNCHER 1`);
  } else {
    lines.push('# 6. Nota: para aplicar downscale/FPS por juego, agrega tu juego o pasa su paquete:');
    lines.push(`# cmd game set --mode ${tweaks.gameDriverMode} --downscale ${downscale}${targetFps > 0 ? ` --fps ${targetFps}` : ''} com.tu.juego`);
  }

  lines.push('');
  lines.push('echo "Listo. Para restaurar pantalla: wm size reset && wm density reset"');
  return lines.join('\n');
}

export function generateMobileRestoreScript(): string {
  return [
    '#!/system/bin/sh',
    '# Restaurar pantalla y animaciones originales en Android (Shizuku / ADB)',
    'wm size reset',
    'wm density reset',
    'settings delete system min_refresh_rate',
    'settings delete system peak_refresh_rate',
    'settings put global window_animation_scale 1',
    'settings put global transition_animation_scale 1',
    'settings put global animator_duration_scale 1',
    'settings put global background_process_limit -1',
    'echo "Pantalla y sistema Android restaurados."',
  ].join('\n');
}

export function generateOneClickGameLauncher(options: {
  game: GameProfile;
  tweaks: SystemTweaks;
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
}): {content: string; fileName: string} {
  const {game, tweaks, processes, cleanups, cleanupAuthorized} = options;
  const safeSlug = game.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  if (game.platform === 'pc') {
    return {
      content: generatePcCmdInstaller({
        tweaks: tweaks.pc,
        processes,
        cleanups,
        cleanupAuthorized,
        linkedGame: game,
      }),
      fileName: `BoosterFire-${safeSlug || 'juego'}.cmd`,
    };
  }

  return {
    content: generateMobileShizukuScript({
      tweaks: tweaks.mobile,
      processes,
      cleanups,
      cleanupAuthorized,
      linkedGame: game,
    }),
    fileName: `boosterfire-${safeSlug || 'juego'}-shizuku.sh`,
  };
}

function encodePowershellUtf16Base64(script: string): string {
  const bytes = new Uint8Array(script.length * 2);
  for (let i = 0; i < script.length; i++) {
    const code = script.charCodeAt(i);
    bytes[i * 2] = code & 0xff;
    bytes[i * 2 + 1] = (code >> 8) & 0xff;
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function generateNativeWindowsAppCmd(options: {
  tweaks: SystemTweaks['pc'];
  processes: BackgroundProcessItem[];
  cleanupAuthorized: boolean;
}): string {
  const {tweaks, processes, cleanupAuthorized} = options;
  const activeProcs = processes
    .filter((p) => p.platform === 'pc' && p.selected)
    .map((p) => `'${p.processName.replace(/'/g, '')}'`)
    .join(',');

  const defaultRes = `${tweaks.targetResolutionWidth}x${tweaks.targetResolutionHeight}`;
  const presetResList = [
    '3840x2160',
    '2560x1440',
    '1920x1080',
    '1600x900',
    '1366x768',
    '1280x720',
    '1152x648',
    '1024x576',
    '960x540',
    '854x480',
    '800x600',
    '640x480',
    '640x360',
  ];
  if (!presetResList.includes(defaultRes)) {
    presetResList.unshift(defaultRes);
  }
  const resItemsPs = presetResList.map((r) => `'${r}'`).join(',');

  const psScript = [
    'Add-Type -AssemblyName System.Windows.Forms',
    'Add-Type -AssemblyName System.Drawing',
    '[System.Windows.Forms.Application]::EnableVisualStyles()',
    '',
    '$dispCode = @"',
    'using System;',
    'using System.Runtime.InteropServices;',
    'public class BFDisp {',
    '  [StructLayout(LayoutKind.Sequential)]',
    '  public struct DEVMODE {',
    '    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string dmDeviceName;',
    '    public short dmSpecVersion,dmDriverVersion,dmSize,dmDriverExtra;',
    '    public int dmFields,dmPosX,dmPosY,dmDispOrient,dmFixedOutput;',
    '    public short dmColor,dmDuplex,dmYRes,dmTTOption,dmCollate;',
    '    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string dmFormName;',
    '    public short dmLogPixels;',
    '    public int dmBitsPerPel,dmPelsWidth,dmPelsHeight,dmDisplayFlags,dmDisplayFrequency;',
    '    public int dmICMMethod,dmICMIntent,dmMediaType,dmDitherType,dmReserved1,dmReserved2,dmPanningWidth,dmPanningHeight;',
    '  }',
    '  [DllImport("user32.dll")] public static extern int EnumDisplaySettings(string d,int m,ref DEVMODE dm);',
    '  [DllImport("user32.dll")] public static extern int ChangeDisplaySettings(ref DEVMODE dm,int f);',
    '  public static string SetMode(int w,int h,int hz,bool maxHz) {',
    '    DEVMODE m=new DEVMODE(); m.dmSize=(short)Marshal.SizeOf(m);',
    '    DEVMODE best=new DEVMODE(); bool found=false; int bestHz=0;',
    '    for(int i=0;EnumDisplaySettings(null,i,ref m)!=0;i++){',
    '      if(m.dmPelsWidth==w && m.dmPelsHeight==h){',
    '        if(maxHz){ if(m.dmDisplayFrequency>=bestHz){ bestHz=m.dmDisplayFrequency; best=m; found=true; } }',
    '        else if(m.dmDisplayFrequency==hz){ best=m; bestHz=m.dmDisplayFrequency; found=true; break; }',
    '        else if(!found || m.dmDisplayFrequency>bestHz){ best=m; bestHz=m.dmDisplayFrequency; found=true; }',
    '      }',
    '    }',
    '    if(found){',
    '      best.dmFields=0x180000|0x400000;',
    '      int r=ChangeDisplaySettings(ref best,1); if(r!=0){ ChangeDisplaySettings(ref best,0); }',
    '      return best.dmPelsWidth+"x"+best.dmPelsHeight+" @ "+best.dmDisplayFrequency+"Hz";',
    '    }',
    '    DEVMODE cur=new DEVMODE(); cur.dmSize=(short)Marshal.SizeOf(cur);',
    '    if(EnumDisplaySettings(null,-1,ref cur)!=0){',
    '      cur.dmPelsWidth=w; cur.dmPelsHeight=h; cur.dmFields=0x180000;',
    '      ChangeDisplaySettings(ref cur,0);',
    '      return w+"x"+h;',
    '    }',
    '    return "Sin cambio";',
    '  }',
    '}',
    '"@',
    'Add-Type -TypeDefinition $dispCode',
    '',
    '$bg = [System.Drawing.ColorTranslator]::FromHtml("#0B0F17")',
    '$panelBg = [System.Drawing.ColorTranslator]::FromHtml("#111827")',
    '$fg = [System.Drawing.ColorTranslator]::FromHtml("#F1F5F9")',
    '$muted = [System.Drawing.ColorTranslator]::FromHtml("#94A3B8")',
    '$blue = [System.Drawing.ColorTranslator]::FromHtml("#2563EB")',
    '$green = [System.Drawing.ColorTranslator]::FromHtml("#059669")',
    '$slateBtn = [System.Drawing.ColorTranslator]::FromHtml("#1E293B")',
    '',
    '$form = New-Object System.Windows.Forms.Form',
    '$form.Text = "BoosterFire - App Nativa PC"',
    '$form.Size = New-Object System.Drawing.Size(480, 520)',
    '$form.StartPosition = "CenterScreen"',
    '$form.FormBorderStyle = "FixedDialog"',
    '$form.MaximizeBox = $false',
    '$form.BackColor = $bg',
    '$form.ForeColor = $fg',
    '$form.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)',
    '',
    '$title = New-Object System.Windows.Forms.Label',
    '$title.Text = "BoosterFire PC (App Nativa)"',
    '$title.Font = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)',
    '$title.Location = New-Object System.Drawing.Point(20, 16)',
    '$title.AutoSize = $true',
    '$form.Controls.Add($title)',
    '',
    '$sub = New-Object System.Windows.Forms.Label',
    '$sub.Text = "Optimizador local para Windows sin navegador"',
    '$sub.ForeColor = $muted',
    '$sub.Location = New-Object System.Drawing.Point(22, 46)',
    '$sub.AutoSize = $true',
    '$form.Controls.Add($sub)',
    '',
    '$lblRes = New-Object System.Windows.Forms.Label',
    '$lblRes.Text = "Resolución objetivo:"',
    '$lblRes.Location = New-Object System.Drawing.Point(22, 82)',
    '$lblRes.AutoSize = $true',
    '$form.Controls.Add($lblRes)',
    '',
    '$cmbRes = New-Object System.Windows.Forms.ComboBox',
    '$cmbRes.Location = New-Object System.Drawing.Point(22, 104)',
    '$cmbRes.Size = New-Object System.Drawing.Size(420, 28)',
    '$cmbRes.DropDownStyle = "DropDownList"',
    '$cmbRes.BackColor = $panelBg',
    '$cmbRes.ForeColor = $fg',
    `@(${resItemsPs}) | ForEach-Object { [void]$cmbRes.Items.Add($_) }`,
    `$cmbRes.SelectedItem = '${defaultRes}'`,
    '$form.Controls.Add($cmbRes)',
    '',
    '$chkRes = New-Object System.Windows.Forms.CheckBox',
    '$chkRes.Text = "Aplicar resolución en Windows"',
    `$chkRes.Checked = $${tweaks.applyResolutionChange ? 'true' : 'false'}`,
    '$chkRes.Location = New-Object System.Drawing.Point(22, 146)',
    '$chkRes.Size = New-Object System.Drawing.Size(420, 24)',
    '$form.Controls.Add($chkRes)',
    '',
    '$chkMaxHz = New-Object System.Windows.Forms.CheckBox',
    '$chkMaxHz.Text = "Forzar máximos Hz del monitor (>60 Hz)"',
    `$chkMaxHz.Checked = $${tweaks.forceMaxRefreshRate ? 'true' : 'false'}`,
    '$chkMaxHz.Location = New-Object System.Drawing.Point(22, 176)',
    '$chkMaxHz.Size = New-Object System.Drawing.Size(420, 24)',
    '$form.Controls.Add($chkMaxHz)',
    '',
    '$chkFps = New-Object System.Windows.Forms.CheckBox',
    '$chkFps.Text = "Desbloquear 60 FPS (GameDVR/FSE + CPU 100% + GPU)"',
    `$chkFps.Checked = $${tweaks.unlockFpsDisableVsync ? 'true' : 'false'}`,
    '$chkFps.Location = New-Object System.Drawing.Point(22, 206)',
    '$chkFps.Size = New-Object System.Drawing.Size(420, 24)',
    '$form.Controls.Add($chkFps)',
    '',
    '$chkRam = New-Object System.Windows.Forms.CheckBox',
    '$chkRam.Text = "Cerrar apps en 2do plano y liberar memoria RAM"',
    `$chkRam.Checked = $${tweaks.standbyRamTrim ? 'true' : 'false'}`,
    '$chkRam.Location = New-Object System.Drawing.Point(22, 236)',
    '$chkRam.Size = New-Object System.Drawing.Size(420, 24)',
    '$form.Controls.Add($chkRam)',
    '',
    '$chkTemp = New-Object System.Windows.Forms.CheckBox',
    '$chkTemp.Text = "Limpiar archivos temporales (%TEMP%)"',
    `$chkTemp.Checked = $${cleanupAuthorized ? 'true' : 'false'}`,
    '$chkTemp.Location = New-Object System.Drawing.Point(22, 266)',
    '$chkTemp.Size = New-Object System.Drawing.Size(420, 24)',
    '$form.Controls.Add($chkTemp)',
    '',
    '$status = New-Object System.Windows.Forms.Label',
    '$status.Text = "Listo para optimizar."',
    '$status.ForeColor = $muted',
    '$status.Location = New-Object System.Drawing.Point(22, 306)',
    '$status.Size = New-Object System.Drawing.Size(420, 48)',
    '$form.Controls.Add($status)',
    '',
    'function Apply-BoosterFire {',
    '  $parts = ($cmbRes.SelectedItem.ToString()) -split "x"',
    '  $w = [int]$parts[0]; $h = [int]$parts[1]',
    '  & powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c 2>$null',
    '  $modeMsg = "Sin cambio de pantalla"',
    '  if ($chkRes.Checked) {',
    `    $modeMsg = [BFDisp]::SetMode($w, $h, ${tweaks.refreshRate}, $chkMaxHz.Checked)`,
    '  }',
    '  if ($chkFps.Checked) {',
    '    & powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN 100 2>$null',
    '    & powercfg /setactive SCHEME_CURRENT 2>$null',
    '    & reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_Enabled" /t REG_DWORD /d 0 /f 2>$null',
    '    & reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_FSEBehaviorMode" /t REG_DWORD /d 2 /f 2>$null',
    '    & reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR" /v "AppCaptureEnabled" /t REG_DWORD /d 0 /f 2>$null',
    '    & reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "GPU Priority" /t REG_DWORD /d 8 /f 2>$null',
    '  }',
    '  if ($chkRam.Checked) {',
    `    foreach ($p in @(${activeProcs})) { & taskkill /IM $p /F 2>$null }`,
    '    Get-Process | Where-Object {$_.WorkingSet64 -gt 50MB} | ForEach-Object { try { $_.MinWorkingSet = [IntPtr]1048576 } catch {} }',
    '  }',
    '  if ($chkTemp.Checked) {',
    '    Remove-Item "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue',
    '  }',
    '  $status.Text = "Aplicado: $modeMsg | Energia y FPS optimizados."',
    '}',
    '',
    '$btnApply = New-Object System.Windows.Forms.Button',
    '$btnApply.Text = "Aplicar Optimizaciones"',
    '$btnApply.BackColor = $blue',
    '$btnApply.FlatStyle = "Flat"',
    '$btnApply.FlatAppearance.BorderSize = 0',
    '$btnApply.Location = New-Object System.Drawing.Point(22, 366)',
    '$btnApply.Size = New-Object System.Drawing.Size(205, 42)',
    '$btnApply.Add_Click({ Apply-BoosterFire })',
    '$form.Controls.Add($btnApply)',
    '',
    '$btnGame = New-Object System.Windows.Forms.Button',
    '$btnGame.Text = "Elegir y Abrir Juego (.exe)"',
    '$btnGame.BackColor = $green',
    '$btnGame.FlatStyle = "Flat"',
    '$btnGame.FlatAppearance.BorderSize = 0',
    '$btnGame.Location = New-Object System.Drawing.Point(237, 366)',
    '$btnGame.Size = New-Object System.Drawing.Size(205, 42)',
    '$btnGame.Add_Click({',
    '  Apply-BoosterFire',
    '  $dlg = New-Object System.Windows.Forms.OpenFileDialog',
    '  $dlg.Filter = "Ejecutables (*.exe)|*.exe"',
    '  if ($dlg.ShowDialog() -eq "OK") {',
    '    $proc = Start-Process -FilePath $dlg.FileName -ArgumentList "+fps_max 0 -high" -PassThru',
    '    try { $proc.PriorityClass = "High" } catch {}',
    '    $status.Text = "Juego iniciado en prioridad Alta: " + [System.IO.Path]::GetFileName($dlg.FileName)',
    '  }',
    '})',
    '$form.Controls.Add($btnGame)',
    '',
    '$btnRestore = New-Object System.Windows.Forms.Button',
    '$btnRestore.Text = "Restaurar pantalla y energía original"',
    '$btnRestore.BackColor = $slateBtn',
    '$btnRestore.FlatStyle = "Flat"',
    '$btnRestore.FlatAppearance.BorderSize = 0',
    '$btnRestore.Location = New-Object System.Drawing.Point(22, 420)',
    '$btnRestore.Size = New-Object System.Drawing.Size(420, 36)',
    '$btnRestore.Add_Click({',
    '  & powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e 2>$null',
    '  $msg = [BFDisp]::SetMode(1920, 1080, 60, $false)',
    '  $status.Text = "Restaurado: $msg | Plan equilibrado"',
    '})',
    '$form.Controls.Add($btnRestore)',
    '',
    '[void]$form.ShowDialog()',
  ].join('\r\n');

  return [
    '@echo off',
    'title BoosterFire - App Nativa PC',
    'set "BF_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -STA -Command "$ErrorActionPreference=\'Stop\'; $p=Join-Path $env:TEMP \'bf_portable.ps1\'; $mk=\'::BOOSTERFIRE_\'+\'PS::\'; $raw=[IO.File]::ReadAllText($env:BF_SELF, [Text.Encoding]::UTF8); $m=[regex]::Split($raw, \'\\r?\\n\'+$mk+\'\\r?\\n\'); if($m.Count -lt 2){throw \'No se encontro el bloque de ejecucion.\'}; [IO.File]::WriteAllText($p, $m[1], [Text.Encoding]::UTF8); try { & $p } finally { Remove-Item $p -Force -ErrorAction SilentlyContinue }"',
    'if errorlevel 1 (',
    '  echo Hubo un error abriendo BoosterFire.',
    '  pause',
    ')',
    'exit /b 0',
    '::BOOSTERFIRE_PS::',
    psScript,
  ].join('\r\n');
}

export function generateWindowsInstallerCmd(options: {
  tweaks: SystemTweaks['pc'];
  processes: BackgroundProcessItem[];
  cleanupAuthorized: boolean;
}): string {
  const {tweaks, processes, cleanupAuthorized} = options;
  const activeProcs = processes
    .filter((p) => p.platform === 'pc' && p.selected)
    .map((p) => `"${p.processName.replace(/"/g, '')}"`)
    .join(',');

  const defaultRes = `${tweaks.targetResolutionWidth}x${tweaks.targetResolutionHeight}`;
  const presetResList = [
    '3840x2160',
    '2560x1440',
    '1920x1080',
    '1600x900',
    '1366x768',
    '1280x720',
    '1152x648',
    '1024x576',
    '960x540',
    '854x480',
    '800x600',
    '640x480',
    '640x360',
  ];
  if (!presetResList.includes(defaultRes)) {
    presetResList.unshift(defaultRes);
  }
  const resItemsCs = presetResList.map((r) => `"${r}"`).join(',');

  // Strict C# 5 compatible code for built-in Windows .NET v4 csc.exe (WinExe, zero CMD window)
  const csSource = [
    'using System;',
    'using System.Diagnostics;',
    'using System.Drawing;',
    'using System.IO;',
    'using System.Runtime.InteropServices;',
    'using System.Windows.Forms;',
    '',
    'namespace BoosterFireApp {',
    '  public class BFDisp {',
    '    [StructLayout(LayoutKind.Sequential)]',
    '    public struct DEVMODE {',
    '      [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmDeviceName;',
    '      public short dmSpecVersion, dmDriverVersion, dmSize, dmDriverExtra;',
    '      public int dmFields, dmPosX, dmPosY, dmDispOrient, dmFixedOutput;',
    '      public short dmColor, dmDuplex, dmYRes, dmTTOption, dmCollate;',
    '      [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmFormName;',
    '      public short dmLogPixels;',
    '      public int dmBitsPerPel, dmPelsWidth, dmPelsHeight, dmDisplayFlags, dmDisplayFrequency;',
    '      public int dmICMMethod, dmICMIntent, dmMediaType, dmDitherType, dmReserved1, dmReserved2, dmPanningWidth, dmPanningHeight;',
    '    }',
    '    [DllImport("user32.dll")] public static extern int EnumDisplaySettings(string d, int m, ref DEVMODE dm);',
    '    [DllImport("user32.dll")] public static extern int ChangeDisplaySettings(ref DEVMODE dm, int f);',
    '    public static string SetMode(int w, int h, int hz, bool maxHz) {',
    '      DEVMODE m = new DEVMODE(); m.dmSize = (short)Marshal.SizeOf(m);',
    '      DEVMODE best = new DEVMODE(); bool found = false; int bestHz = 0;',
    '      for (int i = 0; EnumDisplaySettings(null, i, ref m) != 0; i++) {',
    '        if (m.dmPelsWidth == w && m.dmPelsHeight == h) {',
    '          if (maxHz) { if (m.dmDisplayFrequency >= bestHz) { bestHz = m.dmDisplayFrequency; best = m; found = true; } }',
    '          else if (m.dmDisplayFrequency == hz) { best = m; bestHz = m.dmDisplayFrequency; found = true; break; }',
    '          else if (!found || m.dmDisplayFrequency > bestHz) { best = m; bestHz = m.dmDisplayFrequency; found = true; }',
    '        }',
    '      }',
    '      if (found) {',
    '        best.dmFields = 0x180000 | 0x400000;',
    '        int r = ChangeDisplaySettings(ref best, 1); if (r != 0) { ChangeDisplaySettings(ref best, 0); }',
    '        return best.dmPelsWidth + "x" + best.dmPelsHeight + " @ " + best.dmDisplayFrequency + "Hz";',
    '      }',
    '      DEVMODE cur = new DEVMODE(); cur.dmSize = (short)Marshal.SizeOf(cur);',
    '      if (EnumDisplaySettings(null, -1, ref cur) != 0) {',
    '        cur.dmPelsWidth = w; cur.dmPelsHeight = h; cur.dmFields = 0x180000;',
    '        ChangeDisplaySettings(ref cur, 0);',
    '        return w + "x" + h;',
    '      }',
    '      return "Sin cambio";',
    '    }',
    '  }',
    '',
    '  public class MainForm : Form {',
    '    private ComboBox cmbRes;',
    '    private CheckBox chkRes, chkMaxHz, chkFps, chkRam, chkTemp;',
    '    private Label lblStatus;',
    `    private static readonly string[] TargetProcs = new string[] { ${activeProcs} };`,
    '',
    '    public MainForm() {',
    '      this.Text = "BoosterFire PC";',
    '      this.Size = new Size(490, 535);',
    '      this.StartPosition = FormStartPosition.CenterScreen;',
    '      this.FormBorderStyle = FormBorderStyle.FixedDialog;',
    '      this.MaximizeBox = false;',
    '      this.BackColor = ColorTranslator.FromHtml("#0B0F17");',
    '      this.ForeColor = ColorTranslator.FromHtml("#F1F5F9");',
    '      this.Font = new Font("Segoe UI", 9.5f);',
    '      try { this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch {}',
    '',
    '      Color panelBg = ColorTranslator.FromHtml("#111827");',
    '      Color muted = ColorTranslator.FromHtml("#94A3B8");',
    '      Color blue = ColorTranslator.FromHtml("#2563EB");',
    '      Color green = ColorTranslator.FromHtml("#059669");',
    '      Color slateBtn = ColorTranslator.FromHtml("#1E293B");',
    '',
    '      Label title = new Label();',
    '      title.Text = "BoosterFire PC";',
    '      title.Font = new Font("Segoe UI", 15f, FontStyle.Bold);',
    '      title.Location = new Point(22, 16);',
    '      title.AutoSize = true;',
    '      this.Controls.Add(title);',
    '',
    '      Label sub = new Label();',
    '      sub.Text = "Aplicacion instalada en Windows (sin navegador ni CMD)";',
    '      sub.ForeColor = muted;',
    '      sub.Location = new Point(24, 48);',
    '      sub.AutoSize = true;',
    '      this.Controls.Add(sub);',
    '',
    '      Label lblRes = new Label();',
    '      lblRes.Text = "Resolucion objetivo:";',
    '      lblRes.Location = new Point(24, 84);',
    '      lblRes.AutoSize = true;',
    '      this.Controls.Add(lblRes);',
    '',
    '      cmbRes = new ComboBox();',
    '      cmbRes.Location = new Point(24, 106);',
    '      cmbRes.Size = new Size(424, 28);',
    '      cmbRes.DropDownStyle = ComboBoxStyle.DropDownList;',
    '      cmbRes.BackColor = panelBg;',
    '      cmbRes.ForeColor = this.ForeColor;',
    `      cmbRes.Items.AddRange(new object[] { ${resItemsCs} });`,
    `      cmbRes.SelectedItem = "${defaultRes}";`,
    '      this.Controls.Add(cmbRes);',
    '',
    `      chkRes = MakeCheck("Aplicar resolucion en Windows", ${tweaks.applyResolutionChange ? 'true' : 'false'}, 148);`,
    `      chkMaxHz = MakeCheck("Forzar maximos Hz del monitor (>60 Hz)", ${tweaks.forceMaxRefreshRate ? 'true' : 'false'}, 178);`,
    `      chkFps = MakeCheck("Desbloquear 60 FPS (GameDVR/FSE + CPU 100% + GPU)", ${tweaks.unlockFpsDisableVsync ? 'true' : 'false'}, 208);`,
    `      chkRam = MakeCheck("Cerrar apps en 2do plano y liberar memoria RAM", ${tweaks.standbyRamTrim ? 'true' : 'false'}, 238);`,
    `      chkTemp = MakeCheck("Limpiar archivos temporales (%TEMP%)", ${cleanupAuthorized ? 'true' : 'false'}, 268);`,
    '',
    '      lblStatus = new Label();',
    '      lblStatus.Text = "Listo para optimizar tu PC.";',
    '      lblStatus.ForeColor = muted;',
    '      lblStatus.Location = new Point(24, 308);',
    '      lblStatus.Size = new Size(424, 48);',
    '      this.Controls.Add(lblStatus);',
    '',
    '      Button btnApply = MakeBtn("Aplicar Optimizaciones", blue, 24, 368, 206, 42);',
    '      btnApply.Click += delegate { ApplyAll(); };',
    '',
    '      Button btnGame = MakeBtn("Elegir y Abrir Juego (.exe)", green, 242, 368, 206, 42);',
    '      btnGame.Click += delegate {',
    '        ApplyAll();',
    '        OpenFileDialog dlg = new OpenFileDialog();',
    '        dlg.Filter = "Ejecutables (*.exe)|*.exe";',
    '        if (dlg.ShowDialog() == DialogResult.OK) {',
    '          try {',
    '            ProcessStartInfo psi = new ProcessStartInfo(dlg.FileName, "+fps_max 0 -high");',
    '            psi.WorkingDirectory = Path.GetDirectoryName(dlg.FileName);',
    '            Process gp = Process.Start(psi);',
    '            if (gp != null) { try { gp.PriorityClass = ProcessPriorityClass.High; } catch {} }',
    '            lblStatus.Text = "Juego iniciado en prioridad Alta: " + Path.GetFileName(dlg.FileName);',
    '          } catch (Exception ex) { lblStatus.Text = "Error al abrir: " + ex.Message; }',
    '        }',
    '      };',
    '',
    '      Button btnRestore = MakeBtn("Restaurar pantalla y energia original", slateBtn, 24, 422, 424, 36);',
    '      btnRestore.Click += delegate {',
    '        RunHidden("powercfg", "/setactive 381b4222-f694-41f0-9685-ff5bb260df2e");',
    '        string msg = BFDisp.SetMode(1920, 1080, 60, false);',
    '        lblStatus.Text = "Restaurado: " + msg + " | Plan equilibrado";',
    '      };',
    '    }',
    '',
    '    private CheckBox MakeCheck(string text, bool isChecked, int y) {',
    '      CheckBox c = new CheckBox();',
    '      c.Text = text;',
    '      c.Checked = isChecked;',
    '      c.Location = new Point(24, y);',
    '      c.Size = new Size(424, 24);',
    '      this.Controls.Add(c);',
    '      return c;',
    '    }',
    '',
    '    private Button MakeBtn(string text, Color bg, int x, int y, int w, int h) {',
    '      Button b = new Button();',
    '      b.Text = text;',
    '      b.BackColor = bg;',
    '      b.FlatStyle = FlatStyle.Flat;',
    '      b.FlatAppearance.BorderSize = 0;',
    '      b.Location = new Point(x, y);',
    '      b.Size = new Size(w, h);',
    '      this.Controls.Add(b);',
    '      return b;',
    '    }',
    '',
    '    private static void RunHidden(string exe, string args) {',
    '      try {',
    '        ProcessStartInfo psi = new ProcessStartInfo(exe, args);',
    '        psi.CreateNoWindow = true;',
    '        psi.UseShellExecute = false;',
    '        psi.WindowStyle = ProcessWindowStyle.Hidden;',
    '        Process p = Process.Start(psi);',
    '        if (p != null) p.WaitForExit(4000);',
    '      } catch {}',
    '    }',
    '',
    '    private void ApplyAll() {',
    '      string[] parts = cmbRes.SelectedItem.ToString().Split(\'x\');',
    '      int w = int.Parse(parts[0]); int h = int.Parse(parts[1]);',
    '      RunHidden("powercfg", "/setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c");',
    '      string modeMsg = "Sin cambio de pantalla";',
    '      if (chkRes.Checked) {',
    `        modeMsg = BFDisp.SetMode(w, h, ${tweaks.refreshRate}, chkMaxHz.Checked);`,
    '      }',
    '      if (chkFps.Checked) {',
    '        RunHidden("powercfg", "/setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN 100");',
    '        RunHidden("powercfg", "/setactive SCHEME_CURRENT");',
    '        RunHidden("reg", "add \\"HKCU\\\\System\\\\GameConfigStore\\" /v \\"GameDVR_Enabled\\" /t REG_DWORD /d 0 /f");',
    '        RunHidden("reg", "add \\"HKCU\\\\System\\\\GameConfigStore\\" /v \\"GameDVR_FSEBehaviorMode\\" /t REG_DWORD /d 2 /f");',
    '        RunHidden("reg", "add \\"HKCU\\\\Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\GameDVR\\" /v \\"AppCaptureEnabled\\" /t REG_DWORD /d 0 /f");',
    '        RunHidden("reg", "add \\"HKLM\\\\SOFTWARE\\\\Microsoft\\\\Windows NT\\\\CurrentVersion\\\\Multimedia\\\\SystemProfile\\\\Tasks\\\\Games\\" /v \\"GPU Priority\\" /t REG_DWORD /d 8 /f");',
    '      }',
    '      if (chkRam.Checked) {',
    '        for (int i = 0; i < TargetProcs.Length; i++) {',
    '          RunHidden("taskkill", "/IM \\"" + TargetProcs[i] + "\\" /F");',
    '        }',
    '        foreach (Process p in Process.GetProcesses()) {',
    '          try { if (p.WorkingSet64 > 52428800L) p.MinWorkingSet = (IntPtr)1048576; } catch {}',
    '        }',
    '      }',
    '      if (chkTemp.Checked) {',
    '        string tempDir = Path.GetTempPath();',
    '        foreach (string f in Directory.GetFiles(tempDir)) { try { File.Delete(f); } catch {} }',
    '        foreach (string d in Directory.GetDirectories(tempDir)) { try { Directory.Delete(d, true); } catch {} }',
    '      }',
    '      lblStatus.Text = "Aplicado: " + modeMsg + " | Energia, RAM y FPS optimizados.";',
    '    }',
    '',
    '    [STAThread]',
    '    public static void Main() {',
    '      Application.EnableVisualStyles();',
    '      Application.SetCompatibleTextRenderingDefault(false);',
    '      Application.Run(new MainForm());',
    '    }',
    '  }',
    '}',
  ].join('\r\n');

  const csB64 = encodePowershellUtf16Base64(csSource);

  const installPs = [
    '$ErrorActionPreference = "Stop"',
    'try {',
    '  Add-Type -AssemblyName System.Drawing',
    '  $installDir = Join-Path $env:LOCALAPPDATA "BoosterFire"',
    '  New-Item -ItemType Directory -Path $installDir -Force | Out-Null',
    '  $csPath = Join-Path $installDir "BoosterFire.cs"',
    '  $exePath = Join-Path $installDir "BoosterFire.exe"',
    '  $icoPath = Join-Path $installDir "BoosterFire.ico"',
    '  $uninstPath = Join-Path $installDir "Desinstalar-BoosterFire.cmd"',
    '',
    '  $bmp = New-Object System.Drawing.Bitmap(64, 64)',
    '  $g = [System.Drawing.Graphics]::FromImage($bmp)',
    '  $g.SmoothingMode = "AntiAlias"',
    '  $g.Clear([System.Drawing.Color]::FromArgb(11, 15, 23))',
    '  $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(37, 99, 235))',
    '  $g.FillEllipse($brush, 8, 8, 48, 48)',
    '  $bolt = [System.Drawing.Point[]]@((New-Object System.Drawing.Point(35, 14)), (New-Object System.Drawing.Point(22, 34)), (New-Object System.Drawing.Point(32, 34)), (New-Object System.Drawing.Point(28, 50)), (New-Object System.Drawing.Point(43, 29)), (New-Object System.Drawing.Point(33, 29)))',
    '  $g.FillPolygon([System.Drawing.Brushes]::White, $bolt)',
    '  $g.Dispose()',
    '  $ico = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())',
    '  $fs = [System.IO.File]::Create($icoPath)',
    '  $ico.Save($fs)',
    '  $fs.Close()',
    '',
    `  $csText = [System.Text.Encoding]::Unicode.GetString([System.Convert]::FromBase64String("${csB64}"))`,
    '  [System.IO.File]::WriteAllText($csPath, $csText, [System.Text.Encoding]::UTF8)',
    '',
    '  $csc64 = "$env:WINDIR\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
    '  $csc32 = "$env:WINDIR\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
    '  $csc = if (Test-Path $csc64) { $csc64 } else { $csc32 }',
    '  if (!(Test-Path $csc)) { throw "No se encontro el compilador .NET Framework (csc.exe)." }',
    '',
    '  $cscOut = & $csc /nologo /utf8output /target:winexe /optimize+ "/out:$exePath" "/win32icon:$icoPath" /reference:System.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll "$csPath" 2>&1',
    '  if ($LASTEXITCODE -ne 0 -or !(Test-Path $exePath)) { throw ("Fallo al compilar BoosterFire.exe: " + ($cscOut -join " ")) }',
    '',
    '  $ws = New-Object -ComObject WScript.Shell',
    '  $desktopLnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "BoosterFire.lnk"',
    '  $startMenuLnk = Join-Path ([Environment]::GetFolderPath("Programs")) "BoosterFire.lnk"',
    '  foreach ($lnk in @($desktopLnk, $startMenuLnk)) {',
    '    $sc = $ws.CreateShortcut($lnk)',
    '    $sc.TargetPath = $exePath',
    '    $sc.WorkingDirectory = $installDir',
    '    $sc.IconLocation = "$exePath,0"',
    '    $sc.Save()',
    '  }',
    '',
    '  $uninstCmd = "@echo off`r`nrmdir /s /q `"$installDir`"`r`ndel /q `"$desktopLnk`"`r`ndel /q `"$startMenuLnk`"`r`nreg delete `"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BoosterFire`" /f >nul 2>&1`r`necho BoosterFire desinstalado.`r`npause"',
    '  [System.IO.File]::WriteAllText($uninstPath, $uninstCmd, [System.Text.Encoding]::ASCII)',
    '',
    '  $regKey = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BoosterFire"',
    '  New-Item -Path $regKey -Force | Out-Null',
    '  Set-ItemProperty -Path $regKey -Name "DisplayName" -Value "BoosterFire PC"',
    '  Set-ItemProperty -Path $regKey -Name "DisplayIcon" -Value $exePath',
    '  Set-ItemProperty -Path $regKey -Name "UninstallString" -Value $uninstPath',
    '  Set-ItemProperty -Path $regKey -Name "InstallLocation" -Value $installDir',
    '  Set-ItemProperty -Path $regKey -Name "NoModify" -Value 1 -Type DWord',
    '  Set-ItemProperty -Path $regKey -Name "NoRepair" -Value 1 -Type DWord',
    '',
    '  Write-Host "BoosterFire.exe instalado correctamente en $exePath" -ForegroundColor Green',
    '  Start-Process -FilePath $exePath',
    '} catch {',
    '  Write-Host ("Error de instalacion: " + $_.Exception.Message) -ForegroundColor Red',
    '  exit 1',
    '}',
  ].join('\r\n');

  return [
    '@echo off',
    'title Instalador de BoosterFire PC (.exe)',
    'color 0B',
    'echo ==============================================================',
    'echo   Instalando BoosterFire.exe 100%% en tu computadora Windows...',
    'echo ==============================================================',
    'set "BF_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference=\'Stop\'; $p=Join-Path $env:TEMP \'bf_install.ps1\'; $mk=\'::BOOSTERFIRE_\'+\'PS::\'; $raw=[IO.File]::ReadAllText($env:BF_SELF, [Text.Encoding]::UTF8); $m=[regex]::Split($raw, \'\\r?\\n\'+$mk+\'\\r?\\n\'); if($m.Count -lt 2){throw \'No se encontro el bloque de instalacion.\'}; [IO.File]::WriteAllText($p, $m[1], [Text.Encoding]::UTF8); try { & $p; if($LASTEXITCODE -and $LASTEXITCODE -ne 0){ exit $LASTEXITCODE } } finally { Remove-Item $p -Force -ErrorAction SilentlyContinue }"',
    'if errorlevel 1 (',
    '  echo Hubo un error instalando BoosterFire.',
    '  pause',
    '  exit /b 1',
    ')',
    'exit /b 0',
    '::BOOSTERFIRE_PS::',
    installPs,
  ].join('\r\n');
}
