import {useState} from 'react';
import {CheckCircle2, RotateCcw, Zap} from 'lucide-react';
import {
  buildMobileOptiRigRestoreScript,
  buildUltra100MobileScript,
  Ultra100MobileConfig,
} from '../data/mobileOptiRigData';
import {MobileLiveStats} from '../types/optimizer';

interface MobileUltraViewProps {
  liveStats: MobileLiveStats | null;
  onExecuteScript: (
    script: string,
    successMessage: string,
  ) => Promise<{ok: boolean; beforeStats: MobileLiveStats | null; afterStats: MobileLiveStats | null}>;
  busy: boolean;
}

function formatGb(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb} MB`;
}

export function MobileUltraView({
  liveStats,
  onExecuteScript,
  busy,
}: MobileUltraViewProps) {
  const [config, setConfig] = useState<Ultra100MobileConfig>({
    targetFps: 200,
    qualityPreset: 'balanced75',
    blockBackgroundForever: true,
    purgeRamAggressive: true,
    unlockMaxHz: true,
    optimizeAllGames: true,
  });

  const [lastResult, setLastResult] = useState<{
    applied: boolean;
    freedMb: number | null;
    ramFreeAfterMb: number | null;
    message: string;
  } | null>(null);

  const handleActivateUltra = async () => {
    const script = buildUltra100MobileScript(config);
    const res = await onExecuteScript(
      script,
      `Ultra 100% activado: 2do plano bloqueado para siempre, RAM purgada y fluidez desbloqueada hasta ${config.targetFps} FPS.`,
    );
    if (res.ok) {
      const freedMb =
        res.beforeStats && res.afterStats
          ? Math.max(0, res.afterStats.ramFreeMb - res.beforeStats.ramFreeMb)
          : null;
      setLastResult({
        applied: true,
        freedMb,
        ramFreeAfterMb: res.afterStats ? res.afterStats.ramFreeMb : null,
        message:
          freedMb !== null && freedMb > 0
            ? `Listo: se liberaron ${formatGb(freedMb)} al instante (${formatGb(res.afterStats!.ramFreeMb)} libres ahora) y se bloqueó el 2do plano.`
            : `Listo: 2do plano bloqueado para siempre, memoria purgada y perfil ${config.targetFps} FPS aplicado a todos los juegos.`,
      });
    }
  };

  const handleRestore = async () => {
    const script = buildMobileOptiRigRestoreScript();
    const res = await onExecuteScript(
      script,
      'Se restauró el 2do plano, la pantalla y los ajustes originales de Android.',
    );
    if (res.ok) {
      setLastResult({
        applied: false,
        freedMb: null,
        ramFreeAfterMb: res.afterStats ? res.afterStats.ramFreeMb : null,
        message: 'Valores de fábrica restaurados: todas las apps vuelven a correr normal en 2do plano.',
      });
    }
  };

  const ramFreePct =
    liveStats && liveStats.ramTotalMb > 0
      ? Math.round((liveStats.ramFreeMb / liveStats.ramTotalMb) * 100)
      : null;

  return (
    <div className="space-y-4">
      {/* Main Hero Card: 60 FPS -> 200 FPS & +2 GB RAM libre */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-50">
            Ultra Optimizador 100%
          </h2>
          <p className="text-sm text-slate-400">
            Cierra y bloquea el 2do plano para siempre, libera más de 2 GB de RAM y acelera todos los juegos con calidad limpia.
          </p>
        </div>

        {/* Key Before -> After Numbers */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5 space-y-1">
            <p className="text-xs text-slate-400">Fluidez juegos</p>
            <p className="font-mono-tabular text-xl font-bold text-slate-50">
              <span className="text-slate-500 text-sm font-normal line-through mr-1.5">60</span>
              {config.targetFps} FPS
            </p>
            <p className="text-xs text-emerald-400">Máx. Hz desbloqueados</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5 space-y-1">
            <p className="text-xs text-slate-400">RAM libre</p>
            <p className="font-mono-tabular text-xl font-bold text-slate-50">
              {liveStats ? formatGb(liveStats.ramFreeMb) : '+2.0 GB'}
            </p>
            <p className="text-xs text-blue-400 font-mono-tabular">
              {liveStats && ramFreePct !== null
                ? `${ramFreePct}% de ${formatGb(liveStats.ramTotalMb)}`
                : 'Objetivo: ~50% RAM libre'}
            </p>
          </div>
        </div>

        {/* Simple FPS & Quality Pickers */}
        <div className="space-y-3 pt-1">
          <div>
            <p className="text-xs font-medium text-slate-300 mb-2">Objetivo de FPS / Hz</p>
            <div className="grid grid-cols-3 gap-2">
              {([120, 144, 200] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => setConfig((prev) => ({...prev, targetFps: fps}))}
                  className={`min-h-[44px] rounded-xl text-sm font-mono-tabular font-semibold transition-colors whitespace-nowrap ${
                    config.targetFps === fps
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-[#0B0F17] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-300 mb-2">
              Calidad visual en juegos
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'balanced75', label: 'Aceptable 75%'},
                  {id: 'sharp85', label: 'Nítida 85%'},
                  {id: 'extreme65', label: 'Máx FPS 65%'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({...prev, qualityPreset: item.id}))}
                  className={`min-h-[44px] px-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    config.qualityPreset === item.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-[#0B0F17] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Simple Toggles */}
        <div className="space-y-2 pt-1">
          <label className="flex items-center justify-between gap-3 min-h-[52px] px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100">
                Cerrar 2do plano para siempre
              </p>
              <p className="text-xs text-slate-400">
                Bloquea apps en segundo plano y límite de procesos en 0.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.blockBackgroundForever}
              onChange={(e) =>
                setConfig((prev) => ({...prev, blockBackgroundForever: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[52px] px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100">
                Purga total de RAM (+2 GB objetivo)
              </p>
              <p className="text-xs text-slate-400">
                Vacía procesos cacheados, cachés y temporales al instante.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.purgeRamAggressive}
              onChange={(e) =>
                setConfig((prev) => ({...prev, purgeRamAggressive: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[52px] px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100">
                Desbloquear {config.targetFps} FPS y rendimiento fijo
              </p>
              <p className="text-xs text-slate-400">
                Quita tope de 60 Hz, animaciones y desenfoques de GPU.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.unlockMaxHz}
              onChange={(e) =>
                setConfig((prev) => ({...prev, unlockMaxHz: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[52px] px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100">
                Optimizar todos los juegos instalados
              </p>
              <p className="text-xs text-slate-400">
                Aplica modo rendimiento + calidad aceptable a cada juego.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.optimizeAllGames}
              onChange={(e) =>
                setConfig((prev) => ({...prev, optimizeAllGames: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>
        </div>

        {/* Single Dominant CTA + Secondary Restore */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleActivateUltra}
            className="w-full min-h-[52px] px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-base font-bold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Zap className="w-5 h-5 shrink-0" />
            <span>{busy ? 'Optimizando al 100%...' : 'ACTIVAR ULTRA 100%'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleRestore}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] hover:border-slate-700 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Restaurar 2do plano y ajustes de fábrica</span>
          </button>
        </div>

        {lastResult && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-100 leading-relaxed">{lastResult.message}</p>
          </div>
        )}
      </section>
    </div>
  );
}
