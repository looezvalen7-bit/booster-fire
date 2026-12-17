import {useState} from 'react';
import {BatteryCharging, Flame, HardDrive, RotateCcw, Thermometer} from 'lucide-react';
import {
  BoosterFireMobileConfig,
  buildBoosterFireMobileScript,
  buildMobileOptiRigRestoreScript,
} from '../data/mobileOptiRigData';
import {MobileLiveStats} from '../types/optimizer';

interface MobileBoosterFireViewProps {
  liveStats: MobileLiveStats | null;
  onExecuteScript: (
    script: string,
    successMessage: string,
  ) => Promise<{ok: boolean; beforeStats: MobileLiveStats | null; afterStats: MobileLiveStats | null}>;
  busy: boolean;
}

export function MobileBoosterFireView({
  liveStats,
  onExecuteScript,
  busy,
}: MobileBoosterFireViewProps) {
  const [config, setConfig] = useState<BoosterFireMobileConfig>({
    cleanGlobalCache: true,
    cleanAppSdcardCache: true,
    cleanThumbnailsAndTemp: true,
    cleanOldApks: false,
    batteryDeepDoze: true,
    batteryStopScans: true,
    batteryRestrictBg: true,
    coolingStopHotApps: true,
    coolingDisableGpuBlur: true,
    coolingThermalMode: true,
    coolingCap60Hz: false,
  });

  const runScope = async (
    scope: 'all' | 'storage' | 'battery' | 'cooling',
    label: string,
  ) => {
    const script = buildBoosterFireMobileScript(config, scope);
    await onExecuteScript(script, label);
  };

  const handleRestore = async () => {
    const script = buildMobileOptiRigRestoreScript();
    await onExecuteScript(
      script,
      'Listo: batería, temperatura y tasa de refresco restauradas a valores normales.',
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Live Overview: Storage, Battery, Temperature */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-50">
            BoosterFire · Disco, Batería y Calor
          </h2>
          <p className="text-sm text-slate-400">
            Libera almacenamiento real, alarga la batería y baja la temperatura del celular.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3">
            <p className="text-[11px] text-slate-400">Espacio libre</p>
            <p className="font-mono-tabular text-base font-bold text-slate-50 mt-0.5">
              {liveStats ? `${liveStats.storageFreeGb} GB` : 'Listo'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3">
            <p className="text-[11px] text-slate-400">Batería</p>
            <p className="font-mono-tabular text-base font-bold text-emerald-400 mt-0.5">
              {liveStats?.batteryPct !== null && liveStats?.batteryPct !== undefined
                ? `${liveStats.batteryPct}%`
                : 'Óptima'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3">
            <p className="text-[11px] text-slate-400">Temperatura</p>
            <p className="font-mono-tabular text-base font-bold text-amber-400 mt-0.5">
              {liveStats?.temperatureC !== null && liveStats?.temperatureC !== undefined
                ? `${liveStats.temperatureC}°C`
                : 'Control'}
            </p>
          </div>
        </div>

        {/* Master 1-Tap CTA */}
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            runScope(
              'all',
              'BoosterFire aplicado: almacenamiento limpiado, batería optimizada y control de calentamiento activo.',
            )
          }
          className="w-full min-h-[52px] px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-base font-bold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
        >
          <Flame className="w-5 h-5 shrink-0" />
          <span>{busy ? 'Optimizando celular...' : 'OPTIMIZAR TODO AHORA'}</span>
        </button>
      </section>

      {/* 1. Almacenamiento */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-400 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              Almacenamiento
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runScope('storage', 'Almacenamiento limpiado: cachés, miniaturas y basura borrados.')
            }
            className="min-h-[38px] px-3 rounded-lg bg-[#0B0F17] border border-slate-700 hover:border-blue-500 text-xs font-medium text-slate-100 whitespace-nowrap disabled:opacity-50"
          >
            Limpiar disco
          </button>
        </div>

        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Vaciar caché global de todas las apps
            </span>
            <input
              type="checkbox"
              checked={config.cleanGlobalCache}
              onChange={(e) => setConfig((p) => ({...p, cleanGlobalCache: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Borrar cachés ocultas en Android/data
            </span>
            <input
              type="checkbox"
              checked={config.cleanAppSdcardCache}
              onChange={(e) => setConfig((p) => ({...p, cleanAppSdcardCache: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Limpiar miniaturas, logs y carpetas vacías
            </span>
            <input
              type="checkbox"
              checked={config.cleanThumbnailsAndTemp}
              onChange={(e) =>
                setConfig((p) => ({...p, cleanThumbnailsAndTemp: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Borrar instaladores .apk viejos en Descargas
            </span>
            <input
              type="checkbox"
              checked={config.cleanOldApks}
              onChange={(e) => setConfig((p) => ({...p, cleanOldApks: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>
        </div>
      </section>

      {/* 2. Batería */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BatteryCharging className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-100">Batería</h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runScope('battery', 'Batería optimizada: ahorro profundo y escaneos fantasma apagados.')
            }
            className="min-h-[38px] px-3 rounded-lg bg-[#0B0F17] border border-slate-700 hover:border-emerald-500 text-xs font-medium text-slate-100 whitespace-nowrap disabled:opacity-50"
          >
            Optimizar batería
          </button>
        </div>

        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Activar Doze profundo y congelador de apps
            </span>
            <input
              type="checkbox"
              checked={config.batteryDeepDoze}
              onChange={(e) => setConfig((p) => ({...p, batteryDeepDoze: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Apagar escaneo Wi-Fi, Bluetooth y vibración
            </span>
            <input
              type="checkbox"
              checked={config.batteryStopScans}
              onChange={(e) => setConfig((p) => ({...p, batteryStopScans: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Restringir apps consumidoras en 2do plano
            </span>
            <input
              type="checkbox"
              checked={config.batteryRestrictBg}
              onChange={(e) => setConfig((p) => ({...p, batteryRestrictBg: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>
        </div>
      </section>

      {/* 3. Calentamiento / Enfriamiento */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              Calentamiento y Enfriamiento
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runScope('cooling', 'Enfriamiento aplicado: procesos calientes cerrados y perfil térmico fresco activo.')
            }
            className="min-h-[38px] px-3 rounded-lg bg-[#0B0F17] border border-slate-700 hover:border-amber-500 text-xs font-medium text-slate-100 whitespace-nowrap disabled:opacity-50"
          >
            Enfriar ahora
          </button>
        </div>

        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Cerrar procesos pesados que calientan el CPU
            </span>
            <input
              type="checkbox"
              checked={config.coolingStopHotApps}
              onChange={(e) => setConfig((p) => ({...p, coolingStopHotApps: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Quitar desenfoques de GPU y animaciones pesadas
            </span>
            <input
              type="checkbox"
              checked={config.coolingDisableGpuBlur}
              onChange={(e) =>
                setConfig((p) => ({...p, coolingDisableGpuBlur: e.target.checked}))
              }
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Activar perfil térmico fresco (evita sobrecalentamiento)
            </span>
            <input
              type="checkbox"
              checked={config.coolingThermalMode}
              onChange={(e) => setConfig((p) => ({...p, coolingThermalMode: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0B0F17] cursor-pointer">
            <span className="text-xs sm:text-sm text-slate-200">
              Modo Frío Extremo: bajar pantalla a 60 Hz
            </span>
            <input
              type="checkbox"
              checked={config.coolingCap60Hz}
              onChange={(e) => setConfig((p) => ({...p, coolingCap60Hz: e.target.checked}))}
              className="h-5 w-5 accent-blue-600 shrink-0"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleRestore}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] hover:border-slate-700 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Restaurar valores normales</span>
        </button>
      </section>
    </div>
  );
}
