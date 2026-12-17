import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Activity,
  Download,
  Gamepad2,
  Laptop,
  Layers,
  Plus,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import {AddGameModal} from './components/AddGameModal';
import {DiagnosticsView} from './components/DiagnosticsView';
import {GamesView} from './components/GamesView';
import {InstallAppModal} from './components/InstallAppModal';
import {LaunchGameModal} from './components/LaunchGameModal';
import {MobileHubView} from './components/MobileHubView';
import {OptiRigView} from './components/OptiRigView';
import {PcOptimizerView} from './components/PcOptimizerView';
import {PermissionModal} from './components/PermissionModal';
import {Sidebar} from './components/Sidebar';
import {useOnlineStatus, usePWAInstall} from './hooks/usePWAInstall';
import {
  DEFAULT_BACKGROUND_PROCESSES,
  DEFAULT_CLEANUP_TARGETS,
  DEFAULT_GAMES,
  DEFAULT_SYSTEM_TWEAKS,
} from './data/defaultGames';
import {DEFAULT_MOBILE_OPTIRIG_STATE} from './data/mobileOptiRigData';
import {DEFAULT_OPTIRIG_STATE} from './data/optirigData';
import {
  BackgroundProcessItem,
  BenchmarkResult,
  CleanupTarget,
  DeviceDiagnostics,
  GameProfile,
  GameSettings,
  MobileOptiRigState,
  NavSection,
  OptiRigState,
  Platform,
  SystemTweaks,
} from './types/optimizer';
import {collectDeviceDiagnostics} from './utils/deviceDetector';
import {isNativeAndroidApk} from './utils/shizukuBridge';

const STORAGE_KEY = 'boosterfire_state_v2';
const LEGACY_STORAGE_KEY = 'optirig_state_v2';

interface StoredState {
  games?: GameProfile[];
  processes?: BackgroundProcessItem[];
  cleanups?: CleanupTarget[];
  tweaks?: SystemTweaks;
  cleanupAuthorized?: boolean;
  benchmarkHistory?: BenchmarkResult[];
  optirig?: OptiRigState;
  mobileOptirig?: MobileOptiRigState;
}

function loadStoredState(): StoredState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredState;
  } catch {
    return {};
  }
}

const SECTION_META: Record<NavSection, {title: string; subtitle: string}> = {
  pc: {
    title: 'Optimizar PC (Windows)',
    subtitle: 'Elegí resolución, RAM, FPS y gráficos e instalá el archivo .cmd que aplica todo al abrirlo.',
  },
  optirig: {
    title: 'OptiRig — Optimizador PC (10 Páginas)',
    subtitle: 'Ajustes profundos de Windows, limpieza de archivos del sistema, apps secundarias, disco duro con lista libre y 6 páginas extra.',
  },
  mobile: {
    title: 'Android (Ultra 100% · OptiRig 10p · BoosterFire)',
    subtitle: 'Menú simple de 3 opciones para celular: Ultra Optimizador 100%, OptiRig Mobile 10 páginas y BoosterFire.',
  },
  games: {
    title: 'Mis juegos',
    subtitle: 'Agregá solo tus propios juegos (carpeta o ejecutable) si querés lanzarlos con perfil dedicado.',
  },
  diagnostics: {
    title: 'Diagnóstico y FPS',
    subtitle: 'Lectura real del hardware del dispositivo y prueba interactiva de rendimiento.',
  },
};

export default function App() {
  const initial = useMemo(() => loadStoredState(), []);
  const isMobileUa = useMemo(
    () => isNativeAndroidApk() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent),
    [],
  );

  const [activeSection, setActiveSection] = useState<NavSection>(isMobileUa ? 'mobile' : 'pc');

  const [games, setGames] = useState<GameProfile[]>(
    initial.games ? initial.games : DEFAULT_GAMES,
  );
  const [selectedGameId, setSelectedGameId] = useState<string>(
    (initial.games && initial.games[0]?.id) || '',
  );
  const [processes, setProcesses] = useState<BackgroundProcessItem[]>(
    initial.processes && initial.processes.length > 0
      ? initial.processes
      : DEFAULT_BACKGROUND_PROCESSES,
  );
  const [cleanups, setCleanups] = useState<CleanupTarget[]>(
    initial.cleanups && initial.cleanups.length > 0
      ? initial.cleanups
      : DEFAULT_CLEANUP_TARGETS,
  );
  const [tweaks, setTweaks] = useState<SystemTweaks>(() => ({
    pc: {
      ...DEFAULT_SYSTEM_TWEAKS.pc,
      ...(initial.tweaks?.pc || {}),
    },
    mobile: {
      ...DEFAULT_SYSTEM_TWEAKS.mobile,
      ...(initial.tweaks?.mobile || {}),
    },
  }));
  const [cleanupAuthorized, setCleanupAuthorized] = useState<boolean>(
    Boolean(initial.cleanupAuthorized),
  );
  const [benchmarkHistory, setBenchmarkHistory] = useState<BenchmarkResult[]>(
    initial.benchmarkHistory || [],
  );
  const [optirigState, setOptirigState] = useState<OptiRigState>(() => ({
    ...DEFAULT_OPTIRIG_STATE,
    ...(initial.optirig || {}),
    selectedIds: initial.optirig?.selectedIds ?? DEFAULT_OPTIRIG_STATE.selectedIds,
    customDeleteItems:
      initial.optirig?.customDeleteItems ?? DEFAULT_OPTIRIG_STATE.customDeleteItems,
    customAppsToRemove:
      initial.optirig?.customAppsToRemove ?? DEFAULT_OPTIRIG_STATE.customAppsToRemove,
    customStartupDisable:
      initial.optirig?.customStartupDisable ?? DEFAULT_OPTIRIG_STATE.customStartupDisable,
  }));

  const [mobileOptirigState, setMobileOptirigState] = useState<MobileOptiRigState>(() => ({
    ...DEFAULT_MOBILE_OPTIRIG_STATE,
    ...(initial.mobileOptirig || {}),
    selectedIds:
      initial.mobileOptirig?.selectedIds ?? DEFAULT_MOBILE_OPTIRIG_STATE.selectedIds,
    customPackagesToRemove:
      initial.mobileOptirig?.customPackagesToRemove ??
      DEFAULT_MOBILE_OPTIRIG_STATE.customPackagesToRemove,
    customDeletePaths:
      initial.mobileOptirig?.customDeletePaths ??
      DEFAULT_MOBILE_OPTIRIG_STATE.customDeletePaths,
  }));

  const [diagnostics, setDiagnostics] = useState<DeviceDiagnostics | null>(null);
  const [loadingDiagnostics, setLoadingDiagnostics] = useState(true);

  const [isAddGameOpen, setIsAddGameOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [permissionPlatform, setPermissionPlatform] = useState<Platform | null>(null);
  const [launchGameId, setLaunchGameId] = useState<string | null>(null);

  const pwaInstall = usePWAInstall();
  const isOnline = useOnlineStatus();

  const refreshDiagnostics = useCallback(async () => {
    setLoadingDiagnostics(true);
    try {
      const data = await collectDeviceDiagnostics();
      setDiagnostics(data);
    } finally {
      setLoadingDiagnostics(false);
    }
  }, []);

  useEffect(() => {
    refreshDiagnostics();
  }, [refreshDiagnostics]);

  useEffect(() => {
    try {
      const payload: StoredState = {
        games,
        processes,
        cleanups,
        tweaks,
        cleanupAuthorized,
        benchmarkHistory,
        optirig: optirigState,
        mobileOptirig: mobileOptirigState,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    games,
    processes,
    cleanups,
    tweaks,
    cleanupAuthorized,
    benchmarkHistory,
    optirigState,
    mobileOptirigState,
  ]);

  const handleAddGame = (game: GameProfile) => {
    setGames((prev) => [game, ...prev]);
    setSelectedGameId(game.id);
    setActiveSection('games');
  };

  const handleUpdateGameSettings = (gameId: string, settings: GameSettings) => {
    setGames((prev) =>
      prev.map((g) =>
        g.id === gameId
          ? {...g, settings, updatedAt: new Date().toISOString().slice(0, 10)}
          : g,
      ),
    );
  };

  const handleUpdateGameSource = (
    gameId: string,
    patch: {
      identifier?: string;
      folderName?: string;
      relativeExePath?: string;
      executablePath?: string;
    },
  ) => {
    setGames((prev) =>
      prev.map((g) =>
        g.id === gameId
          ? {...g, ...patch, updatedAt: new Date().toISOString().slice(0, 10)}
          : g,
      ),
    );
  };

  const handleDeleteGame = (gameId: string) => {
    setGames((prev) => {
      const next = prev.filter((g) => g.id !== gameId);
      if (selectedGameId === gameId) {
        setSelectedGameId(next[0]?.id || '');
      }
      return next;
    });
  };

  const handleToggleProcess = (id: string) => {
    setProcesses((prev) =>
      prev.map((p) => (p.id === id ? {...p, selected: !p.selected} : p)),
    );
  };

  const handleAddCustomProcess = (
    name: string,
    processName: string,
    platform: Platform,
    estimatedRamMb: number,
  ) => {
    const newItem: BackgroundProcessItem = {
      id: `proc-custom-${Date.now()}`,
      name,
      processName,
      platform,
      category: 'Personalizado',
      estimatedRamMb,
      safeToSuspend: true,
      selected: true,
      note: 'Añadido manualmente por el usuario.',
    };
    setProcesses((prev) => [...prev, newItem]);
  };

  const handleToggleCleanup = (id: string) => {
    setCleanups((prev) =>
      prev.map((c) => (c.id === id ? {...c, selected: !c.selected} : c)),
    );
  };

  const estimatedRamSavedMb = useMemo(() => {
    const filterPlatform =
      activeSection === 'pc' || activeSection === 'optirig'
        ? 'pc'
        : activeSection === 'mobile'
          ? 'mobile'
          : null;
    return processes
      .filter((p) => p.selected && (!filterPlatform || p.platform === filterPlatform))
      .reduce((sum, p) => sum + p.estimatedRamMb, 0);
  }, [processes, activeSection]);

  const selectedCleanupTargets = useMemo(() => {
    return cleanups.filter(
      (c) => c.selected && (!permissionPlatform || c.platform === permissionPlatform),
    );
  }, [cleanups, permissionPlatform]);

  const mobileNavItems: {id: NavSection; label: string; icon: typeof Laptop}[] = [
    {id: 'pc', label: 'PC', icon: Laptop},
    {id: 'optirig', label: 'OptiRig', icon: Layers},
    {id: 'mobile', label: 'Celular', icon: Smartphone},
    {id: 'games', label: 'Juegos', icon: Gamepad2},
    {id: 'diagnostics', label: 'FPS', icon: Activity},
  ];

  // Mobile / Android APK mode: ultra-simple Android-only 3-option menu (no PC, no Games, no Downloads)
  if (isMobileUa) {
    return (
      <>
        <MobileHubView
          standaloneMobileShell
          mobileOptiRigState={mobileOptirigState}
          onUpdateMobileOptiRigState={setMobileOptirigState}
        />
        {!isOnline && (
          <div className="fixed top-14 left-4 right-4 z-50 flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-[#111827] px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
            <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Sin conexión — BoosterFire usando caché local</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#0B0F17] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        gamesCount={games.length}
        estimatedRamSavedMb={estimatedRamSavedMb}
        cleanupAuthorized={cleanupAuthorized}
        isAppInstalled={pwaInstall.isInstalled}
        onOpenInstallApp={() => setIsInstallModalOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 lg:px-8 py-3.5 border-b border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="./icon.svg" alt="" className="lg:hidden w-6 h-6 rounded-md shrink-0" />
            <span className="lg:hidden font-display text-base font-bold text-slate-50 whitespace-nowrap shrink-0">
              BoosterFire
            </span>
            <span className="hidden sm:inline text-sm text-slate-400 truncate">
              BoosterFire / <span className="text-slate-100 font-medium">{SECTION_META[activeSection].title}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!pwaInstall.isInstalled && (
              <button
                type="button"
                onClick={() => setIsInstallModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:border-blue-500 text-xs sm:text-sm font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Instalar App</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddGameOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Agregar juego</span>
            </button>
          </div>
        </header>

        <div className="lg:hidden border-b border-slate-800 bg-[#0D121C] px-3 py-2">
          <div className="grid grid-cols-5 gap-1">
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-blue-600/20 text-blue-300' : 'text-slate-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
                {SECTION_META[activeSection].title}
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                {SECTION_META[activeSection].subtitle}
              </p>
            </div>

            {(activeSection === 'pc' || activeSection === 'optirig') && (
              <div className="inline-flex rounded-lg border border-slate-800 bg-[#0D121C] p-1 gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSection('pc')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    activeSection === 'pc'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5 shrink-0" />
                  <span>BoosterFire PC</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('optirig')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    activeSection === 'optirig'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>OptiRig (10 págs)</span>
                </button>
              </div>
            )}
          </div>

          {activeSection === 'pc' && (
            <PcOptimizerView
              tweaks={tweaks.pc}
              onUpdatePcTweaks={(pc) => setTweaks((prev) => ({...prev, pc}))}
              processes={processes}
              onToggleProcess={handleToggleProcess}
              onAddCustomProcess={(name, exe, ram) =>
                handleAddCustomProcess(name, exe, 'pc', ram)
              }
              cleanups={cleanups}
              onToggleCleanup={handleToggleCleanup}
              cleanupAuthorized={cleanupAuthorized}
              onRequestCleanupPermission={() => setPermissionPlatform('pc')}
              onRevokeCleanupPermission={() => setCleanupAuthorized(false)}
              pcGames={games.filter((g) => g.platform === 'pc')}
              onOpenOptiRig={() => setActiveSection('optirig')}
            />
          )}

          {activeSection === 'optirig' && (
            <OptiRigView
              state={optirigState}
              onUpdateState={setOptirigState}
            />
          )}

          {activeSection === 'mobile' && (
            <MobileHubView
              standaloneMobileShell={false}
              mobileOptiRigState={mobileOptirigState}
              onUpdateMobileOptiRigState={setMobileOptirigState}
            />
          )}

          {activeSection === 'games' && (
            <GamesView
              games={games}
              selectedGameId={selectedGameId}
              onSelectGame={setSelectedGameId}
              onUpdateGameSettings={handleUpdateGameSettings}
              onUpdateGameSource={handleUpdateGameSource}
              onDeleteGame={handleDeleteGame}
              onOpenAddModal={() => setIsAddGameOpen(true)}
              onLaunchGame={(game) => setLaunchGameId(game.id)}
            />
          )}

          {activeSection === 'diagnostics' && (
            <DiagnosticsView
              diagnostics={diagnostics}
              loadingDiagnostics={loadingDiagnostics}
              onRefreshDiagnostics={refreshDiagnostics}
              benchmarkHistory={benchmarkHistory}
              onSaveBenchmark={(res) =>
                setBenchmarkHistory((prev) => [res, ...prev].slice(0, 8))
              }
            />
          )}
        </main>
      </div>

      <AddGameModal
        isOpen={isAddGameOpen}
        defaultPlatform={activeSection === 'mobile' ? 'mobile' : 'pc'}
        onClose={() => setIsAddGameOpen(false)}
        onAddGame={handleAddGame}
      />

      <PermissionModal
        isOpen={permissionPlatform !== null}
        selectedTargets={selectedCleanupTargets}
        onCancel={() => setPermissionPlatform(null)}
        onConfirm={() => {
          setCleanupAuthorized(true);
          setPermissionPlatform(null);
        }}
      />

      <LaunchGameModal
        game={launchGameId ? games.find((g) => g.id === launchGameId) || null : null}
        tweaks={tweaks}
        processes={processes}
        cleanups={cleanups}
        cleanupAuthorized={cleanupAuthorized}
        onUpdateGameSource={handleUpdateGameSource}
        onClose={() => setLaunchGameId(null)}
      />

      {!pwaInstall.isInstalled && (
        <InstallAppModal
          isOpen={isInstallModalOpen}
          onClose={() => setIsInstallModalOpen(false)}
          isInstallable={pwaInstall.isInstallable}
          isInstalled={pwaInstall.isInstalled}
          isIOS={pwaInstall.isIOS}
          onNativeInstall={pwaInstall.install}
          tweaks={tweaks}
          processes={processes}
          cleanupAuthorized={cleanupAuthorized}
          optirigState={optirigState}
          onOpenMobileSection={() => setActiveSection('mobile')}
          onOpenOptiRigSection={() => setActiveSection('optirig')}
        />
      )}

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#111827] px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Modo sin conexión — BoosterFire usando caché local</span>
        </div>
      )}
    </div>
  );
}
