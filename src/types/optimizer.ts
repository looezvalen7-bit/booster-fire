export type Platform = 'pc' | 'mobile';

export type NavSection = 'pc' | 'optirig' | 'mobile' | 'games' | 'diagnostics';

export type OptiRigRisk = 'seguro' | 'moderado' | 'avanzado';

export interface OptiRigOption {
  id: string;
  page: number; // 1..9
  title: string;
  detail: string;
  commandPreview: string;
  ramMb?: number;
  diskMb?: number;
  risk: OptiRigRisk;
  recommended: boolean;
}

export interface OptiRigCustomDeleteItem {
  id: string;
  label: string;
  path: string;
  kind: 'carpeta' | 'archivo';
  selected: boolean;
}

export interface OptiRigCustomAppItem {
  id: string;
  name: string;
  packagePattern: string;
  selected: boolean;
}

export interface OptiRigState {
  selectedIds: string[];
  customDeleteItems: OptiRigCustomDeleteItem[];
  customAppsToRemove: OptiRigCustomAppItem[];
  customStartupDisable: string[];
  dnsProvider: 'keep' | 'cloudflare' | 'google';
  createRestorePoint: boolean;
}

export type MobileTabSection = 'ultra' | 'optirig_mobile' | 'boosterfire';

export interface MobileOptiRigOption {
  id: string;
  page: number; // 1..9
  title: string;
  detail: string;
  ramMb?: number;
  diskMb?: number;
  risk: OptiRigRisk;
  recommended: boolean;
}

export interface MobileCustomDeleteItem {
  id: string;
  label: string;
  path: string;
  selected: boolean;
}

export interface MobileCustomPackageItem {
  id: string;
  name: string;
  packageName: string;
  selected: boolean;
}

export interface MobileOptiRigState {
  selectedIds: string[];
  customPackagesToRemove: MobileCustomPackageItem[];
  customDeletePaths: MobileCustomDeleteItem[];
  dnsMode: 'keep' | 'cloudflare' | 'google';
  targetFps: 90 | 120 | 144 | 200;
  gameQualityScale: '65' | '75' | '85';
}

export interface MobileLiveStats {
  ramTotalMb: number;
  ramFreeMb: number;
  ramUsedMb: number;
  storageTotalGb: number;
  storageFreeGb: number;
  batteryPct: number | null;
  temperatureC: number | null;
  userAppsCount: number | null;
  measuredAt: string;
}

export type OptimizationPreset = 'competitive' | 'balanced' | 'battery' | 'custom';

export type GraphicQuality = 'baja' | 'media' | 'alta';

export interface GameSettings {
  preset: OptimizationPreset;
  resolutionWidth: number;
  resolutionHeight: number;
  renderScale: number; // 25 - 100 (%)
  fpsLimit: number; // 30, 60, 90, 120, 144, 240, 0 (ilimitado)
  textures: GraphicQuality;
  shadows: 'desactivadas' | GraphicQuality;
  antialiasing: 'desactivado' | 'fxaa' | 'taa' | 'msaa2x';
  viewDistance: GraphicQuality;
  effects: GraphicQuality;
  lowLatencyMode: boolean;
  vsync: boolean;
  processPriority: 'normal' | 'alta';
  freeRamOnLaunch: boolean;
  cleanTempOnLaunch: boolean;
  graphicsApi: 'auto' | 'dx11' | 'dx12' | 'vulkan' | 'opengl';
  dpiOverride?: number; // Mobile only
}

export interface GameProfile {
  id: string;
  name: string;
  platform: Platform;
  genre: string;
  identifier: string; // e.g. VALORANT-Win64-Shipping.exe or com.dts.freefireth
  folderName?: string; // Selected game folder name
  relativeExePath?: string; // Path inside the selected folder
  executablePath?: string; // Optional full path e.g. C:\Games\game.exe
  launchArgs?: string;
  engine: string;
  isCustom?: boolean;
  settings: GameSettings;
  updatedAt: string;
}

export interface BackgroundProcessItem {
  id: string;
  name: string;
  processName: string;
  platform: Platform;
  category: string;
  estimatedRamMb: number;
  safeToSuspend: boolean;
  selected: boolean;
  note: string;
}

export interface CleanupTarget {
  id: string;
  title: string;
  platform: Platform;
  targetPath: string;
  estimatedSizeMb: number;
  riskLevel: 'seguro' | 'moderado';
  description: string;
  selected: boolean;
}

export interface SystemTweaks {
  pc: {
    targetResolutionWidth: number;
    targetResolutionHeight: number;
    applyResolutionChange: boolean;
    forceMaxRefreshRate: boolean;
    unlockFpsDisableVsync: boolean;
    refreshRate: number;
    renderScale: number;
    fpsLimit: number;
    graphicsApi: 'auto' | 'dx11' | 'dx12' | 'vulkan' | 'opengl';
    textures: GraphicQuality;
    shadows: 'desactivadas' | GraphicQuality;
    lowLatencyMode: boolean;
    powerPlan: 'alto_rendimiento' | 'equilibrado' | 'ahorro';
    gameModeEnabled: boolean;
    hardwareAcceleratedGpu: boolean;
    disableGameBar: boolean;
    standbyRamTrim: boolean;
  };
  mobile: {
    targetWidth: number;
    targetHeight: number;
    targetDpi: number;
    applyResolutionChange: boolean;
    forceMaxRefreshRate: boolean;
    refreshRate: number;
    renderScale: number;
    fpsLimit: number;
    graphicsApi: 'vulkan' | 'opengl' | 'auto';
    gameDriverMode: 'performance' | 'standard' | 'battery';
    limitBackgroundProcesses: number; // -1 default, 1..4 max
    disableAnimations: boolean;
    force4xMsaaOff: boolean;
    thermalThrottlingGuard: boolean;
    useShizuku: boolean;
  };
}

export interface DeviceDiagnostics {
  detectedOs: string;
  isMobileBrowser: boolean;
  cpuCores: number | null;
  deviceMemoryGb: number | null;
  gpuVendor: string;
  gpuRenderer: string;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
  estimatedRefreshHz: number | null;
  batteryLevelPct: number | null;
  batteryCharging: boolean | null;
  networkType: string | null;
  networkRttMs: number | null;
  storageUsedMb: number | null;
  storageQuotaMb: number | null;
}

export interface BenchmarkResult {
  timestamp: string;
  renderScale: number;
  particleLoad: 'baja' | 'media' | 'alta';
  avgFps: number;
  minFps: number;
  onePercentLowFps: number;
  avgFrameTimeMs: number;
  framesRendered: number;
}
