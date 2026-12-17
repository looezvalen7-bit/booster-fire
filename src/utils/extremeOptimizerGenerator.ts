import {BackgroundProcessItem, SystemTweaks} from '../types/optimizer';

export const EXTREME_RAM_PROCESSES: string[] = [
  'msedge.exe',
  'msedgewebview2.exe',
  'Widgets.exe',
  'WidgetService.exe',
  'SearchHost.exe',
  'SearchApp.exe',
  'OneDrive.exe',
  'Teams.exe',
  'ms-teams.exe',
  'Skype.exe',
  'Cortana.exe',
  'PhoneExperienceHost.exe',
  'YourPhone.exe',
  'GameBar.exe',
  'GameBarFTServer.exe',
  'CompatTelRunner.exe',
  'Clipchamp.exe',
  'CCXProcess.exe',
  'AdobeIPCBroker.exe',
  'AdobeUpdateService.exe',
  'jusched.exe',
  'Discord.exe',
  'Spotify.exe',
  'SteamWebHelper.exe',
  'EpicGamesLauncher.exe',
  'Overwolf.exe',
];

export function generateExtreme100PcCmd(options?: {
  tweaks?: SystemTweaks['pc'];
  processes?: BackgroundProcessItem[];
  skipSelfElevate?: boolean;
}): string {
  const extraProcs = (options?.processes || [])
    .filter((p) => p.platform === 'pc' && p.selected)
    .map((p) => p.processName.trim())
    .filter(Boolean);

  // Merge unique processes while strictly never touching Windows graphics/shell processes
  const protectedProcs = new Set([
    'explorer.exe',
    'dwm.exe',
    'csrss.exe',
    'winlogon.exe',
    'services.exe',
    'lsass.exe',
    'svchost.exe',
    'sihost.exe',
    'taskhostw.exe',
    'startmenuexperiencehost.exe',
    'shellexperiencehost.exe',
  ]);

  const killSet = new Set<string>();
  for (const proc of [...EXTREME_RAM_PROCESSES, ...extraProcs]) {
    if (!protectedProcs.has(proc.toLowerCase())) {
      killSet.add(proc);
    }
  }

  const lines: string[] = [
    '@echo off',
    'setlocal EnableExtensions',
    'title BoosterFire - MODO EXTREMO 100% (RAM + FPS · Grafica Windows intacta)',
    'color 0B',
    '',
  ];

  if (!options?.skipSelfElevate) {
    lines.push(':: Solicitar permisos de Administrador automaticamente');
    lines.push('net session >nul 2>&1');
    lines.push('if %errorlevel% neq 0 (');
    lines.push('  echo Solicitando permisos de Administrador para Modo Extremo 100%%...');
    lines.push('  powershell -NoProfile -Command "Start-Process -FilePath \'%~f0\' -Verb RunAs"');
    lines.push('  exit /b 0');
    lines.push(')');
    lines.push('');
  }

  lines.push('echo ====================================================================');
  lines.push('echo   BOOSTERFIRE MODO EXTREMO 100%% (CON GRAFICA DE WINDOWS INTACTA)');
  lines.push('echo   Liberando RAM real, cerrando procesos pesados y optimizando PC...');
  lines.push('echo ====================================================================');
  lines.push('echo.');
  lines.push('');
  lines.push('echo [1/6] Cerrando procesos y apps en segundo plano que consumen RAM...');

  for (const proc of killSet) {
    lines.push(`taskkill /IM "${proc}" /F >nul 2>&1`);
  }

  lines.push('');
  lines.push('echo [2/6] Desactivando servicios pesados que comen RAM (sin tocar grafica de Windows)...');
  lines.push('sc stop WSearch >nul 2>&1');
  lines.push('sc config WSearch start= disabled >nul 2>&1');
  lines.push('sc stop SysMain >nul 2>&1');
  lines.push('sc config SysMain start= disabled >nul 2>&1');
  lines.push('sc stop DiagTrack >nul 2>&1');
  lines.push('sc config DiagTrack start= disabled >nul 2>&1');
  lines.push('sc stop dmwappushservice >nul 2>&1');
  lines.push('sc config dmwappushservice start= disabled >nul 2>&1');
  lines.push('sc stop MapsBroker >nul 2>&1');
  lines.push('sc config MapsBroker start= disabled >nul 2>&1');
  lines.push('sc stop WerSvc >nul 2>&1');
  lines.push('sc config WerSvc start= disabled >nul 2>&1');
  lines.push('sc stop DoSvc >nul 2>&1');
  lines.push('sc config DoSvc start= demand >nul 2>&1');
  lines.push('sc config Fax start= disabled >nul 2>&1');
  lines.push('sc config XblAuthManager start= demand >nul 2>&1');
  lines.push('sc config XblGameSave start= demand >nul 2>&1');
  lines.push('sc config XboxNetApiSvc start= demand >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications" /v "GlobalUserDisabled" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Search" /v "BackgroundAppGlobalToggle" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Search" /v "BingSearchEnabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Policies\\Microsoft\\Windows\\Explorer" /v "DisableSearchBoxSuggestions" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced" /v "TaskbarDa" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Dsh" /v "AllowNewsAndInterests" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge" /v "StartupBoostEnabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge" /v "BackgroundModeEnabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection" /v "AllowTelemetry" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows\\Windows Error Reporting" /v "Disabled" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo" /v "Enabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Serialize" /v "StartupDelayInMSec" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'C:\\Games\',\'C:\\Juegos\',\'C:\\Program Files (x86)\\Steam\\steamapps\',\'C:\\Program Files\\Epic Games\')){ if(Test-Path $p){ Add-MpPreference -ExclusionPath $p -ErrorAction SilentlyContinue } }" >nul 2>&1');

  lines.push('');
  lines.push('echo [3/6] Optimizando CPU, GPU, energia y baja latencia al 100%% (Grafica Windows intacta)...');
  lines.push('powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 >nul 2>&1');
  lines.push('powercfg /setactive e9a42b02-d5df-448d-aa00-03f14749eb61 >nul 2>&1 || powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c >nul 2>&1');
  lines.push('powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN 100 >nul 2>&1');
  lines.push('powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMAX 100 >nul 2>&1');
  lines.push('powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR CPMINCORES 100 >nul 2>&1');
  lines.push('powercfg /setactive SCHEME_CURRENT >nul 2>&1');
  lines.push('reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\PowerThrottling" /v "PowerThrottlingOff" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\PriorityControl" /v "Win32PrioritySeparation" /t REG_DWORD /d 38 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers" /v "HwSchMode" /t REG_DWORD /d 2 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\GameBar" /v "AutoGameModeEnabled" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\GameBar" /v "UseNexusForGameBarEnabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_Enabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_FSEBehaviorMode" /t REG_DWORD /d 2 /f >nul 2>&1');
  lines.push('reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_HonorUserFSEBehaviorMode" /t REG_DWORD /d 1 /f >nul 2>&1');
  lines.push('reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR" /v "AppCaptureEnabled" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" /v "SystemResponsiveness" /t REG_DWORD /d 0 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" /v "NetworkThrottlingIndex" /t REG_DWORD /d 4294967295 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "GPU Priority" /t REG_DWORD /d 8 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Priority" /t REG_DWORD /d 6 /f >nul 2>&1');
  lines.push('reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Scheduling Category" /t REG_SZ /d "High" /f >nul 2>&1');
  lines.push('reg add "HKCU\\Control Panel\\Mouse" /v "MouseSpeed" /t REG_SZ /d "0" /f >nul 2>&1');
  lines.push('reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold1" /t REG_SZ /d "0" /f >nul 2>&1');
  lines.push('reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold2" /t REG_SZ /d "0" /f >nul 2>&1');
  lines.push('reg add "HKCU\\Control Panel\\Keyboard" /v "KeyboardDelay" /t REG_SZ /d "0" /f >nul 2>&1');
  lines.push('reg add "HKCU\\Control Panel\\Keyboard" /v "KeyboardSpeed" /t REG_SZ /d "31" /f >nul 2>&1');

  lines.push('');
  lines.push('echo [4/6] Optimizando red, ping bajo y limpiando DNS...');
  lines.push('ipconfig /flushdns >nul 2>&1');
  lines.push('netsh int tcp set global autotuninglevel=normal >nul 2>&1');
  lines.push('netsh int tcp set global ecncapability=disabled >nul 2>&1');
  lines.push(
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem \'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters\\Interfaces\' | ForEach-Object { New-ItemProperty -Path $_.PSPath -Name \'TcpAckFrequency\' -Value 1 -PropertyType DWord -Force -ErrorAction SilentlyContinue; New-ItemProperty -Path $_.PSPath -Name \'TCPNoDelay\' -Value 1 -PropertyType DWord -Force -ErrorAction SilentlyContinue }" >nul 2>&1',
  );

  lines.push('');
  lines.push('echo [5/6] Borrando archivos basura, temporales y caches pesadas del sistema...');
  lines.push('del /q /f /s "%TEMP%\\*" >nul 2>&1');
  lines.push('for /d %%x in ("%TEMP%\\*") do rd /s /q "%%x" >nul 2>&1');
  lines.push('del /q /f /s "C:\\Windows\\Temp\\*" >nul 2>&1');
  lines.push('for /d %%x in ("C:\\Windows\\Temp\\*") do rd /s /q "%%x" >nul 2>&1');
  lines.push('del /q /f /s "C:\\Windows\\Prefetch\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\D3DSCache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\NVIDIA\\DXCache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\AMD\\DxCache\\*" >nul 2>&1');
  lines.push('del /q /f /s "C:\\Windows\\Logs\\CBS\\*.log" >nul 2>&1');
  lines.push('del /q /f /s "C:\\Windows\\Minidump\\*" >nul 2>&1');
  lines.push('del /q /f /s "C:\\ProgramData\\Microsoft\\Windows\\WER\\ReportQueue\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\Google\\Chrome\\User Data\\Default\\Cache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\Microsoft\\Edge\\User Data\\Default\\Cache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%LOCALAPPDATA%\\BraveSoftware\\Brave-Browser\\User Data\\Default\\Cache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%APPDATA%\\discord\\Cache\\*" >nul 2>&1');
  lines.push('del /q /f /s "%APPDATA%\\discord\\Code Cache\\*" >nul 2>&1');
  lines.push('net stop wuauserv >nul 2>&1');
  lines.push('del /q /f /s "C:\\Windows\\SoftwareDistribution\\Download\\*" >nul 2>&1');
  lines.push('net start wuauserv >nul 2>&1');
  lines.push('powershell -NoProfile -ExecutionPolicy Bypass -Command "Delete-DeliveryOptimizationCache -Force -ErrorAction SilentlyContinue; Clear-RecycleBin -Force -ErrorAction SilentlyContinue" >nul 2>&1');

  lines.push('');
  lines.push('echo [6/6] Purga extrema de memoria RAM real (EmptyWorkingSet Win32)...');
  lines.push(
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$code=\'using System; using System.Diagnostics; using System.Runtime.InteropServices; public class RamPurge { [DllImport(\\\"psapi.dll\\\")] public static extern bool EmptyWorkingSet(IntPtr hProcess); [DllImport(\\\"kernel32.dll\\\")] public static extern bool SetProcessWorkingSetSize(IntPtr proc, int min, int max); public static void Clean() { foreach (Process p in Process.GetProcesses()) { try { string n = p.ProcessName.ToLowerInvariant(); if (n == \\\"dwm\\\" || n == \\\"csrss\\\" || n == \\\"system\\\" || n == \\\"idle\\\") continue; EmptyWorkingSet(p.Handle); SetProcessWorkingSetSize(p.Handle, -1, -1); } catch {} } GC.Collect(); GC.WaitForPendingFinalizers(); } }\'; Add-Type -TypeDefinition $code; [RamPurge]::Clean()" >nul 2>&1',
  );

  lines.push('');
  lines.push('echo ====================================================================');
  lines.push('echo   LISTO: MODO EXTREMO 100%% APLICADO (GRAFICA DE WINDOWS INTACTA)');
  lines.push('echo   RAM purgada, procesos cerrados, CPU/GPU/Red al maximo.');
  lines.push('echo ====================================================================');
  lines.push('pause');
  lines.push('exit /b 0');

  return lines.join('\r\n');
}
