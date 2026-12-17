import {useCallback, useEffect, useState} from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flame,
  Layers,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  MobileLiveStats,
  MobileOptiRigState,
  MobileTabSection,
} from '../types/optimizer';
import {
  getShizukuStatus,
  openShizukuManager,
  readAndroidLiveStatsViaShizuku,
  requestShizukuAuthorization,
  runShizukuShellScript,
  ShizukuStatus,
  subscribeShizukuStatus,
} from '../utils/shizukuBridge';
import {MobileBoosterFireView} from './MobileBoosterFireView';
import {MobileOptiRigView} from './MobileOptiRigView';
import {MobileUltraView} from './MobileUltraView';

interface MobileHubViewProps {
  standaloneMobileShell: boolean;
  mobileOptiRigState: MobileOptiRigState;
  onUpdateMobileOptiRigState: (next: MobileOptiRigState) => void;
}

const MOBILE_TABS: {
  id: MobileTabSection;
  shortLabel: string;
  fullLabel: string;
  icon: typeof Zap;
}[] = [
  {
    id: 'ultra',
    shortLabel: 'Ultra 100%',
    fullLabel: 'Ultra Optimizador 100%',
    icon: Zap,
  },
  {
    id: 'optirig_mobile',
    shortLabel: 'OptiRig 10p',
    fullLabel: 'OptiRig Mobile (10 págs)',
    icon: Layers,
  },
  {
    id: 'boosterfire',
    shortLabel: 'BoosterFire',
    fullLabel: 'BoosterFire (Disco · Batería · Calor)',
    icon: Flame,
  },
];

export function MobileHubView({
  standaloneMobileShell,
  mobileOptiRigState,
  onUpdateMobileOptiRigState,
}: MobileHubViewProps) {
  const [activeTab, setActiveTab] = useState<MobileTabSection>('ultra');
  const [shizukuStatus, setShizukuStatus] = useState<ShizukuStatus>({
    nativeAvailable: false,
    installed: false,
    running: false,
    authorized: false,
    shouldShowRationale: false,
    version: -1,
  });
  const [checkingShizuku, setCheckingShizuku] = useState(true);
  const [liveStats, setLiveStats] = useState<MobileLiveStats | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const refreshStatusAndStats = useCallback(async () => {
    setCheckingShizuku(true);
    try {
      const next = await getShizukuStatus();
      setShizukuStatus(next);
      if (next.nativeAvailable && next.running && next.authorized) {
        const stats = await readAndroidLiveStatsViaShizuku();
        if (stats) setLiveStats(stats);
      }
    } finally {
      setCheckingShizuku(false);
    }
  }, []);

  useEffect(() => {
    refreshStatusAndStats();
    const unsub = subscribeShizukuStatus((next) => {
      setShizukuStatus(next);
      if (next.nativeAvailable && next.running && next.authorized) {
        readAndroidLiveStatsViaShizuku().then((stats) => {
          if (stats) setLiveStats(stats);
        });
      }
    });
    const onFocus = () => {
      refreshStatusAndStats();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refreshStatusAndStats]);

  const handleAuthorizeShizuku = async () => {
    setFeedback(null);
    try {
      const res = await requestShizukuAuthorization();
      setShizukuStatus(res);
      if (res.granted || res.authorized) {
        const stats = await readAndroidLiveStatsViaShizuku();
        if (stats) setLiveStats(stats);
        setFeedback({
          type: 'success',
          text: 'Shizuku conectado y autorizado. Ya podés usar Ultra 100%, OptiRig Mobile y BoosterFire.',
        });
      } else if (!res.running) {
        setFeedback({
          type: 'info',
          text: res.message || 'Iniciá el servicio en la app Shizuku y volvé a tocar Autorizar.',
        });
      } else {
        setFeedback({
          type: 'info',
          text: 'Abrí Shizuku → Aplicaciones autorizadas → activá BoosterFire.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo autorizar en Shizuku.',
      });
    }
  };

  const handleExecuteScript = useCallback(
    async (script: string, successMessage: string) => {
      setBusy(true);
      setFeedback(null);
      let beforeStats: MobileLiveStats | null = liveStats;
      let afterStats: MobileLiveStats | null = null;

      try {
        const current = await getShizukuStatus();
        setShizukuStatus(current);

        if (!current.nativeAvailable) {
          setFeedback({
            type: 'info',
            text: 'Vista previa web: abrí la app BoosterFire (.apk) instalada en tu Android con Shizuku para ejecutarlo directo.',
          });
          return {ok: false, beforeStats, afterStats};
        }

        if (!current.running) {
          setFeedback({
            type: 'error',
            text: 'Shizuku no está activo. Abrí la app Shizuku, iniciá el servicio y volvé a tocar.',
          });
          return {ok: false, beforeStats, afterStats};
        }

        if (!current.authorized) {
          const auth = await requestShizukuAuthorization();
          setShizukuStatus(auth);
          if (!auth.authorized && !auth.granted) {
            setFeedback({
              type: 'info',
              text: 'Autorizá BoosterFire en Shizuku para aplicar las optimizaciones.',
            });
            return {ok: false, beforeStats, afterStats};
          }
        }

        beforeStats = (await readAndroidLiveStatsViaShizuku()) || liveStats;
        const result = await runShizukuShellScript(script);
        afterStats = await readAndroidLiveStatsViaShizuku();
        if (afterStats) setLiveStats(afterStats);

        if (result.success) {
          setFeedback({type: 'success', text: successMessage});
          return {ok: true, beforeStats, afterStats};
        }

        setFeedback({
          type: 'error',
          text: result.error || 'Algunos ajustes devolvieron advertencia en Android.',
        });
        return {ok: false, beforeStats, afterStats};
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Error ejecutando optimización en Android.',
        });
        return {ok: false, beforeStats, afterStats};
      } finally {
        setBusy(false);
      }
    },
    [liveStats],
  );

  const shizukuNeedsAction = shizukuStatus.nativeAvailable && !shizukuStatus.authorized;

  const content = (
    <div className="space-y-4">
      {/* Shizuku compact status banner only when needed or on desktop preview */}
      {(!standaloneMobileShell || shizukuNeedsAction || !shizukuStatus.nativeAvailable) && (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {shizukuStatus.authorized ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            )}
            <p className="text-xs text-slate-300 truncate">
              {!shizukuStatus.nativeAvailable
                ? 'Modo Android (APK con Shizuku) · Menú simple de 3 opciones'
                : shizukuStatus.authorized
                  ? 'Shizuku conectado y listo'
                  : shizukuStatus.running
                    ? 'Autorizá BoosterFire en Shizuku para aplicar todo'
                    : 'Iniciá Shizuku para aplicar optimizaciones reales'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {shizukuNeedsAction && (
              <>
                <button
                  type="button"
                  onClick={handleAuthorizeShizuku}
                  className="min-h-[38px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap"
                >
                  Autorizar Shizuku
                </button>
                <button
                  type="button"
                  onClick={() => openShizukuManager()}
                  className="min-h-[38px] px-3 rounded-lg border border-slate-700 bg-[#0B0F17] text-xs font-medium text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={refreshStatusAndStats}
              disabled={checkingShizuku}
              aria-label="Actualizar estado"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-lg border border-slate-800 bg-[#0B0F17] text-xs text-slate-300 inline-flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingShizuku ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </section>
      )}

      {/* Desktop preview 3-option segmented switcher */}
      {!standaloneMobileShell && (
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl border border-slate-800 bg-[#0D121C]">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setFeedback(null);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.fullLabel}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Global feedback banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
            feedback.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
              : feedback.type === 'error'
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-100'
                : 'border-blue-500/35 bg-blue-500/10 text-blue-100'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Active Option View */}
      {activeTab === 'ultra' && (
        <MobileUltraView
          liveStats={liveStats}
          onExecuteScript={handleExecuteScript}
          busy={busy}
        />
      )}

      {activeTab === 'optirig_mobile' && (
        <MobileOptiRigView
          state={mobileOptiRigState}
          onUpdateState={onUpdateMobileOptiRigState}
          onExecuteScript={handleExecuteScript}
          busy={busy}
        />
      )}

      {activeTab === 'boosterfire' && (
        <MobileBoosterFireView
          liveStats={liveStats}
          onExecuteScript={handleExecuteScript}
          busy={busy}
        />
      )}
    </div>
  );

  if (!standaloneMobileShell) {
    return content;
  }

  // Standalone Android App Shell: Ultra-simple header + content + fixed 3-button bottom bar
  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      {/* Compact 52px Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] px-4 border-b border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <img src="./icon.svg" alt="" className="w-6 h-6 rounded-md shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
            BoosterFire Android
          </span>
        </div>

        <button
          type="button"
          onClick={shizukuNeedsAction ? handleAuthorizeShizuku : refreshStatusAndStats}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            shizukuStatus.authorized
              ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'bg-blue-600 text-white'
          }`}
        >
          {shizukuStatus.authorized ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Shizuku OK</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Autorizar</span>
            </>
          )}
        </button>
      </header>

      {/* Main Scrollable Body with safe space above fixed bottom bar */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-4 pb-24">
        {content}
      </main>

      {/* Fixed 64px Ultra-Simple 3-Option Bottom Navigation */}
      <nav
        aria-label="Menú Android"
        className="fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-slate-800 bg-[#0D121C]/95 backdrop-blur px-2"
      >
        <div className="max-w-2xl mx-auto h-full grid grid-cols-3 gap-1 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setFeedback(null);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'bg-blue-600/20 text-blue-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] leading-tight whitespace-nowrap">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
