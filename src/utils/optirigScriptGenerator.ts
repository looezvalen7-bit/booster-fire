import {OPTIRIG_OPTIONS} from '../data/optirigData';
import {OptiRigState} from '../types/optimizer';

const BLOCKED_DELETE_PATHS = [
  /^[a-z]:\\?$/i,
  /^[a-z]:\\windows(\\(system32|syswow64|boot|winsxs))?\\?$/i,
  /^[a-z]:\\program files( \(x86\))?\\?$/i,
  /^[a-z]:\\programdata\\?$/i,
  /^[a-z]:\\users\\?$/i,
  /^%windir%\\?$/i,
  /^%systemroot%\\?$/i,
  /^%userprofile%\\?$/i,
];

export function isProtectedSystemPath(rawPath: string): boolean {
  const cleaned = rawPath.trim().replace(/\//g, '\\').replace(/\\+$/, '');
  if (!cleaned || cleaned.length < 4) return true;
  if (cleaned === '*' || cleaned === '*.*') return true;
  return BLOCKED_DELETE_PATHS.some((rx) => rx.test(cleaned));
}

function sanitizeCmdArg(val: string): string {
  return val.replace(/["&|<>^;`]/g, '').trim();
}

// Single source of truth for all OptiRig option commands (shared by web .cmd, Electron .exe, and native C# .exe)
export const OPTIRIG_COMMANDS_BY_ID: Record<string, string[]> = {
  // ===================== PÁGINA 1: AJUSTES DE WINDOWS (RAM) =====================
  p1_search_indexer: [
    'sc stop WSearch >nul 2>&1',
    'sc config WSearch start= disabled >nul 2>&1',
  ],
  p1_bing_search: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Search" /v "BingSearchEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Policies\\Microsoft\\Windows\\Explorer" /v "DisableSearchBoxSuggestions" /t REG_DWORD /d 1 /f >nul 2>&1',
  ],
  p1_defender_exclusions: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'C:\\Games\',\'C:\\Juegos\',\'C:\\Program Files (x86)\\Steam\\steamapps\',\'C:\\Program Files\\Epic Games\')){ if(Test-Path $p){ Add-MpPreference -ExclusionPath $p -ErrorAction SilentlyContinue } }" >nul 2>&1',
  ],
  p1_defender_realtime: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-MpPreference -DisableRealtimeMonitoring $true -ErrorAction SilentlyContinue" >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows Defender\\Real-Time Protection" /v "DisableRealtimeMonitoring" /t REG_DWORD /d 1 /f >nul 2>&1',
  ],
  p1_sysmain: [
    'sc stop SysMain >nul 2>&1',
    'sc config SysMain start= disabled >nul 2>&1',
  ],
  p1_diagtrack: [
    'sc stop DiagTrack >nul 2>&1',
    'sc config DiagTrack start= disabled >nul 2>&1',
    'sc stop dmwappushservice >nul 2>&1',
    'sc config dmwappushservice start= disabled >nul 2>&1',
  ],
  p1_widgets: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced" /v "TaskbarDa" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Dsh" /v "AllowNewsAndInterests" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p1_bg_apps: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications" /v "GlobalUserDisabled" /t REG_DWORD /d 1 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Search" /v "BackgroundAppGlobalToggle" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p1_xbox_services: [
    'reg add "HKCU\\System\\GameConfigStore" /v "GameDVR_Enabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR" /v "AppCaptureEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'sc config XblAuthManager start= demand >nul 2>&1',
    'sc config XblGameSave start= demand >nul 2>&1',
    'sc config XboxNetApiSvc start= demand >nul 2>&1',
  ],
  p1_spooler_fax: [
    'sc stop Spooler >nul 2>&1',
    'sc config Spooler start= demand >nul 2>&1',
    'sc config Fax start= disabled >nul 2>&1',
  ],

  // ===================== PÁGINA 2: ARCHIVOS INNECESARIOS =====================
  p2_user_temp: [
    'del /q /f /s "%TEMP%\\*" >nul 2>&1',
    'for /d %%x in ("%TEMP%\\*") do rd /s /q "%%x" >nul 2>&1',
  ],
  p2_win_temp: [
    'del /q /f /s "C:\\Windows\\Temp\\*" >nul 2>&1',
    'for /d %%x in ("C:\\Windows\\Temp\\*") do rd /s /q "%%x" >nul 2>&1',
  ],
  p2_prefetch: ['del /q /f /s "C:\\Windows\\Prefetch\\*" >nul 2>&1'],
  p2_winupdate_cache: [
    'net stop wuauserv >nul 2>&1',
    'net stop bits >nul 2>&1',
    'del /q /f /s "C:\\Windows\\SoftwareDistribution\\Download\\*" >nul 2>&1',
    'for /d %%x in ("C:\\Windows\\SoftwareDistribution\\Download\\*") do rd /s /q "%%x" >nul 2>&1',
    'net start bits >nul 2>&1',
    'net start wuauserv >nul 2>&1',
  ],
  p2_dx_shadercache: [
    'del /q /f /s "%LOCALAPPDATA%\\D3DSCache\\*" >nul 2>&1',
    'del /q /f /s "%LOCALAPPDATA%\\NVIDIA\\DXCache\\*" >nul 2>&1',
    'del /q /f /s "%LOCALAPPDATA%\\AMD\\DxCache\\*" >nul 2>&1',
  ],
  p2_logs_dumps: [
    'del /q /f /s "C:\\Windows\\Logs\\CBS\\*.log" >nul 2>&1',
    'del /q /f /s "C:\\Windows\\Minidump\\*" >nul 2>&1',
    'del /q /f /s "C:\\ProgramData\\Microsoft\\Windows\\WER\\ReportQueue\\*" >nul 2>&1',
  ],
  p2_thumbcache: [
    'del /q /f "%LOCALAPPDATA%\\Microsoft\\Windows\\Explorer\\thumbcache_*.db" >nul 2>&1',
  ],
  p2_delivery_opt: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Delete-DeliveryOptimizationCache -Force -ErrorAction SilentlyContinue" >nul 2>&1',
  ],

  // ===================== PÁGINA 3: BORRAR APPS SECUNDARIAS =====================
  p3_edge_debloat: [
    'taskkill /IM msedge.exe /F >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge" /v "StartupBoostEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge" /v "BackgroundModeEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Microsoft\\EdgeUpdate" /v "DoNotUpdateToEdgeWithChromium" /t REG_DWORD /d 1 /f >nul 2>&1',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-AppxPackage -AllUsers *MicrosoftEdge* -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue" >nul 2>&1',
  ],
  p3_calculator: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-AppxPackage -AllUsers *WindowsCalculator* -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue" >nul 2>&1',
  ],
  p3_cortana: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-AppxPackage -AllUsers *Microsoft.549981C3F5F10* -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue" >nul 2>&1',
  ],
  p3_bing_news_weather: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*BingNews*\',\'*BingWeather*\',\'*BingFinance*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p3_maps_tips: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*WindowsMaps*\',\'*Getstarted*\',\'*GetHelp*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p3_mail_people: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*windowscommunicationsapps*\',\'*People*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p3_solitaire_clipchamp: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*MicrosoftSolitaireCollection*\',\'*Clipchamp*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p3_media_apps: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*ZuneVideo*\',\'*ZuneMusic*\',\'*WindowsSoundRecorder*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p3_onedrive: [
    'taskkill /f /im OneDrive.exe >nul 2>&1',
    'if exist "%SystemRoot%\\SysWOW64\\OneDriveSetup.exe" "%SystemRoot%\\SysWOW64\\OneDriveSetup.exe" /uninstall >nul 2>&1',
    'if exist "%SystemRoot%\\System32\\OneDriveSetup.exe" "%SystemRoot%\\System32\\OneDriveSetup.exe" /uninstall >nul 2>&1',
  ],
  p3_xbox_apps: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in @(\'*XboxGamingOverlay*\',\'*GamingApp*\',\'*XboxApp*\')){ Get-AppxPackage -AllUsers $p -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],

  // ===================== PÁGINA 4: DISCO DURO =====================
  p4_recycle_bin: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue" >nul 2>&1',
  ],
  p4_dism_cleanup: [
    'echo Limpiando componentes viejos de Windows (DISM, puede tardar unos segundos)...',
    'DISM /Online /Cleanup-Image /StartComponentCleanup >nul 2>&1',
  ],
  p4_hibernation_off: ['powercfg -h off >nul 2>&1'],
  p4_compact_os: ['compact.exe /CompactOS:always >nul 2>&1'],
  p4_browser_caches: [
    'del /q /f /s "%LOCALAPPDATA%\\Google\\Chrome\\User Data\\Default\\Cache\\*" >nul 2>&1',
    'del /q /f /s "%LOCALAPPDATA%\\Microsoft\\Edge\\User Data\\Default\\Cache\\*" >nul 2>&1',
    'del /q /f /s "%LOCALAPPDATA%\\BraveSoftware\\Brave-Browser\\User Data\\Default\\Cache\\*" >nul 2>&1',
    'del /q /f /s "%APPDATA%\\discord\\Cache\\*" >nul 2>&1',
    'del /q /f /s "%APPDATA%\\discord\\Code Cache\\*" >nul 2>&1',
  ],
  p4_cleanmgr_auto: ['start "" /wait cleanmgr /verylowdisk >nul 2>&1'],

  // ===================== PÁGINA 5: INICIO RÁPIDO =====================
  p5_disable_edge_boot: [
    'powershell -NoProfile -Command "Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run -ErrorAction SilentlyContinue | ForEach-Object { $_.PSObject.Properties | Where-Object { $_.Name -like \'*Edge*\' } | ForEach-Object { Remove-ItemProperty -Path HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run -Name $_.Name -ErrorAction SilentlyContinue } }" >nul 2>&1',
  ],
  p5_disable_onedrive_boot: [
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "OneDrive" /f >nul 2>&1',
  ],
  p5_disable_discord_spotify: [
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Discord" /f >nul 2>&1',
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Spotify" /f >nul 2>&1',
  ],
  p5_disable_launchers_boot: [
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Steam" /f >nul 2>&1',
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "EpicGamesLauncher" /f >nul 2>&1',
  ],
  p5_disable_teams_skype: [
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "com.squirrel.Teams.Teams" /f >nul 2>&1',
    'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Skype" /f >nul 2>&1',
  ],
  p5_fast_startup_delay: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Serialize" /v "StartupDelayInMSec" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],

  // ===================== PÁGINA 6: RED Y PING =====================
  p6_flush_dns: ['ipconfig /flushdns >nul 2>&1'],
  p6_network_throttling: [
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" /v "NetworkThrottlingIndex" /t REG_DWORD /d 4294967295 /f >nul 2>&1',
  ],
  p6_disable_nagle: [
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem \'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters\\Interfaces\' | ForEach-Object { New-ItemProperty -Path $_.PSPath -Name \'TcpAckFrequency\' -Value 1 -PropertyType DWord -Force -ErrorAction SilentlyContinue; New-ItemProperty -Path $_.PSPath -Name \'TCPNoDelay\' -Value 1 -PropertyType DWord -Force -ErrorAction SilentlyContinue }" >nul 2>&1',
  ],
  p6_tcp_autotuning: [
    'netsh int tcp set global autotuninglevel=normal >nul 2>&1',
    'netsh int tcp set global ecncapability=disabled >nul 2>&1',
  ],

  // ===================== PÁGINA 7: CPU Y ENERGÍA =====================
  p7_ultimate_power: [
    'powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 >nul 2>&1',
    'powercfg /setactive e9a42b02-d5df-448d-aa00-03f14749eb61 >nul 2>&1 || powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c >nul 2>&1',
  ],
  p7_cpu_100: [
    'powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN 100 >nul 2>&1',
    'powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMAX 100 >nul 2>&1',
    'powercfg /setactive SCHEME_CURRENT >nul 2>&1',
  ],
  p7_unpark_cores: [
    'powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR CPMINCORES 100 >nul 2>&1',
    'powercfg /setactive SCHEME_CURRENT >nul 2>&1',
  ],
  p7_power_throttling_off: [
    'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\PowerThrottling" /v "PowerThrottlingOff" /t REG_DWORD /d 1 /f >nul 2>&1',
  ],
  p7_priority_separation: [
    'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\PriorityControl" /v "Win32PrioritySeparation" /t REG_DWORD /d 38 /f >nul 2>&1',
  ],

  // ===================== PÁGINA 8: GPU Y LATENCIA =====================
  p8_hags: [
    'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers" /v "HwSchMode" /t REG_DWORD /d 2 /f >nul 2>&1',
  ],
  p8_mmcss_gpu: [
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile" /v "SystemResponsiveness" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "GPU Priority" /t REG_DWORD /d 8 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Priority" /t REG_DWORD /d 6 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games" /v "Scheduling Category" /t REG_SZ /d "High" /f >nul 2>&1',
  ],
  p8_mouse_raw: [
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseSpeed" /t REG_SZ /d "0" /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold1" /t REG_SZ /d "0" /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold2" /t REG_SZ /d "0" /f >nul 2>&1',
  ],
  p8_keyboard_fast: [
    'reg add "HKCU\\Control Panel\\Keyboard" /v "KeyboardDelay" /t REG_SZ /d "0" /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Keyboard" /v "KeyboardSpeed" /t REG_SZ /d "31" /f >nul 2>&1',
  ],
  p8_visual_effects: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize" /v "EnableTransparency" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VisualEffects" /v "VisualFXSetting" /t REG_DWORD /d 2 /f >nul 2>&1',
  ],

  // ===================== PÁGINA 9: PRIVACIDAD Y TELEMETRÍA =====================
  p9_ad_id: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo" /v "Enabled" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p9_activity_history: [
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\System" /v "EnableActivityFeed" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\System" /v "PublishUserActivities" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p9_telemetry_zero: [
    'reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection" /v "AllowTelemetry" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p9_start_suggestions: [
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager" /v "SilentInstalledAppsEnabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager" /v "SubscribedContent-338388Enabled" /t REG_DWORD /d 0 /f >nul 2>&1',
  ],
  p9_error_reporting: [
    'reg add "HKLM\\SOFTWARE\\Microsoft\\Windows\\Windows Error Reporting" /v "Disabled" /t REG_DWORD /d 1 /f >nul 2>&1',
  ],
};

export function generateOptiRigApplyCmd(
  state: OptiRigState,
  onlyPage?: number,
): string {
  const selected = new Set(state.selectedIds);
  const includePage = (page: number) => !onlyPage || onlyPage === page;

  const lines: string[] = [
    '@echo off',
    'setlocal EnableExtensions',
    `title OptiRig by BoosterFire - ${onlyPage ? `Aplicando Pagina ${onlyPage}` : 'Optimizador Completo PC (10 Paginas)'}`,
    'color 0B',
    '',
    ':: Solicitar permisos de Administrador automaticamente',
    'net session >nul 2>&1',
    'if %errorlevel% neq 0 (',
    '  echo Solicitando permisos de Administrador para aplicar OptiRig...',
    '  powershell -NoProfile -Command "Start-Process -FilePath \'%~f0\' -Verb RunAs"',
    '  exit /b 0',
    ')',
    '',
    'echo ==============================================================',
    `echo   OPTIRIG PC - ${onlyPage ? `Aplicando ajustes de la Pagina ${onlyPage}` : 'Aplicando optimizacion completa (10 Paginas)'}`,
    'echo ==============================================================',
    'echo.',
    '',
  ];

  if (state.createRestorePoint && (!onlyPage || onlyPage === 10)) {
    lines.push('echo [Seguridad] Creando punto de restauracion de Windows...');
    lines.push(
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "Enable-ComputerRestore -Drive $env:SystemDrive -ErrorAction SilentlyContinue; Checkpoint-Computer -Description \'OptiRig BoosterFire Backup\' -RestorePointType MODIFY_SETTINGS -ErrorAction SilentlyContinue" >nul 2>&1',
    );
    lines.push('');
  }

  for (let page = 1; page <= 9; page++) {
    if (!includePage(page)) continue;
    const pageOpts = OPTIRIG_OPTIONS.filter(
      (opt) => opt.page === page && selected.has(opt.id),
    );
    const hasExtras =
      (page === 3 && state.customAppsToRemove.some((a) => a.selected)) ||
      (page === 4 &&
        state.customDeleteItems.some(
          (item) => item.selected && !isProtectedSystemPath(item.path),
        )) ||
      (page === 5 && state.customStartupDisable.length > 0) ||
      (page === 6 && state.dnsProvider !== 'keep');

    if (pageOpts.length === 0 && !hasExtras) continue;

    lines.push(`echo [Pagina ${page}/10] Aplicando ajustes seleccionados...`);
    for (const opt of pageOpts) {
      const cmds = OPTIRIG_COMMANDS_BY_ID[opt.id] || [];
      for (const cmd of cmds) {
        lines.push(cmd);
      }
    }

    // Page 3 custom secondary apps
    if (page === 3) {
      const customPatterns = state.customAppsToRemove
        .filter((a) => a.selected)
        .map((a) => sanitizeCmdArg(a.packagePattern))
        .filter(Boolean)
        .map((pat) => (pat.includes('*') ? pat : `*${pat}*`));
      if (customPatterns.length > 0) {
        const psList = customPatterns.map((p) => `'${p.replace(/'/g, '')}'`).join(',');
        lines.push(
          `powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($pat in @(${psList})){ Get-AppxPackage -AllUsers $pat -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue; Get-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like $pat } | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue }" >nul 2>&1`,
        );
      }
    }

    // Page 4 custom disk deletion list
    if (page === 4) {
      const customDeletes = state.customDeleteItems.filter(
        (item) => item.selected && !isProtectedSystemPath(item.path),
      );
      if (customDeletes.length > 0) {
        lines.push('echo Borrando elementos de tu lista personalizada del disco...');
        for (const item of customDeletes) {
          const cleanPath = sanitizeCmdArg(item.path).replace(/\//g, '\\');
          if (!cleanPath || isProtectedSystemPath(cleanPath)) continue;
          lines.push(`echo   - Eliminando: ${cleanPath}`);
          if (item.kind === 'carpeta') {
            lines.push(`if exist "${cleanPath}" rd /s /q "${cleanPath}" >nul 2>&1`);
          } else {
            lines.push(`if exist "${cleanPath}" del /q /f "${cleanPath}" >nul 2>&1`);
          }
        }
      }
    }

    // Page 5 custom startup entries
    if (page === 5) {
      for (const entry of state.customStartupDisable) {
        const cleanName = sanitizeCmdArg(entry);
        if (cleanName) {
          lines.push(
            `reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "${cleanName}" /f >nul 2>&1`,
          );
        }
      }
    }

    // Page 6 DNS provider
    if (page === 6) {
      if (state.dnsProvider === 'cloudflare') {
        lines.push(
          'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetAdapter | Where-Object {$_.Status -eq \'Up\'} | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ServerAddresses (\'1.1.1.1\',\'1.0.0.1\') -ErrorAction SilentlyContinue }" >nul 2>&1',
        );
      } else if (state.dnsProvider === 'google') {
        lines.push(
          'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetAdapter | Where-Object {$_.Status -eq \'Up\'} | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ServerAddresses (\'8.8.8.8\',\'8.8.4.4\') -ErrorAction SilentlyContinue }" >nul 2>&1',
        );
      }
    }

    lines.push('');
  }

  if (!onlyPage || onlyPage === 1 || onlyPage === 10) {
    lines.push('echo [RAM] Ejecutando purga real de memoria RAM (EmptyWorkingSet, grafica intacta)...');
    lines.push(
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "$code=\'using System; using System.Diagnostics; using System.Runtime.InteropServices; public class RamPurge { [DllImport(\\\"psapi.dll\\\")] public static extern bool EmptyWorkingSet(IntPtr hProcess); [DllImport(\\\"kernel32.dll\\\")] public static extern bool SetProcessWorkingSetSize(IntPtr proc, int min, int max); public static void Clean() { foreach (Process p in Process.GetProcesses()) { try { string n = p.ProcessName.ToLowerInvariant(); if (n == \\\"dwm\\\" || n == \\\"csrss\\\" || n == \\\"system\\\" || n == \\\"idle\\\") continue; EmptyWorkingSet(p.Handle); SetProcessWorkingSetSize(p.Handle, -1, -1); } catch {} } GC.Collect(); GC.WaitForPendingFinalizers(); } }\'; Add-Type -TypeDefinition $code; [RamPurge]::Clean()" >nul 2>&1',
    );
    lines.push('');
  }

  lines.push('echo ==============================================================');
  lines.push('echo   LISTO: OptiRig aplico todos los ajustes elegidos.');
  lines.push('echo   Consejo: reinicia la PC para notar todos los cambios.');
  lines.push('echo ==============================================================');
  lines.push('pause');
  lines.push('exit /b 0');

  return lines.join('\r\n');
}

export function generateOptiRigRestoreCmd(): string {
  return [
    '@echo off',
    'title OptiRig - Restaurar configuracion original de Windows',
    'net session >nul 2>&1',
    'if %errorlevel% neq 0 (',
    '  powershell -NoProfile -Command "Start-Process -FilePath \'%~f0\' -Verb RunAs"',
    '  exit /b 0',
    ')',
    'echo Restaurando servicios, antivirus, energia, efectos y red de Windows...',
    'sc config WSearch start= delayed-auto >nul 2>&1',
    'sc start WSearch >nul 2>&1',
    'sc config SysMain start= auto >nul 2>&1',
    'sc start SysMain >nul 2>&1',
    'sc config Spooler start= auto >nul 2>&1',
    'sc start Spooler >nul 2>&1',
    'reg delete "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows Defender\\Real-Time Protection" /v "DisableRealtimeMonitoring" /f >nul 2>&1',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-MpPreference -DisableRealtimeMonitoring $false -ErrorAction SilentlyContinue" >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications" /v "GlobalUserDisabled" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize" /v "EnableTransparency" /t REG_DWORD /d 1 /f >nul 2>&1',
    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VisualEffects" /v "VisualFXSetting" /t REG_DWORD /d 0 /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseSpeed" /t REG_SZ /d "1" /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold1" /t REG_SZ /d "6" /f >nul 2>&1',
    'reg add "HKCU\\Control Panel\\Mouse" /v "MouseThreshold2" /t REG_SZ /d "10" /f >nul 2>&1',
    'powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e >nul 2>&1',
    'powercfg -h on >nul 2>&1',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetAdapter | Where-Object {$_.Status -eq \'Up\'} | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ResetServerAddresses -ErrorAction SilentlyContinue }" >nul 2>&1',
    'echo Listo: ajustes restaurados. Reinicia Windows para completar.',
    'pause',
    'exit /b 0',
  ].join('\r\n');
}
