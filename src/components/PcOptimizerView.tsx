import {useMemo, useState} from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Flame,
  Layers,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Zap,
} from 'lucide-react';
import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  GraphicQuality,
  SystemTweaks,
} from '../types/optimizer';
import {isNativePcDesktopApp, runPcScriptDirectly} from '../utils/desktopBridge';
import {generateExtreme100PcCmd} from '../utils/extremeOptimizerGenerator';
import {
  generatePcCmdInstaller,
  generatePcRestoreCmd,
} from '../utils/scriptGenerator';

interface PcOptimizerViewProps {
  tweaks: SystemTweaks['pc'];
  onUpdatePcTweaks: (next: SystemTweaks['pc']) => void;
  processes: BackgroundProcessItem[];
  onToggleProcess: (id: string) => void;
  onAddCustomProcess: (name: string, processName: string, ramMb: number) => void;
  cleanups: CleanupTarget[];
  onToggleCleanup: (id: string) => void;
  cleanupAuthorized: boolean;
  onRequestCleanupPermission: () => void;
  onRevokeCleanupPermission: () => void;
  pcGames: GameProfile[];
  onOpenOptiRig?: () => void;
}

const PC_PRESET_RES = [
  {label: '3840 × 2160 (4K UHD)', w: 3840, h: 2160},
  {label: '2560 × 1440 (2K QHD)', w: 2560, h: 1440},
  {label: '1920 × 1080 (Full HD)', w: 1920, h: 1080},
  {label: '1600 × 900 (HD+)', w: 1600, h: 900},
  {label: '1366 × 768 (Laptop HD)', w: 1366, h: 768},
  {label: '1280 × 720 (HD FPS)', w: 1280, h: 720},
  {label: '1152 × 648 (Media-Baja)', w: 1152, h: 648},
  {label: '1024 × 768 (4:3 Estirada)', w: 1024, h: 768},
  {label: '1024 × 576 (16:9 Baja)', w: 1024, h: 576},
  {label: '960 × 540 (qHD Ligera)', w: 960, h: 540},
  {label: '854 × 480 (480p FPS)', w: 854, h: 480},
  {label: '800 × 600 (SVGA Baja)', w: 800, h: 600},
  {label: '640 × 480 (VGA Muy Baja)', w: 640, h: 480},
  {label: '640 × 360 (360p Extrema)', w: 640, h: 360},
  {label: '512 × 384 (Ultra Baja)', w: 512, h: 384},
  {label: '480 × 270 (Potato FPS)', w: 480, h: 270},
];

export function PcOptimizerView({
  tweaks,
  onUpdatePcTweaks,
  processes,
  onToggleProcess,
  onAddCustomProcess,
  cleanups,
  onToggleCleanup,
  cleanupAuthorized,
  onRequestCleanupPermission,
  onRevokeCleanupPermission,
  pcGames,
  onOpenOptiRig,
}: PcOptimizerViewProps) {
  const isDesktopApp = useMemo(() => isNativePcDesktopApp(), []);
  const [linkedGameId, setLinkedGameId] = useState<string>('');
  const [newProcName, setNewProcName] = useState('');
  const [newProcExe, setNewProcExe] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [downloadedNote, setDownloadedNote] = useState<string | null>(null);
  const [noteIsError, setNoteIsError] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const pcProcesses = processes.filter((p) => p.platform === 'pc');
  const pcCleanups = cleanups.filter((c) => c.platform === 'pc');
  const linkedGame = pcGames.find((g) => g.id === linkedGameId);

  const ramSavedMb = pcProcesses
    .filter((p) => p.selected)
    .reduce((sum, p) => sum + p.estimatedRamMb, 0);

  const cleanupMb = pcCleanups
    .filter((c) => c.selected)
    .reduce((sum, c) => sum + c.estimatedSizeMb, 0);

  const cmdContent = useMemo(
    () =>
      generatePcCmdInstaller({
        tweaks,
        processes,
        cleanups,
        cleanupAuthorized,
        linkedGame,
      }),
    [tweaks, processes, cleanups, cleanupAuthorized, linkedGame],
  );

  const applyQuickProfile = (
    mode: 'highres_maxfps' | 'competitive' | 'balanced' | 'battery',
  ) => {
    if (mode === 'highres_maxfps') {
      onUpdatePcTweaks({
        ...tweaks,
        targetResolutionWidth: 2560,
        targetResolutionHeight: 1440,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        unlockFpsDisableVsync: true,
        refreshRate: 165,
        renderScale: 100,
        fpsLimit: 0,
        graphicsApi: 'dx12',
        textures: 'alta',
        shadows: 'media',
        lowLatencyMode: true,
        powerPlan: 'alto_rendimiento',
        gameModeEnabled: true,
        disableGameBar: true,
        standbyRamTrim: true,
      });
    } else if (mode === 'competitive') {
      onUpdatePcTweaks({
        ...tweaks,
        targetResolutionWidth: 1280,
        targetResolutionHeight: 720,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        unlockFpsDisableVsync: true,
        refreshRate: 240,
        renderScale: 75,
        fpsLimit: 0,
        graphicsApi: 'dx11',
        textures: 'media',
        shadows: 'desactivadas',
        lowLatencyMode: true,
        powerPlan: 'alto_rendimiento',
        gameModeEnabled: true,
        disableGameBar: true,
        standbyRamTrim: true,
      });
    } else if (mode === 'balanced') {
      onUpdatePcTweaks({
        ...tweaks,
        targetResolutionWidth: 1920,
        targetResolutionHeight: 1080,
        applyResolutionChange: true,
        forceMaxRefreshRate: true,
        unlockFpsDisableVsync: true,
        refreshRate: 144,
        renderScale: 100,
        fpsLimit: 0,
        graphicsApi: 'dx12',
        textures: 'alta',
        shadows: 'media',
        lowLatencyMode: true,
        powerPlan: 'alto_rendimiento',
        gameModeEnabled: true,
        disableGameBar: true,
        standbyRamTrim: true,
      });
    } else {
      onUpdatePcTweaks({
        ...tweaks,
        targetResolutionWidth: 1280,
        targetResolutionHeight: 720,
        forceMaxRefreshRate: false,
        unlockFpsDisableVsync: false,
        refreshRate: 60,
        renderScale: 70,
        fpsLimit: 60,
        graphicsApi: 'auto',
        textures: 'baja',
        shadows: 'baja',
        lowLatencyMode: false,
        powerPlan: 'ahorro',
        gameModeEnabled: true,
        disableGameBar: true,
        standbyRamTrim: true,
      });
    }
  };

  const downloadFile = (content: string, filename: string, note: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setNoteIsError(false);
    setDownloadedNote(note);
  };

  const handleApplyPc = async () => {
    if (isDesktopApp) {
      setIsApplying(true);
      setNoteIsError(false);
      setDownloadedNote('Aplicando ajustes en Windows...');
      const res = await runPcScriptDirectly(cmdContent, true);
      setIsApplying(false);
      setNoteIsError(!res.ok);
      setDownloadedNote(
        res.ok
          ? 'Listo: resolución, FPS, energía y limpieza aplicados directo en tu PC.'
          : res.message,
      );
      return;
    }
    downloadFile(
      cmdContent,
      'BoosterFire-Aplicar-PC.cmd',
      'Descargaste BoosterFire-Aplicar-PC.cmd. Abrilo con doble clic en tu PC para aplicar resolución, RAM, energía y limpieza al instante.',
    );
  };

  const handleRestorePc = async () => {
    const restoreScript = generatePcRestoreCmd();
    if (isDesktopApp) {
      setIsApplying(true);
      setNoteIsError(false);
      setDownloadedNote('Restaurando pantalla y energía original en Windows...');
      const res = await runPcScriptDirectly(restoreScript, false);
      setIsApplying(false);
      setNoteIsError(!res.ok);
      setDownloadedNote(
        res.ok
          ? 'Listo: pantalla y energía restaurados a valores originales.'
          : res.message,
      );
      return;
    }
    downloadFile(
      restoreScript,
      'BoosterFire-Restaurar-PC.cmd',
      'Descargaste BoosterFire-Restaurar-PC.cmd para volver tu pantalla y energía a los valores originales cuando quieras.',
    );
  };

  const handleRunExtreme100 = async () => {
    const extremeCmd = generateExtreme100PcCmd({tweaks, processes});
    if (isDesktopApp) {
      setIsApplying(true);
      setNoteIsError(false);
      setDownloadedNote(
        'Ejecutando Modo Extremo 100% (cerrando apps en 2do plano, purgando RAM real y optimizando CPU/GPU/Red sin tocar la gráfica de Windows)...',
      );
      const res = await runPcScriptDirectly(extremeCmd, true);
      setIsApplying(false);
      setNoteIsError(!res.ok);
      setDownloadedNote(
        res.ok
          ? '¡Modo Extremo 100% aplicado! RAM liberada al máximo, procesos pesados cerrados y gráfica de Windows 100% intacta.'
          : res.message,
      );
      return;
    }
    downloadFile(
      extremeCmd,
      'BoosterFire-Extremo-100-PC.cmd',
      'Descargaste BoosterFire-Extremo-100-PC.cmd. Abrilo con doble clic en tu PC: cierra procesos pesados, purga memoria RAM real (EmptyWorkingSet), limpia basura y lleva CPU/GPU/Red al 100% sin perder la gráfica de Windows.',
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cmdContent);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleAddProc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcName.trim() || !newProcExe.trim()) return;
    onAddCustomProcess(newProcName.trim(), newProcExe.trim(), 250);
    setNewProcName('');
    setNewProcExe('');
  };

  return (
    <div className="space-y-6">
      {/* Extreme 100% Optimization Banner (Preserves Windows Graphics) */}
      <section className="rounded-xl border border-amber-500/40 bg-gradient-to-r from-[#111827] via-[#1B1520] to-[#111827] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0 max-w-2xl">
          <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-400 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-50">
              Modo Extremo 100% — Máxima RAM y rendimiento (Gráfica de Windows intacta)
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Cierra procesos y apps que consumen RAM, ejecuta purga real de memoria (<span className="font-mono text-slate-200">EmptyWorkingSet</span>), desactiva servicios pesados, borra basura/cachés y lleva CPU, GPU y Red al 100% <span className="text-emerald-300 font-medium">sin tocar efectos visuales ni la gráfica de Windows</span>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleRunExtreme100()}
          disabled={isApplying}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs sm:text-sm font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Flame className="w-4 h-4 shrink-0" />
          <span>
            {isApplying
              ? 'Optimizando al 100%...'
              : isDesktopApp
                ? 'Optimizar PC al 100% ahora'
                : 'Descargar Extremo 100% (.cmd)'}
          </span>
        </button>
      </section>

      {/* Quick profile bar */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Perfil rápido de integración PC
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Elegí un punto de partida o ajustá cada parámetro abajo antes de instalar el CMD.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyQuickProfile('highres_maxfps')}
            className="px-3.5 py-2 rounded-lg border border-blue-500/60 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-200 transition-colors"
          >
            Alta Res + Máx Hz (&gt;60 FPS)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('competitive')}
            className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            FPS Máximos (720p · 75%)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('balanced')}
            className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            Full HD + Máx Hz (1080p)
          </button>
          <button
            type="button"
            onClick={() => applyQuickProfile('battery')}
            className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors"
          >
            Bajo consumo (60 FPS)
          </button>
        </div>
      </section>

      {onOpenOptiRig && (
        <section className="rounded-xl border border-blue-500/35 bg-gradient-to-r from-[#111827] via-[#101A2E] to-[#111827] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="p-2.5 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-400 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-50">
                OptiRig — Suite avanzada de Windows (10 páginas)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Desactivá servicios que consumen RAM (buscador, antivirus), limpiá archivos del sistema, borrá apps secundarias (Edge, Calculadora, etc.), ganá espacio en disco con lista libre para borrar cualquier carpeta y optimizá inicio, red, CPU, GPU y privacidad.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOptiRig}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Abrir OptiRig (10 págs)</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </section>
      )}

      {/* Resolution, FPS & Graphics Integration */}
      <section className="rounded-xl border border-slate-800 bg-[#111827]">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Resolución, FPS y Gráficos (PC Windows)
          </h2>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-400">
                Resolución objetivo (bajas o personalizada)
              </label>
              <select
                value={
                  PC_PRESET_RES.some(
                    (r) =>
                      r.w === tweaks.targetResolutionWidth &&
                      r.h === tweaks.targetResolutionHeight,
                  )
                    ? `${tweaks.targetResolutionWidth}x${tweaks.targetResolutionHeight}`
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value === 'custom') return;
                  const [w, h] = e.target.value.split('x').map(Number);
                  onUpdatePcTweaks({
                    ...tweaks,
                    targetResolutionWidth: w,
                    targetResolutionHeight: h,
                  });
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {PC_PRESET_RES.map((r) => (
                  <option key={r.label} value={`${r.w}x${r.h}`}>
                    {r.label}
                  </option>
                ))}
                <option value="custom">
                  Personalizada ({tweaks.targetResolutionWidth} × {tweaks.targetResolutionHeight})
                </option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Personalizar Ancho</label>
                  <input
                    type="number"
                    min={320}
                    max={3840}
                    aria-label="Ancho PC"
                    value={tweaks.targetResolutionWidth}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        targetResolutionWidth: Math.max(320, Number(e.target.value) || 320),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Personalizar Alto</label>
                  <input
                    type="number"
                    min={240}
                    max={2160}
                    aria-label="Alto PC"
                    value={tweaks.targetResolutionHeight}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        targetResolutionHeight: Math.max(240, Number(e.target.value) || 240),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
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
                    onUpdatePcTweaks({...tweaks, renderScale: Number(e.target.value)})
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

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Límite de FPS y Hz
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={tweaks.fpsLimit}
                    onChange={(e) =>
                      onUpdatePcTweaks({...tweaks, fpsLimit: Number(e.target.value)})
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                    <option value={90}>90 FPS</option>
                    <option value={120}>120 FPS</option>
                    <option value={144}>144 FPS</option>
                    <option value={240}>240 FPS</option>
                    <option value={0}>Ilimitado</option>
                  </select>
                  <select
                    value={tweaks.refreshRate}
                    onChange={(e) =>
                      onUpdatePcTweaks({...tweaks, refreshRate: Number(e.target.value)})
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value={60}>60 Hz</option>
                    <option value={75}>75 Hz</option>
                    <option value={120}>120 Hz</option>
                    <option value={144}>144 Hz</option>
                    <option value={165}>165 Hz</option>
                    <option value={240}>240 Hz</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  API Gráfica y Plan de energía
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={tweaks.graphicsApi}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        graphicsApi: e.target.value as SystemTweaks['pc']['graphicsApi'],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="dx11">DirectX 11</option>
                    <option value="dx12">DirectX 12</option>
                    <option value="vulkan">Vulkan</option>
                    <option value="opengl">OpenGL</option>
                    <option value="auto">Auto</option>
                  </select>
                  <select
                    value={tweaks.powerPlan}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        powerPlan: e.target.value as SystemTweaks['pc']['powerPlan'],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="alto_rendimiento">Alto rend.</option>
                    <option value="equilibrado">Equilibrado</option>
                    <option value="ahorro">Ahorro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Texturas</label>
                  <select
                    value={tweaks.textures}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        textures: e.target.value as GraphicQuality,
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 capitalize"
                  >
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Sombras</label>
                  <select
                    value={tweaks.shadows}
                    onChange={(e) =>
                      onUpdatePcTweaks({
                        ...tweaks,
                        shadows: e.target.value as SystemTweaks['pc']['shadows'],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 capitalize"
                  >
                    <option value="desactivadas">Desactivadas</option>
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800/80">
            {(
              [
                {
                  key: 'applyResolutionChange',
                  title: 'Aplicar esta resolución en Windows al abrir el CMD',
                  desc: 'Cambia la resolución real del monitor al ejecutar el instalador.',
                },
                {
                  key: 'forceMaxRefreshRate',
                  title: 'Forzar máximos Hz soportados por el monitor (>60 Hz)',
                  desc: 'Detecta la mayor frecuencia real del monitor en esa resolución y la fuerza al máximo.',
                },
                {
                  key: 'unlockFpsDisableVsync',
                  title: 'Desbloquear tope de 60 FPS (GameDVR/FSE y CPU 100%)',
                  desc: 'Desactiva GameDVR/FSE de Windows y fija procesador mínimo al 100% para superar los 60 FPS.',
                },
                {
                  key: 'standbyRamTrim',
                  title: 'Liberar memoria RAM inactiva (Working Set Trim)',
                  desc: 'Reduce el uso de memoria de aplicaciones en segundo plano.',
                },
                {
                  key: 'gameModeEnabled',
                  title: 'Activar Modo Juego y desactivar Game Bar',
                  desc: 'Prioriza CPU para juegos y evita grabaciones en segundo plano.',
                },
                {
                  key: 'lowLatencyMode',
                  title: 'Modo baja latencia y prioridad alta',
                  desc: 'Reduce el retraso de respuesta en periféricos y cuadros.',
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
                    onUpdatePcTweaks({...tweaks, [opt.key]: e.target.checked})
                  }
                  className="mt-1 h-4 w-4 accent-blue-600 shrink-0"
                />
              </label>
            ))}
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Nota técnica: el instalador fuerza la frecuencia máxima real admitida por tu monitor (75 / 120 / 144 / 165 / 240 Hz) y desbloquea el límite de 60 FPS en juegos para menor latencia; si el panel físico es de 60 Hz, ningún programa puede superar los 60 Hz físicos sin overclock de driver.
          </p>
        </div>
      </section>

      {/* RAM & Cleanup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-800 bg-[#111827] flex flex-col">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Cerrar apps para liberar RAM
              </h3>
              <p className="text-xs text-slate-400">Se cierran al ejecutar el CMD.</p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-emerald-400">
              +{ramSavedMb} MB
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {pcProcesses.map((proc) => (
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
              value={newProcExe}
              onChange={(e) => setNewProcExe(e.target.value)}
              placeholder="proceso.exe"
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
                Limpieza de temporales (con permiso)
              </h3>
              <p className="text-xs text-slate-400">
                {cleanupAuthorized
                  ? 'Permiso concedido para limpiar al abrir el CMD.'
                  : 'Requiere autorización antes de incluirse.'}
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
                disabled={pcCleanups.every((c) => !c.selected)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Autorizar ({cleanupMb} MB)
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {pcCleanups.map((item) => (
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

      {/* Install / Apply PC */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isDesktopApp
                ? 'Aplicar optimización directa en esta PC'
                : 'Instalar CMD de optimización en PC'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isDesktopApp ? (
                <span>
                  Aplicá todos los ajustes elegidos directamente en Windows sin descargar archivos extra.
                </span>
              ) : (
                <span>
                  Descargá el archivo <span className="font-mono text-slate-300">BoosterFire-Aplicar-PC.cmd</span> y hacé doble clic para aplicar todos los ajustes elegidos.
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pcGames.length > 0 && (
              <select
                value={linkedGameId}
                onChange={(e) => setLinkedGameId(e.target.value)}
                aria-label="Juego opcional a abrir al aplicar"
                className="px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">Solo aplicar ajustes en PC</option>
                {pcGames.map((g) => (
                  <option key={g.id} value={g.id}>
                    Abrir también: {g.name}
                  </option>
                ))}
              </select>
            )}

            {!isDesktopApp && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCmd ? 'Copiado' : 'Copiar'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleRestorePc()}
              disabled={isApplying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isDesktopApp ? 'Restaurar PC' : 'Restaurador (.cmd)'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleApplyPc()}
              disabled={isApplying}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {isDesktopApp ? <Zap className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>
                {isApplying
                  ? 'Aplicando...'
                  : isDesktopApp
                    ? 'Aplicar ahora en PC'
                    : 'Instalar CMD (.cmd)'}
              </span>
            </button>
          </div>
        </div>

        {downloadedNote && (
          <div
            className={`mx-5 mt-4 p-3.5 rounded-lg border text-xs ${
              noteIsError
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {downloadedNote}
          </div>
        )}

        {!isDesktopApp && (
          <div className="p-5 bg-[#090D15]">
            <pre className="text-xs font-mono text-slate-300 leading-relaxed overflow-x-auto max-h-64 whitespace-pre">
              {cmdContent}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
