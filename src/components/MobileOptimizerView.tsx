import {useEffect, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Sliders,
} from 'lucide-react';
import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  SystemTweaks,
} from '../types/optimizer';
import {
  applyMobileTweaksViaShizuku,
  getShizukuStatus,
  openShizukuManager,
  requestShizukuAuthorization,
  restoreMobileDefaultsViaShizuku,
  ShizukuStatus,
  subscribeShizukuStatus,
} from '../utils/shizukuBridge';

interface MobileOptimizerViewProps {
  tweaks: SystemTweaks['mobile'];
  onUpdateMobileTweaks: (next: SystemTweaks['mobile']) => void;
  processes: BackgroundProcessItem[];
  onToggleProcess: (id: string) => void;
  onAddCustomProcess: (name: string, processName: string, ramMb: number) => void;
  cleanups: CleanupTarget[];
  onToggleCleanup: (id: string) => void;
  cleanupAuthorized: boolean;
  onRequestCleanupPermission: () => void;
  onRevokeCleanupPermission: () => void;
  onClearWebSessionCache: () => Promise<string>;
  mobileGames: GameProfile[];
}

const MOBILE_PRESET_RES = [
  {label: '2160 × 3840 (4K UHD+)', w: 2160, h: 3840},
  {label: '1440 × 3200 (2K QHD+)', w: 1440, h: 3200},
  {label: '1220 × 2712 (1.5K Alta)', w: 1220, h: 2712},
  {label: '1080 × 2400 (Full HD+ Nativa)', w: 1080, h: 2400},
  {label: '960 × 2133 (HD++ Alta)', w: 960, h: 2133},
  {label: '900 × 2000 (Equilibrada)', w: 900, h: 2000},
  {label: '810 × 1800 (Media-Baja)', w: 810, h: 1800},
  {label: '720 × 1600 (HD Rendimiento)', w: 720, h: 1600},
  {label: '640 × 1420 (Baja FPS)', w: 640, h: 1420},
  {label: '540 × 1200 (Ultra FPS)', w: 540, h: 1200},
  {label: '480 × 1066 (Muy Baja)', w: 480, h: 1066},
  {label: '420 × 933 (Súper Baja)', w: 420, h: 933},
  {label: '360 × 800 (Extrema)', w: 360, h: 800},
  {label: '320 × 712 (Mínima)', w: 320, h: 712},
  {label: '240 × 533 (Potato · Máx FPS)', w: 240, h: 533},
];

export function MobileOptimizerView({
  tweaks,
  onUpdateMobileTweaks,
  processes,
  onToggleProcess,
  onAddCustomProcess,
  cleanups,
  onToggleCleanup,
  cleanupAuthorized,
  onRequestCleanupPermission,
  onRevokeCleanupPermission,
  mobileGames,
}: MobileOptimizerViewProps) {
  const [linkedGameId, setLinkedGameId] = useState<string>('');
  const [newProcName, setNewProcName] = useState('');
  const [newProcPkg, setNewProcPkg] = useState('');
  const [showAdvancedLists, setShowAdvancedLists] = useState(false);

  const [shizukuStatus, setShizukuStatus] = useState<ShizukuStatus>({
    nativeAvailable: false,
    installed: false,
    running: false,
    authorized: false,
    shouldShowRationale: false,
    version: -1,
  });
  const [checkingShizuku, setCheckingShizuku] = useState(true);
  const [applying, setApplying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const mobileProcesses = processes.filter((p) => p.platform === 'mobile');
  const mobileCleanups = cleanups.filter((c) => c.platform === 'mobile');
  const linkedGame = mobileGames.find((g) => g.id === linkedGameId);

  const ramSavedMb = mobileProcesses
    .filter((p) => p.selected)
    .reduce((sum, p) => sum + p.estimatedRamMb, 0);

  const cleanupMb = mobileCleanups
    .filter((c) => c.selected)
    .reduce((sum, c) => sum + c.estimatedSizeMb, 0);

  const refreshShizuku = async () => {
    setCheckingShizuku(true);
    try {
      const next = await getShizukuStatus();
      setShizukuStatus(next);
    } finally {
      setCheckingShizuku(false);
    }
  };

  useEffect(() => {
    refreshShizuku();
    const unsub = subscribeShizukuStatus((next) => {
      setShizukuStatus(next);
    });
    const onFocus = () => {
      refreshShizuku();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const applyQuickProfile = (
    mode: 'highres_maxhz' | 'performance' | 'lowres' | 'ultralow' | 'battery',
  ) => {
    if (mode === 'highres_maxhz') {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 1080,
        targetHeight: 2400,
        targetDpi: 420,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        refreshRate: 120,
        renderScale: 100,
        fpsLimit: 120,
        gameDriverMode: 'performance',
        limitBackgroundProcesses: 2,
        disableAnimations: true,
      });
    } else if (mode === 'performance') {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 720,
        targetHeight: 1600,
        targetDpi: 360,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        refreshRate: 120,
        renderScale: 75,
        fpsLimit: 120,
        gameDriverMode: 'performance',
        limitBackgroundProcesses: 2,
        disableAnimations: true,
      });
    } else if (mode === 'lowres') {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 540,
        targetHeight: 1200,
        targetDpi: 320,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        refreshRate: 120,
        renderScale: 60,
        fpsLimit: 120,
        gameDriverMode: 'performance',
        limitBackgroundProcesses: 2,
        disableAnimations: true,
      });
    } else if (mode === 'ultralow') {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 420,
        targetHeight: 933,
        targetDpi: 280,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        refreshRate: 120,
        renderScale: 50,
        fpsLimit: 120,
        gameDriverMode: 'performance',
        limitBackgroundProcesses: 1,
        disableAnimations: true,
      });
    } else {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 540,
        targetHeight: 1200,
        targetDpi: 340,
        applyResolutionChange: true,
        forceMaxRefreshRate: false,
        refreshRate: 60,
        renderScale: 60,
        fpsLimit: 60,
        gameDriverMode: 'battery',
        limitBackgroundProcesses: 2,
        disableAnimations: true,
      });
    }
  };

  const handleAuthorizeShizuku = async () => {
    setStatusMessage(null);
    try {
      const res = await requestShizukuAuthorization();
      setShizukuStatus(res);
      if (res.granted || res.authorized) {
        setStatusMessage({
          type: 'success',
          text: '¡BoosterFire quedó autorizado en Shizuku! Ya podés aplicar todos los ajustes directo desde acá.',
        });
      } else if (!res.running) {
        setStatusMessage({
          type: 'info',
          text: res.message || 'Iniciá primero el servicio dentro de la app Shizuku y volvé a tocar Autorizar.',
        });
      } else {
        setStatusMessage({
          type: 'info',
          text: 'Si no viste la ventana emergente, tocá "Abrir Shizuku" → Aplicaciones autorizadas → activá BoosterFire.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo solicitar permiso a Shizuku.',
      });
    }
  };

  const handleOpenShizuku = async () => {
    await openShizukuManager();
  };

  const handleApplyDirect = async () => {
    setApplying(true);
    setStatusMessage(null);
    try {
      const current = await getShizukuStatus();
      setShizukuStatus(current);

      if (!current.nativeAvailable) {
        setStatusMessage({
          type: 'info',
          text: 'Estás viendo la vista previa web. Abrí la app BoosterFire (.apk) instalada en tu Android para aplicar con Shizuku.',
        });
        return;
      }

      if (!current.running) {
        setStatusMessage({
          type: 'error',
          text: 'Shizuku no está iniciado. Abrí Shizuku, iniciá el servicio y volvé a intentar.',
        });
        return;
      }

      if (!current.authorized) {
        const authRes = await requestShizukuAuthorization();
        setShizukuStatus(authRes);
        if (!authRes.authorized && !authRes.granted) {
          setStatusMessage({
            type: 'info',
            text: 'Autorizá BoosterFire en Shizuku para poder aplicar la resolución, Hz y limpieza.',
          });
          return;
        }
      }

      const result = await applyMobileTweaksViaShizuku({
        tweaks,
        processes,
        cleanups,
        cleanupAuthorized,
        linkedGame,
      });

      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: linkedGame
            ? `Listo: ajustes aplicados (${tweaks.targetWidth}×${tweaks.targetHeight} · ${tweaks.refreshRate} Hz) y abriendo ${linkedGame.name}.`
            : `Listo: aplicado ${tweaks.targetWidth}×${tweaks.targetHeight} · ${tweaks.targetDpi} DPI · ${tweaks.refreshRate} Hz directo por Shizuku.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: result.error || 'Algunos comandos devolvieron advertencia en Android.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error aplicando ajustes con Shizuku.',
      });
    } finally {
      setApplying(false);
    }
  };

  const handleRestoreDirect = async () => {
    setApplying(true);
    setStatusMessage(null);
    try {
      const result = await restoreMobileDefaultsViaShizuku();
      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: 'Pantalla, DPI, tasa de refresco y animaciones restaurados a valores de fábrica.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: result.error || 'No se pudo restaurar automáticamente.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error restaurando con Shizuku.',
      });
    } finally {
      setApplying(false);
    }
  };

  const handleAddProc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcName.trim() || !newProcPkg.trim()) return;
    onAddCustomProcess(newProcName.trim(), newProcPkg.trim(), 300);
    setNewProcName('');
    setNewProcPkg('');
  };

  const isCustomResolution = !MOBILE_PRESET_RES.some(
    (r) => r.w === tweaks.targetWidth && r.h === tweaks.targetHeight,
  );

  return (
    <div className="space-y-5">
      {/* 1. Shizuku Authorization Bar (Clean & Direct) */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            {shizukuStatus.authorized ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            )}
            <h2 className="font-display text-base font-semibold text-slate-100">
              {shizukuStatus.authorized
                ? 'Shizuku conectado y autorizado'
                : 'Autorizar BoosterFire en Shizuku'}
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            {!shizukuStatus.nativeAvailable
              ? 'Vista web: dentro del APK de BoosterFire se conecta directo con la app Shizuku sin códigos ni scripts.'
              : shizukuStatus.authorized
                ? 'Permiso activo en Shizuku. Tocá "Aplicar Optimizaciones" cuando quieras.'
                : shizukuStatus.running
                  ? 'Shizuku está activo. Autorizá BoosterFire para aplicar todo directo desde esta app.'
                  : 'Abrí la app Shizuku, iniciá el servicio y luego tocá "Autorizar en Shizuku".'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {shizukuStatus.nativeAvailable && !shizukuStatus.authorized && (
            <button
              type="button"
              onClick={handleAuthorizeShizuku}
              className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              Autorizar en Shizuku
            </button>
          )}
          {shizukuStatus.nativeAvailable && (
            <button
              type="button"
              onClick={handleOpenShizuku}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir Shizuku</span>
            </button>
          )}
          <button
            type="button"
            onClick={refreshShizuku}
            disabled={checkingShizuku}
            aria-label="Verificar estado Shizuku"
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingShizuku ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </section>

      {/* 2. Quick Profiles (1 tap) */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Perfiles rápidos (1 toque)
          </h2>
          <span className="text-xs font-mono-tabular text-slate-400">
            {tweaks.targetWidth}×{tweaks.targetHeight} · {tweaks.refreshRate} Hz
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => applyQuickProfile('highres_maxhz')}
            className="px-3 py-2.5 rounded-lg border border-blue-500/50 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-200 transition-colors"
          >
            Alta Res + 120 Hz
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('performance')}
            className="px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            FPS Máximos (720p)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('lowres')}
            className="px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            Baja (540p · +FPS)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('ultralow')}
            className="px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            Ultra Baja (420p)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('battery')}
            className="col-span-2 sm:col-span-1 px-3 py-2.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            Ahorro / Frío
          </button>
        </div>
      </section>

      {/* 3. Simple PC-style Controls: Resolution + Custom + Hz + Checkboxes */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Resolution & Custom */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-300">
              Resolución de pantalla (altas, bajas o personalizada)
            </label>
            <select
              value={isCustomResolution ? 'custom' : `${tweaks.targetWidth}x${tweaks.targetHeight}`}
              onChange={(e) => {
                if (e.target.value === 'custom') return;
                const [w, h] = e.target.value.split('x').map(Number);
                onUpdateMobileTweaks({...tweaks, targetWidth: w, targetHeight: h});
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {MOBILE_PRESET_RES.map((r) => (
                <option key={r.label} value={`${r.w}x${r.h}`}>
                  {r.label}
                </option>
              ))}
              <option value="custom">
                Personalizada ({tweaks.targetWidth} × {tweaks.targetHeight})
              </option>
            </select>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Personalizar Ancho</label>
                <input
                  type="number"
                  min={200}
                  max={2560}
                  aria-label="Ancho personalizado"
                  value={tweaks.targetWidth}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      targetWidth: Math.max(200, Number(e.target.value) || 200),
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Personalizar Alto</label>
                <input
                  type="number"
                  min={400}
                  max={4320}
                  aria-label="Alto personalizado"
                  value={tweaks.targetHeight}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      targetHeight: Math.max(400, Number(e.target.value) || 400),
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">DPI personalizado</label>
                <input
                  type="number"
                  min={160}
                  max={640}
                  aria-label="DPI personalizado"
                  value={tweaks.targetDpi}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      targetDpi: Math.max(160, Math.min(640, Number(e.target.value) || 360)),
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Hz, FPS & Mode */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Hz de pantalla
                </label>
                <select
                  value={tweaks.refreshRate}
                  onChange={(e) =>
                    onUpdateMobileTweaks({...tweaks, refreshRate: Number(e.target.value)})
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value={60}>60 Hz</option>
                  <option value={90}>90 Hz</option>
                  <option value={120}>120 Hz</option>
                  <option value={144}>144 Hz</option>
                  <option value={165}>165 Hz</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Límite de FPS
                </label>
                <select
                  value={tweaks.fpsLimit}
                  onChange={(e) =>
                    onUpdateMobileTweaks({...tweaks, fpsLimit: Number(e.target.value)})
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                  <option value={90}>90 FPS</option>
                  <option value={120}>120 FPS</option>
                  <option value={144}>144 FPS</option>
                  <option value={0}>Máximo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Modo de rendimiento
              </label>
              <select
                value={tweaks.gameDriverMode}
                onChange={(e) =>
                  onUpdateMobileTweaks({
                    ...tweaks,
                    gameDriverMode: e.target.value as SystemTweaks['mobile']['gameDriverMode'],
                  })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="performance">Rendimiento (FPS máximos)</option>
                <option value="standard">Balanceado</option>
                <option value="battery">Ahorro de batería</option>
              </select>
            </div>
          </div>
        </div>

        {/* Simple PC-like checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800/80">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700">
            <div>
              <p className="text-sm font-medium text-slate-100">
                Cambiar resolución y DPI en Android
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Aplica {tweaks.targetWidth}×{tweaks.targetHeight} ({tweaks.targetDpi} DPI) al instante.
              </p>
            </div>
            <input
              type="checkbox"
              checked={tweaks.applyResolutionChange}
              onChange={(e) =>
                onUpdateMobileTweaks({...tweaks, applyResolutionChange: e.target.checked})
              }
              className="h-4 w-4 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700">
            <div>
              <p className="text-sm font-medium text-slate-100">
                Forzar máximos Hz de pantalla ({tweaks.refreshRate} Hz)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Evita bajadas automáticas a 60 Hz mientras jugás.
              </p>
            </div>
            <input
              type="checkbox"
              checked={tweaks.forceMaxRefreshRate}
              onChange={(e) =>
                onUpdateMobileTweaks({...tweaks, forceMaxRefreshRate: e.target.checked})
              }
              className="h-4 w-4 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700">
            <div>
              <p className="text-sm font-medium text-slate-100">
                Acelerar respuesta del sistema (0.5x)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Reduce animaciones lentas del teléfono.
              </p>
            </div>
            <input
              type="checkbox"
              checked={tweaks.disableAnimations}
              onChange={(e) =>
                onUpdateMobileTweaks({...tweaks, disableAnimations: e.target.checked})
              }
              className="h-4 w-4 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700">
            <div>
              <p className="text-sm font-medium text-slate-100">
                Limitar apps en 2do plano (máx. 2)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Reserva más memoria RAM libre (+{ramSavedMb} MB al cerrar seleccionadas).
              </p>
            </div>
            <input
              type="checkbox"
              checked={tweaks.limitBackgroundProcesses > 0}
              onChange={(e) =>
                onUpdateMobileTweaks({
                  ...tweaks,
                  limitBackgroundProcesses: e.target.checked ? 2 : -1,
                })
              }
              className="h-4 w-4 accent-blue-600 shrink-0"
            />
          </label>
        </div>

        {/* Collapsible RAM apps & Cache cleanup */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowAdvancedLists((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-slate-100"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            <span>
              Elegir apps a cerrar (+{ramSavedMb} MB RAM) y limpieza de caché ({cleanupMb} MB)
            </span>
            {showAdvancedLists ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showAdvancedLists && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
              <div className="rounded-lg border border-slate-800 bg-[#090D15] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                  <span className="text-xs font-semibold text-slate-200">
                    Apps a cerrar (+{ramSavedMb} MB)
                  </span>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {mobileProcesses.map((proc) => (
                    <label
                      key={proc.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer hover:bg-slate-800/30"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={proc.selected}
                          onChange={() => onToggleProcess(proc.id)}
                          className="h-4 w-4 accent-blue-600 shrink-0"
                        />
                        <span className="text-xs text-slate-200 truncate">{proc.name}</span>
                      </div>
                      <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                        {proc.estimatedRamMb} MB
                      </span>
                    </label>
                  ))}
                </div>
                <form
                  onSubmit={handleAddProc}
                  className="p-3 border-t border-slate-800 flex gap-2"
                >
                  <input
                    type="text"
                    value={newProcName}
                    onChange={(e) => setNewProcName(e.target.value)}
                    placeholder="App"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={newProcPkg}
                    onChange={(e) => setNewProcPkg(e.target.value)}
                    placeholder="com.app.id"
                    className="w-28 px-2.5 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
                  >
                    Sumar
                  </button>
                </form>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#090D15] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800">
                  <span className="text-xs font-semibold text-slate-200">
                    Limpieza de caché ({cleanupMb} MB)
                  </span>
                  {cleanupAuthorized ? (
                    <button
                      type="button"
                      onClick={onRevokeCleanupPermission}
                      className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      <span>Autorizada</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRequestCleanupPermission}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white"
                    >
                      Activar limpieza
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-800/80">
                  {mobileCleanups.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer hover:bg-slate-800/30"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => onToggleCleanup(item.id)}
                          className="h-4 w-4 accent-blue-600 shrink-0"
                        />
                        <span className="text-xs text-slate-200 truncate">{item.title}</span>
                      </div>
                      <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                        {item.estimatedSizeMb} MB
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Direct Apply & Restore Actions (NO code, NO copy, NO .sh downloads) */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {mobileGames.length > 0 ? (
            <select
              value={linkedGameId}
              onChange={(e) => setLinkedGameId(e.target.value)}
              aria-label="Juego a abrir tras optimizar"
              className="px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="">Solo optimizar celular</option>
              {mobileGames.map((g) => (
                <option key={g.id} value={g.id}>
                  Optimizar y abrir: {g.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-slate-400">
              Todos los cambios se aplican directo en tu Android usando Shizuku.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRestoreDirect}
              disabled={applying}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar original</span>
            </button>

            <button
              type="button"
              onClick={handleApplyDirect}
              disabled={applying}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>
                {applying
                  ? 'Aplicando...'
                  : linkedGame
                    ? `Aplicar y Abrir ${linkedGame.name}`
                    : 'Aplicar Optimizaciones'}
              </span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : statusMessage.type === 'error'
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>
    </div>
  );
}
