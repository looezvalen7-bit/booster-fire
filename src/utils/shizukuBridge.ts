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
