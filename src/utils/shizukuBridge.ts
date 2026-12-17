import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  SystemTweaks,
} from '../types/optimizer';

export interface ShizukuStatus {
  nativeAvailable: boolean;
  installed: boolean;
  running: boolean;
  authorized: boolean;
  shouldShowRationale: boolean;
  version: number;
}

export interface ShizukuCommandResult {
  success: boolean;
  exitCode: number;
  output: string;
  error: string;
}

interface ShizukuBridgeNative {
  getStatus: () => Promise<Omit<ShizukuStatus, 'nativeAvailable'>>;
  requestPermission: () => Promise<
    Omit<ShizukuStatus, 'nativeAvailable'> & {granted: boolean; message?: string}
  >;
  openShizukuApp: () => Promise<{opened: boolean}>;
  runCommands: (options: {script: string}) => Promise<ShizukuCommandResult>;
  launchPackage: (options: {packageName: string}) => Promise<{launched: boolean}>;
  addListener?: (
    eventName: string,
    listenerFunc: (data: Omit<ShizukuStatus, 'nativeAvailable'>) => void,
  ) =>
    | {remove?: () => Promise<void> | void}
    | Promise<{remove?: () => Promise<void> | void}>;
}

interface CapacitorLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    ShizukuBridge?: ShizukuBridgeNative;
  };
}

function getCapacitor(): CapacitorLike | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as {Capacitor?: CapacitorLike}).Capacitor;
}

function getNativeBridge(): ShizukuBridgeNative | undefined {
  return getCapacitor()?.Plugins?.ShizukuBridge;
}

export function isNativeAndroidApk(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = getCapacitor();
  if (cap?.isNativePlatform?.()) return true;
  if (cap?.Plugins?.ShizukuBridge) return true;
  if (window.location.protocol === 'capacitor:') return true;
  return false;
}

export async function getShizukuStatus(): Promise<ShizukuStatus> {
  const bridge = getNativeBridge();
  if (!bridge) {
    return {
      nativeAvailable: false,
      installed: false,
      running: false,
      authorized: false,
      shouldShowRationale: false,
      version: -1,
    };
  }

  try {
    const res = await bridge.getStatus();
    return {
      nativeAvailable: true,
      installed: Boolean(res.installed),
      running: Boolean(res.running),
      authorized: Boolean(res.authorized),
      shouldShowRationale: Boolean(res.shouldShowRationale),
      version: typeof res.version === 'number' ? res.version : -1,
    };
  } catch {
    return {
      nativeAvailable: true,
      installed: false,
      running: false,
      authorized: false,
      shouldShowRationale: false,
      version: -1,
    };
  }
}

export async function requestShizukuAuthorization(): Promise<
  ShizukuStatus & {granted: boolean; message?: string}
> {
  const bridge = getNativeBridge();
  if (!bridge) {
    return {
      nativeAvailable: false,
      installed: false,
      running: false,
      authorized: false,
      shouldShowRationale: false,
      version: -1,
      granted: false,
      message: 'Disponible dentro del APK instalado de BoosterFire en Android.',
    };
  }

  const res = await bridge.requestPermission();
  return {
    nativeAvailable: true,
    installed: Boolean(res.installed),
    running: Boolean(res.running),
    authorized: Boolean(res.authorized || res.granted),
    shouldShowRationale: Boolean(res.shouldShowRationale),
    version: typeof res.version === 'number' ? res.version : -1,
    granted: Boolean(res.granted),
    message: res.message,
  };
}

export async function openShizukuManager(): Promise<boolean> {
  const bridge = getNativeBridge();
  if (!bridge) return false;
  const res = await bridge.openShizukuApp();
  return Boolean(res.opened);
}

export function subscribeShizukuStatus(
  onChange: (status: ShizukuStatus) => void,
): () => void {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.addListener !== 'function') return () => {};

  let active = true;
  let handle: {remove?: () => Promise<void> | void} | null = null;

  try {
    const maybeHandle = bridge.addListener('shizukuStatusChanged', (res) => {
      if (!active || !res) return;
      onChange({
        nativeAvailable: true,
        installed: Boolean(res.installed),
        running: Boolean(res.running),
        authorized: Boolean(res.authorized),
        shouldShowRationale: Boolean(res.shouldShowRationale),
        version: typeof res.version === 'number' ? res.version : -1,
      });
    });

    Promise.resolve(maybeHandle)
      .then((h) => {
        if (h && typeof h === 'object') {
          handle = h;
        }
      })
      .catch(() => {});
  } catch {
    // Ignore listener registration errors
  }

  return () => {
    active = false;
    try {
      if (handle && typeof handle.remove === 'function') {
        Promise.resolve(handle.remove()).catch(() => {});
      }
    } catch {
      // Ignore cleanup errors
    }
  };
}

export function buildMobileShellCommands(options: {
  tweaks: SystemTweaks['mobile'];
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
  linkedGame?: GameProfile;
}): string {
  const {tweaks, processes, cleanups, cleanupAuthorized, linkedGame} = options;
  const cmds: string[] = [];

  const targetW = linkedGame ? linkedGame.settings.resolutionWidth : tweaks.targetWidth;
  const targetH = linkedGame ? linkedGame.settings.resolutionHeight : tweaks.targetHeight;
  const targetDpi = linkedGame?.settings.dpiOverride || tweaks.targetDpi;
  const targetScale = linkedGame ? linkedGame.settings.renderScale : tweaks.renderScale;
  const targetFps = linkedGame ? linkedGame.settings.fpsLimit : tweaks.fpsLimit;
  const downscale = (targetScale / 100).toFixed(2);

  if (tweaks.applyResolutionChange) {
    cmds.push(`wm size ${Math.round(targetW)}x${Math.round(targetH)}`);
    cmds.push(`wm density ${Math.round(targetDpi)}`);
  }

  if (tweaks.forceMaxRefreshRate) {
    const targetHz = Math.max(60, Math.round(tweaks.refreshRate || 120));
    cmds.push(`settings put system peak_refresh_rate ${targetHz}.0 >/dev/null 2>&1 || true`);
    cmds.push(`settings put system min_refresh_rate ${targetHz}.0 >/dev/null 2>&1 || true`);
    cmds.push(`settings put secure user_refresh_rate ${targetHz} >/dev/null 2>&1 || true`);
  }

  if (tweaks.disableAnimations) {
    cmds.push('settings put global window_animation_scale 0.5');
    cmds.push('settings put global transition_animation_scale 0.5');
    cmds.push('settings put global animator_duration_scale 0.5');
  }

  if (tweaks.limitBackgroundProcesses > 0) {
    cmds.push(`settings put global background_process_limit ${tweaks.limitBackgroundProcesses} >/dev/null 2>&1 || true`);
  }

  const activeProcs = processes.filter((p) => p.platform === 'mobile' && p.selected);
  for (const proc of activeProcs) {
    const safePkg = proc.processName.replace(/[^a-zA-Z0-9._]/g, '');
    if (safePkg) {
      cmds.push(`am force-stop ${safePkg} >/dev/null 2>&1 || true`);
    }
  }

  if (cleanupAuthorized) {
    const activeCleanups = cleanups.filter((c) => c.platform === 'mobile' && c.selected);
    for (const item of activeCleanups) {
      if (item.id === 'clean-mob-trim') {
        cmds.push('pm trim-caches 4G >/dev/null 2>&1 || true');
      } else if (item.id === 'clean-mob-logcat') {
        cmds.push('logcat -c >/dev/null 2>&1 || true');
      } else if (item.id === 'clean-mob-thumbs') {
        cmds.push('rm -rf /sdcard/DCIM/.thumbnails/* >/dev/null 2>&1 || true');
      }
    }
  }

  if (linkedGame) {
    const safeGamePkg = linkedGame.identifier.replace(/[^a-zA-Z0-9._]/g, '');
    if (safeGamePkg) {
      cmds.push(`cmd game mode ${tweaks.gameDriverMode} ${safeGamePkg} >/dev/null 2>&1 || true`);
      cmds.push(
        `cmd game set --mode ${tweaks.gameDriverMode} --downscale ${downscale}${targetFps > 0 ? ` --fps ${targetFps}` : ''} ${safeGamePkg} >/dev/null 2>&1 || true`,
      );
    }
  }

  return cmds.join(' ; ');
}

export async function applyMobileTweaksViaShizuku(options: {
  tweaks: SystemTweaks['mobile'];
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
  linkedGame?: GameProfile;
}): Promise<ShizukuCommandResult> {
  const bridge = getNativeBridge();
  if (!bridge) {
    throw new Error('La conexión directa con Shizuku solo funciona dentro de la app APK instalada.');
  }

  const script = buildMobileShellCommands(options);
  if (!script) {
    return {success: true, exitCode: 0, output: 'Sin cambios pendientes.', error: ''};
  }
  const result = await bridge.runCommands({script});

  if (options.linkedGame) {
    const safePkg = options.linkedGame.identifier.replace(/[^a-zA-Z0-9._]/g, '');
    if (safePkg) {
      try {
        await bridge.launchPackage({packageName: safePkg});
      } catch {
        // Ignore launch failure if package is custom/not installed
      }
    }
  }

  return result;
}

export async function restoreMobileDefaultsViaShizuku(): Promise<ShizukuCommandResult> {
  const bridge = getNativeBridge();
  if (!bridge) {
    throw new Error('La conexión directa con Shizuku solo funciona dentro de la app APK instalada.');
  }

  const restoreCmds = [
    'wm size reset',
    'wm density reset',
    'settings delete system min_refresh_rate',
    'settings delete system peak_refresh_rate',
    'settings put global window_animation_scale 1',
    'settings put global transition_animation_scale 1',
    'settings put global animator_duration_scale 1',
    'settings put global background_process_limit -1',
  ].join(' ; ');

  return bridge.runCommands({script: restoreCmds});
}

export async function launchAndroidPackage(packageName: string): Promise<boolean> {
  const bridge = getNativeBridge();
  if (!bridge) return false;
  const res = await bridge.launchPackage({packageName});
  return Boolean(res.launched);
}

export async function runShizukuShellScript(script: string): Promise<ShizukuCommandResult> {
  const bridge = getNativeBridge();
  if (!bridge) {
    throw new Error('La ejecución directa con Shizuku funciona dentro del APK instalado en Android.');
  }
  const trimmed = script.trim();
  if (!trimmed) {
    return {success: true, exitCode: 0, output: 'Sin cambios pendientes.', error: ''};
  }
  return bridge.runCommands({script: trimmed});
}

export async function readAndroidLiveStatsViaShizuku(): Promise<{
  ramTotalMb: number;
  ramFreeMb: number;
  ramUsedMb: number;
  storageTotalGb: number;
  storageFreeGb: number;
  batteryPct: number | null;
  temperatureC: number | null;
  userAppsCount: number | null;
  measuredAt: string;
} | null> {
  const bridge = getNativeBridge();
  if (!bridge) return null;

  try {
    const status = await getShizukuStatus();
    if (!status.running || !status.authorized) return null;

    const probeScript = [
      "MEM_TOTAL=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)",
      "MEM_AVAIL=$(awk '/^MemAvailable:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)",
      "DISK_LINE=$(df -k /data 2>/dev/null | tail -n 1)",
      "DISK_TOT=$(echo \"$DISK_LINE\" | awk '{print $2}')",
      "DISK_FREE=$(echo \"$DISK_LINE\" | awk '{print $4}')",
      "BATT_DUMP=$(dumpsys battery 2>/dev/null)",
      "BATT_LVL=$(echo \"$BATT_DUMP\" | awk '/level:/ {print $2; exit}')",
      "BATT_TEMP=$(echo \"$BATT_DUMP\" | awk '/temperature:/ {print $2; exit}')",
      "USER_APPS=$(pm list packages -3 2>/dev/null | wc -l | tr -d ' ')",
      "echo \"MEM_TOTAL=$MEM_TOTAL\"",
      "echo \"MEM_AVAIL=$MEM_AVAIL\"",
      "echo \"DISK_TOT=$DISK_TOT\"",
      "echo \"DISK_FREE=$DISK_FREE\"",
      "echo \"BATT_LVL=$BATT_LVL\"",
      "echo \"BATT_TEMP=$BATT_TEMP\"",
      "echo \"USER_APPS=$USER_APPS\"",
    ].join('\n');

    const res = await bridge.runCommands({script: probeScript});
    if (!res.output) return null;

    const map: Record<string, string> = {};
    for (const line of res.output.split('\n')) {
      const idx = line.indexOf('=');
      if (idx > 0) {
        map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }

    const totalKb = Number(map.MEM_TOTAL) || 0;
    const availKb = Number(map.MEM_AVAIL) || 0;
    const ramTotalMb = Math.round(totalKb / 1024);
    const ramFreeMb = Math.round(availKb / 1024);
    const ramUsedMb = Math.max(0, ramTotalMb - ramFreeMb);

    const diskTotKb = Number(map.DISK_TOT) || 0;
    const diskFreeKb = Number(map.DISK_FREE) || 0;
    const storageTotalGb = Number((diskTotKb / (1024 * 1024)).toFixed(1));
    const storageFreeGb = Number((diskFreeKb / (1024 * 1024)).toFixed(1));

    const battPctNum = Number(map.BATT_LVL);
    const battTempNum = Number(map.BATT_TEMP);
    const userAppsNum = Number(map.USER_APPS);

    return {
      ramTotalMb,
      ramFreeMb,
      ramUsedMb,
      storageTotalGb,
      storageFreeGb,
      batteryPct: Number.isFinite(battPctNum) && map.BATT_LVL !== '' ? battPctNum : null,
      temperatureC:
        Number.isFinite(battTempNum) && battTempNum > 0
          ? Number((battTempNum / 10).toFixed(1))
          : null,
      userAppsCount: Number.isFinite(userAppsNum) && userAppsNum > 0 ? userAppsNum : null,
      measuredAt: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
    };
  } catch {
    return null;
  }
}

export async function listInstalledUserPackagesViaShizuku(): Promise<string[]> {
  const bridge = getNativeBridge();
  if (!bridge) return [];
  try {
    const status = await getShizukuStatus();
    if (!status.running || !status.authorized) return [];
    const res = await bridge.runCommands({
      script: "pm list packages -3 2>/dev/null | sed 's/^package://' | sort",
    });
    if (!res.output) return [];
    const protectedPkgs = new Set(['com.boosterfire.app', 'moe.shizuku.privileged.api']);
    return res.output
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !protectedPkgs.has(s));
  } catch {
    return [];
  }
}

