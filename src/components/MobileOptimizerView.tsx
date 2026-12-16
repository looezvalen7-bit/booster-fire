import {useMemo, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  SystemTweaks,
} from '../types/optimizer';
import {
  generateMobileRestoreScript,
  generateMobileShizukuScript,
} from '../utils/scriptGenerator';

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
  {label: '1440 × 3200 (2K QHD+)', w: 1440, h: 3200},
  {label: '1080 × 2400 (Full HD+ Nativa)', w: 1080, h: 2400},
  {label: '900 × 2000 (Equilibrada)', w: 900, h: 2000},
  {label: '720 × 1600 (Rendimiento)', w: 720, h: 1600},
  {label: '640 × 1420 (Baja)', w: 640, h: 1420},
  {label: '540 × 1200 (Ultra FPS)', w: 540, h: 1200},
  {label: '480 × 1066 (Muy Baja)', w: 480, h: 1066},
  {label: '360 × 800 (Extrema)', w: 360, h: 800},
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
  onClearWebSessionCache,
  mobileGames,
}: MobileOptimizerViewProps) {
  const [linkedGameId, setLinkedGameId] = useState<string>('');
  const [newProcName, setNewProcName] = useState('');
  const [newProcPkg, setNewProcPkg] = useState('');
  const [copiedSh, setCopiedSh] = useState(false);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [noShizukuChecklist, setNoShizukuChecklist] = useState<Record<string, boolean>>({
    animations: false,
    bgLimit: false,
    gameTurbo: false,
    dnd: false,
  });

  const mobileProcesses = processes.filter((p) => p.platform === 'mobile');
  const mobileCleanups = cleanups.filter((c) => c.platform === 'mobile');
  const linkedGame = mobileGames.find((g) => g.id === linkedGameId);

  const ramSavedMb = mobileProcesses
    .filter((p) => p.selected)
    .reduce((sum, p) => sum + p.estimatedRamMb, 0);

  const cleanupMb = mobileCleanups
    .filter((c) => c.selected)
    .reduce((sum, c) => sum + c.estimatedSizeMb, 0);

  const shizukuScript = useMemo(
    () =>
      generateMobileShizukuScript({
        tweaks,
        processes,
        cleanups,
        cleanupAuthorized,
        linkedGame,
      }),
    [tweaks, processes, cleanups, cleanupAuthorized, linkedGame],
  );

  const applyQuickProfile = (
    mode: 'highres_maxhz' | 'performance' | 'standard' | 'battery',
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
        force4xMsaaOff: true,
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
        force4xMsaaOff: true,
      });
    } else if (mode === 'standard') {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 900,
        targetHeight: 2000,
        targetDpi: 400,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        refreshRate: 90,
        renderScale: 85,
        fpsLimit: 90,
        gameDriverMode: 'standard',
        limitBackgroundProcesses: 4,
        disableAnimations: true,
        force4xMsaaOff: false,
      });
    } else {
      onUpdateMobileTweaks({
        ...tweaks,
        targetWidth: 540,
        targetHeight: 1200,
        targetDpi: 360,
        forceMaxRefreshRate: false,
        refreshRate: 60,
        renderScale: 60,
        fpsLimit: 30,
        gameDriverMode: 'battery',
        limitBackgroundProcesses: 1,
        disableAnimations: true,
        force4xMsaaOff: true,
      });
    }
  };

  const downloadScript = (content: string, filename: string, note: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setActionNote(note);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shizukuScript);
      setCopiedSh(true);
      setTimeout(() => setCopiedSh(false), 1800);
    } catch {
      setCopiedSh(false);
    }
  };

  const handleAddProc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcName.trim() || !newProcPkg.trim()) return;
    onAddCustomProcess(newProcName.trim(), newProcPkg.trim(), 300);
    setNewProcName('');
    setNewProcPkg('');
  };

  return (
    <div className="space-y-6">
      {/* Mode switch: Con Shizuku vs Sin Shizuku */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Cómo aplicar los ajustes en tu celular Android
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Android bloquea cambiar resolución, cerrar apps y tocar el driver si no usás Shizuku o ADB. Elegí tu modo:
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#090D15] border border-slate-800">
            <button
              type="button"
              onClick={() => onUpdateMobileTweaks({...tweaks, useShizuku: true})}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tweaks.useShizuku
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Con Shizuku (Aplica todo)
            </button>
            <button
              type="button"
              onClick={() => onUpdateMobileTweaks({...tweaks, useShizuku: false})}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                !tweaks.useShizuku
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sin Shizuku (Ajustes directos)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
          <span className="text-xs text-slate-400 mr-1">Perfil rápido:</span>
          <button
            type="button"
            onClick={() => applyQuickProfile('highres_maxhz')}
            className="px-3 py-1.5 rounded-lg border border-blue-500/60 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-200"
          >
            Alta Res + Máx Hz (120+ FPS)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('performance')}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100"
          >
            FPS Máximos (720p · 120 Hz)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('standard')}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100"
          >
            Balanceado (900p · 90 Hz)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('battery')}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100"
          >
            Batería / Frío (540p · 30 FPS)
          </button>
        </div>
      </section>

      {/* Resolution, DPI, FPS & Graphics */}
      <section className="rounded-xl border border-slate-800 bg-[#111827]">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Resolución, DPI, FPS y Driver (Celular Android)
          </h2>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-400">
                Resolución lógica (wm size)
              </label>
              <select
                value={
                  MOBILE_PRESET_RES.some(
                    (r) => r.w === tweaks.targetWidth && r.h === tweaks.targetHeight,
                  )
                    ? `${tweaks.targetWidth}x${tweaks.targetHeight}`
                    : 'custom'
                }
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
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={240}
                  max={2160}
                  aria-label="Ancho móvil"
                  value={tweaks.targetWidth}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      targetWidth: Math.max(240, Number(e.target.value) || 240),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="number"
                  min={480}
                  max={3600}
                  aria-label="Alto móvil"
                  value={tweaks.targetHeight}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      targetHeight: Math.max(480, Number(e.target.value) || 480),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-400">Escala de renderizado 3D</span>
                  <span className="font-mono-tabular text-slate-200">{tweaks.renderScale}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={tweaks.renderScale}
                  onChange={(e) =>
                    onUpdateMobileTweaks({...tweaks, renderScale: Number(e.target.value)})
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Límite FPS</label>
                  <select
                    value={tweaks.fpsLimit}
                    onChange={(e) =>
                      onUpdateMobileTweaks({...tweaks, fpsLimit: Number(e.target.value)})
                    }
                    className="w-full px-2 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                    <option value={90}>90 FPS</option>
                    <option value={120}>120 FPS</option>
                    <option value={144}>144 FPS</option>
                    <option value={0}>Máximo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Hz pantalla</label>
                  <select
                    value={tweaks.refreshRate}
                    onChange={(e) =>
                      onUpdateMobileTweaks({...tweaks, refreshRate: Number(e.target.value)})
                    }
                    className="w-full px-2 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value={60}>60 Hz</option>
                    <option value={90}>90 Hz</option>
                    <option value={120}>120 Hz</option>
                    <option value={144}>144 Hz</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">DPI</label>
                  <select
                    value={tweaks.targetDpi}
                    onChange={(e) =>
                      onUpdateMobileTweaks({...tweaks, targetDpi: Number(e.target.value)})
                    }
                    className="w-full px-2 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value={320}>320 DPI</option>
                    <option value={360}>360 DPI</option>
                    <option value={400}>400 DPI</option>
                    <option value={420}>420 DPI</option>
                    <option value={440}>440 DPI</option>
                    <option value={480}>480 DPI</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Modo de controlador Android
                </label>
                <select
                  value={tweaks.gameDriverMode}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      gameDriverMode: e.target.value as SystemTweaks['mobile']['gameDriverMode'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100"
                >
                  <option value="performance">Rendimiento (FPS máximos)</option>
                  <option value="standard">Estándar</option>
                  <option value="battery">Ahorro de batería</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Límite procesos en 2do plano
                </label>
                <select
                  value={tweaks.limitBackgroundProcesses}
                  onChange={(e) =>
                    onUpdateMobileTweaks({
                      ...tweaks,
                      limitBackgroundProcesses: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100"
                >
                  <option value={-1}>Estándar del sistema</option>
                  <option value={4}>Máximo 4 procesos</option>
                  <option value={2}>Máximo 2 procesos</option>
                  <option value={1}>Máximo 1 proceso</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800/80">
            {(
              [
                {
                  key: 'applyResolutionChange',
                  title: 'Cambiar resolución y DPI del sistema (Shizuku/ADB)',
                  desc: 'Aplica la resolución lógica y densidad elegidas en pantalla.',
                },
                {
                  key: 'forceMaxRefreshRate',
                  title: 'Forzar máximos Hz de pantalla (>60 Hz)',
                  desc: 'Fija peak_refresh_rate y min_refresh_rate a los Hz elegidos para evitar bajadas a 60 Hz.',
                },
                {
                  key: 'disableAnimations',
                  title: 'Reducir escalas de animación a 0.5x',
                  desc: 'Hace que el sistema responda más rápido entre apps.',
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700"
              >
                <div>
                  <p className="text-sm font-medium text-slate-100">{opt.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={tweaks[opt.key]}
                  onChange={(e) =>
                    onUpdateMobileTweaks({...tweaks, [opt.key]: e.target.checked})
                  }
                  className="mt-1 h-4 w-4 accent-blue-600 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* RAM & Cleanup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-800 bg-[#111827] flex flex-col">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Apps en segundo plano a detener (RAM)
              </h3>
              <p className="text-xs text-slate-400">Requiere Shizuku / ADB para cierre automático.</p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-emerald-400">
              +{ramSavedMb} MB
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {mobileProcesses.map((proc) => (
              <label
                key={proc.id}
                className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-800/30 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={proc.selected}
                    onChange={() => onToggleProcess(proc.id)}
                    className="h-4 w-4 accent-blue-600 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-100 truncate">{proc.name}</p>
                    <p className="text-xs font-mono text-slate-400">{proc.processName}</p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs text-slate-300 shrink-0">
                  ~{proc.estimatedRamMb} MB
                </span>
              </label>
            ))}
          </div>

          <form
            onSubmit={handleAddProc}
            className="p-3.5 border-t border-slate-800 bg-[#090D15] flex gap-2"
          >
            <input
              type="text"
              value={newProcName}
              onChange={(e) => setNewProcName(e.target.value)}
              placeholder="Nombre app"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={newProcPkg}
              onChange={(e) => setNewProcPkg(e.target.value)}
              placeholder="com.app.id"
              className="w-32 px-2.5 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap"
            >
              Sumar
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#111827] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Limpieza de caché Android (con permiso)
              </h3>
              <p className="text-xs text-slate-400">
                {cleanupAuthorized
                  ? 'Permiso concedido para limpiar caché descartable.'
                  : 'Autorizá antes de incluir comandos de limpieza.'}
              </p>
            </div>
            {cleanupAuthorized ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  Autorizado
                </span>
                <button
                  type="button"
                  onClick={onRevokeCleanupPermission}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                >
                  <ShieldOff className="w-3.5 h-3.5" />
                  <span>Revocar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRequestCleanupPermission}
                disabled={mobileCleanups.every((c) => !c.selected)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Autorizar ({cleanupMb} MB)
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {mobileCleanups.map((item) => (
              <label
                key={item.id}
                className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-800/30 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={() => onToggleCleanup(item.id)}
                    className="h-4 w-4 accent-blue-600 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-100 truncate">{item.title}</p>
                    <p className="text-xs font-mono text-slate-400">{item.targetPath}</p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs text-slate-300 shrink-0">
                  ~{item.estimatedSizeMb} MB
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Execution panel: Con Shizuku OR Sin Shizuku */}
      {tweaks.useShizuku ? (
        <section className="rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Aplicar todo en Android con Shizuku (Sin Root)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Con Shizuku + Termux (<span className="font-mono text-slate-300">rish</span>) aplicás resolución, DPI, downscale y cierre de RAM directo desde el celular sin PC.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {mobileGames.length > 0 && (
                <select
                  value={linkedGameId}
                  onChange={(e) => setLinkedGameId(e.target.value)}
                  aria-label="Juego móvil opcional"
                  className="px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100"
                >
                  <option value="">Solo ajustar sistema Android</option>
                  {mobileGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      Optimizar y abrir: {g.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                {copiedSh ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSh ? 'Copiado' : 'Copiar'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadScript(
                    generateMobileRestoreScript(),
                    'boosterfire-restaurar-movil.sh',
                    'Descargaste boosterfire-restaurar-movil.sh para devolver la pantalla y animaciones a su estado original.',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurador (.sh)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadScript(
                    shizukuScript,
                    'boosterfire-shizuku.sh',
                    'Descargaste boosterfire-shizuku.sh. Ejecutalo en Termux con Shizuku (rish boosterfire-shizuku.sh) o por ADB.',
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Descargar script Shizuku (.sh)</span>
              </button>
            </div>
          </div>

          {actionNote && (
            <div className="mx-5 mt-4 p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200">
              {actionNote}
            </div>
          )}

          <div className="p-5 bg-[#090D15]">
            <pre className="text-xs font-mono text-slate-300 leading-relaxed overflow-x-auto max-h-64 whitespace-pre">
              {shizukuScript}
            </pre>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Modo Sin Shizuku: qué se puede aplicar directo en Android
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Sin Shizuku ni ADB, Android impide por seguridad cambiar la resolución global (<span className="font-mono text-slate-300">wm size</span>) o cerrar otras apps automáticamente. Sin embargo, podés aplicar estas 4 mejoras reales en 30 segundos sin instalar nada extra:
            </p>
          </div>

          <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D15]">
            {[
              {
                id: 'animations',
                title: '1. Opciones de desarrollador → Escalas de animación a 0.5x',
                desc: 'Acelera respuesta del sistema antes de abrir cualquier juego.',
              },
              {
                id: 'bgLimit',
                title: `2. Opciones de desarrollador → Límite procesos en 2do plano: Máx ${tweaks.limitBackgroundProcesses > 0 ? tweaks.limitBackgroundProcesses : 2}`,
                desc: 'Evita que redes sociales consuman RAM mientras jugás.',
              },
              {
                id: 'gameTurbo',
                title: `3. Ajustes → Pantalla → Tasa de refresco en Alta (${tweaks.refreshRate} Hz) + Game Turbo en Rendimiento`,
                desc: 'Fijá los Hz máximos nativos del teléfono y activá el modo rendimiento para tu juego.',
              },
              {
                id: 'dnd',
                title: '4. Activar No Molestar y cerrar apps recientes manualmente',
                desc: `Libera ~${ramSavedMb} MB antes de iniciar.`,
              },
            ].map((step) => (
              <label
                key={step.id}
                className="flex items-start gap-3 p-3.5 cursor-pointer hover:bg-slate-800/30"
              >
                <input
                  type="checkbox"
                  checked={Boolean(noShizukuChecklist[step.id])}
                  onChange={(e) =>
                    setNoShizukuChecklist((prev) => ({
                      ...prev,
                      [step.id]: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-emerald-600 shrink-0"
                />
                <div>
                  <p className="text-xs font-medium text-slate-100">{step.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{step.desc}</p>
                </div>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={async () => {
                const msg = await onClearWebSessionCache();
                setActionNote(msg);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar caché web del navegador</span>
            </button>

            {mobileGames.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={linkedGameId || mobileGames[0].id}
                  onChange={(e) => setLinkedGameId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100"
                >
                  {mobileGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <a
                  href={`intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${(linkedGame || mobileGames[0]).identifier};end`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir juego</span>
                </a>
              </div>
            )}
          </div>

          {actionNote && (
            <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200">
              {actionNote}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
