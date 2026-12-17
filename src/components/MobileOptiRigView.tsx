import {useMemo, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  buildMobileOptiRigRestoreScript,
  buildMobileOptiRigScript,
  MOBILE_OPTIRIG_OPTIONS,
  MOBILE_OPTIRIG_PAGES,
} from '../data/mobileOptiRigData';
import {MobileLiveStats, MobileOptiRigState} from '../types/optimizer';
import {listInstalledUserPackagesViaShizuku} from '../utils/shizukuBridge';

interface MobileOptiRigViewProps {
  state: MobileOptiRigState;
  onUpdateState: (next: MobileOptiRigState) => void;
  onExecuteScript: (
    script: string,
    successMessage: string,
  ) => Promise<{ok: boolean; beforeStats: MobileLiveStats | null; afterStats: MobileLiveStats | null}>;
  busy: boolean;
}

export function MobileOptiRigView({
  state,
  onUpdateState,
  onExecuteScript,
  busy,
}: MobileOptiRigViewProps) {
  const [page, setPage] = useState<number>(1);
  const [pkgInput, setPkgInput] = useState('');
  const [pkgNameInput, setPkgNameInput] = useState('');
  const [loadingApps, setLoadingApps] = useState(false);
  const [installedPkgs, setInstalledPkgs] = useState<string[]>([]);
  const [pathLabelInput, setPathLabelInput] = useState('');
  const [pathInput, setPathInput] = useState('');

  const selectedSet = useMemo(() => new Set(state.selectedIds), [state.selectedIds]);
  const currentMeta = MOBILE_OPTIRIG_PAGES.find((p) => p.page === page) || MOBILE_OPTIRIG_PAGES[0];
  const currentOptions = useMemo(
    () => MOBILE_OPTIRIG_OPTIONS.filter((o) => o.page === page),
    [page],
  );

  const totals = useMemo(() => {
    let ramMb = 0;
    let diskMb = 0;
    let count = 0;
    for (const opt of MOBILE_OPTIRIG_OPTIONS) {
      if (selectedSet.has(opt.id)) {
        count += 1;
        ramMb += opt.ramMb || 0;
        diskMb += opt.diskMb || 0;
      }
    }
    const customAppsCount = state.customPackagesToRemove.filter((a) => a.selected).length;
    const customPathsCount = state.customDeletePaths.filter((d) => d.selected).length;
    return {count, ramMb, diskMb, customAppsCount, customPathsCount};
  }, [selectedSet, state.customPackagesToRemove, state.customDeletePaths]);

  const toggleOption = (id: string) => {
    const next = new Set(state.selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUpdateState({...state, selectedIds: Array.from(next)});
  };

  const selectAllOnPage = (selectAll: boolean) => {
    const next = new Set(state.selectedIds);
    for (const opt of currentOptions) {
      if (selectAll) next.add(opt.id);
      else next.delete(opt.id);
    }
    onUpdateState({...state, selectedIds: Array.from(next)});
  };

  const handleLoadInstalledApps = async () => {
    setLoadingApps(true);
    try {
      const pkgs = await listInstalledUserPackagesViaShizuku();
      setInstalledPkgs(pkgs);
    } finally {
      setLoadingApps(false);
    }
  };

  const addCustomPackage = (pkg: string, label?: string) => {
    const clean = pkg.trim().replace(/[^a-zA-Z0-9._]/g, '');
    if (!clean) return;
    if (state.customPackagesToRemove.some((item) => item.packageName === clean)) return;
    const niceName = label?.trim() || clean.split('.').slice(-1)[0] || clean;
    onUpdateState({
      ...state,
      customPackagesToRemove: [
        ...state.customPackagesToRemove,
        {
          id: `mpkg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: niceName,
          packageName: clean,
          selected: true,
        },
      ],
    });
  };

  const handleAddCustomPath = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPath = pathInput.trim();
    if (!cleanPath) return;
    const normalized = cleanPath.startsWith('/sdcard/') || cleanPath.startsWith('/storage/emulated/0/')
      ? cleanPath
      : `/sdcard/${cleanPath.replace(/^\/+/, '')}`;
    onUpdateState({
      ...state,
      customDeletePaths: [
        ...state.customDeletePaths,
        {
          id: `mpath-${Date.now()}`,
          label: pathLabelInput.trim() || normalized.split('/').slice(-1)[0] || 'Carpeta',
          path: normalized,
          selected: true,
        },
      ],
    });
    setPathLabelInput('');
    setPathInput('');
  };

  const handleApplyPage = async () => {
    const script = buildMobileOptiRigScript(state, page === 10 ? undefined : page);
    await onExecuteScript(
      script,
      page === 10
        ? `Listo: se aplicaron las 10 páginas de OptiRig Mobile (${totals.count} ajustes).`
        : `Listo: se aplicó la página ${page} (${currentMeta.shortTitle}) en tu Android.`,
    );
  };

  const handleRestoreAll = async () => {
    const script = buildMobileOptiRigRestoreScript(state);
    await onExecuteScript(
      script,
      'Listo: se restauraron los valores originales de Android y apps desinstaladas del usuario.',
    );
  };

  return (
    <div className="space-y-4">
      {/* Simple 10-Page Selector Grid (2 rows x 5 buttons on mobile) */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-xs font-semibold text-slate-200">
            OptiRig Mobile · Página {page} de 10
          </span>
          <span className="text-xs font-mono-tabular text-slate-400">
            {totals.count} activos · {(totals.ramMb / 1024).toFixed(1)} GB RAM
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {MOBILE_OPTIRIG_PAGES.map((p) => {
            const active = p.page === page;
            return (
              <button
                key={p.page}
                type="button"
                onClick={() => setPage(p.page)}
                className={`min-h-[44px] px-1 py-1.5 rounded-xl text-center transition-colors ${
                  active
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-[#0B0F17] border border-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                <span className="block text-xs font-mono-tabular leading-tight">{p.page}</span>
                <span className="block text-[10px] truncate leading-tight mt-0.5">
                  {p.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Page Card */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-50">{currentMeta.title}</h2>
            <p className="text-xs text-slate-400 mt-1">{currentMeta.subtitle}</p>
          </div>

          {page <= 9 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => selectAllOnPage(true)}
                className="min-h-[36px] px-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs text-slate-300 hover:text-white whitespace-nowrap"
              >
                Todo
              </button>
              <button
                type="button"
                onClick={() => selectAllOnPage(false)}
                className="min-h-[36px] px-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs text-slate-400 hover:text-white whitespace-nowrap"
              >
                Nada
              </button>
            </div>
          )}
        </div>

        {/* Options List for Pages 1..9 */}
        {page <= 9 && (
          <div className="space-y-2">
            {currentOptions.map((opt) => {
              const checked = selectedSet.has(opt.id);
              const metaParts: string[] = [];
              if (opt.ramMb) metaParts.push(`+${opt.ramMb} MB RAM`);
              if (opt.diskMb) {
                metaParts.push(
                  opt.diskMb >= 1000
                    ? `+${(opt.diskMb / 1024).toFixed(1)} GB espacio`
                    : `+${opt.diskMb} MB espacio`,
                );
              }
              metaParts.push(opt.risk === 'seguro' ? 'Seguro' : 'Moderado');

              return (
                <label
                  key={opt.id}
                  className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    checked
                      ? 'border-blue-500/40 bg-blue-600/10'
                      : 'border-slate-800 bg-[#0B0F17]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium text-slate-100 leading-snug">{opt.title}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{opt.detail}</p>
                    <p className="text-[11px] font-mono-tabular text-slate-500">
                      {metaParts.join(' · ')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOption(opt.id)}
                    className="h-5 w-5 accent-blue-600 shrink-0 mt-0.5"
                  />
                </label>
              );
            })}
          </div>
        )}

        {/* Page 3 Extra: Uninstall Any Installed App */}
        {page === 3 && (
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200">
                Borrar cualquier app instalada
              </p>
              <button
                type="button"
                onClick={handleLoadInstalledApps}
                disabled={loadingApps}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-slate-700 bg-[#0B0F17] text-xs text-slate-200 hover:border-blue-500 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingApps ? 'animate-spin' : ''}`} />
                <span>Cargar mis apps</span>
              </button>
            </div>

            {installedPkgs.length > 0 && (
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-[#0B0F17] divide-y divide-slate-800/80">
                {installedPkgs.slice(0, 40).map((pkg) => (
                  <button
                    key={pkg}
                    type="button"
                    onClick={() => addCustomPackage(pkg)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-800/40"
                  >
                    <span className="text-xs font-mono text-slate-200 truncate">{pkg}</span>
                    <span className="text-xs text-blue-400 shrink-0">+ Agregar</span>
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCustomPackage(pkgInput, pkgNameInput);
                setPkgInput('');
                setPkgNameInput('');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              <input
                type="text"
                value={pkgNameInput}
                onChange={(e) => setPkgNameInput(e.target.value)}
                placeholder="Nombre (ej: TikTok)"
                className="min-h-[44px] px-3 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <input
                type="text"
                value={pkgInput}
                onChange={(e) => setPkgInput(e.target.value)}
                placeholder="Paquete (ej: com.zhiliaoapp.musically)"
                className="min-h-[44px] px-3 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Sumar a borrar</span>
              </button>
            </form>

            {state.customPackagesToRemove.length > 0 && (
              <div className="space-y-1.5">
                {state.customPackagesToRemove.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#0B0F17] border border-slate-800"
                  >
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() =>
                          onUpdateState({
                            ...state,
                            customPackagesToRemove: state.customPackagesToRemove.map((x) =>
                              x.id === item.id ? {...x, selected: !x.selected} : x,
                            ),
                          })
                        }
                        className="h-4 w-4 accent-blue-600 shrink-0"
                      />
                      <span className="text-xs text-slate-200 truncate">
                        {item.name} · <span className="font-mono text-slate-400">{item.packageName}</span>
                      </span>
                    </label>
                    <button
                      type="button"
                      aria-label="Quitar app de la lista"
                      onClick={() =>
                        onUpdateState({
                          ...state,
                          customPackagesToRemove: state.customPackagesToRemove.filter(
                            (x) => x.id !== item.id,
                          ),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Page 4 Extra: Free Custom Path Delete List */}
        {page === 4 && (
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-200">
              Lista libre de carpetas o archivos a borrar (/sdcard/...)
            </p>
            <form onSubmit={handleAddCustomPath} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={pathLabelInput}
                onChange={(e) => setPathLabelInput(e.target.value)}
                placeholder="Nombre (ej: Videos viejos)"
                className="min-h-[44px] px-3 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <input
                type="text"
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                placeholder="/sdcard/Download/carpeta"
                className="min-h-[44px] px-3 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar ruta</span>
              </button>
            </form>

            {state.customDeletePaths.length > 0 && (
              <div className="space-y-1.5">
                {state.customDeletePaths.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#0B0F17] border border-slate-800"
                  >
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() =>
                          onUpdateState({
                            ...state,
                            customDeletePaths: state.customDeletePaths.map((x) =>
                              x.id === item.id ? {...x, selected: !x.selected} : x,
                            ),
                          })
                        }
                        className="h-4 w-4 accent-blue-600 shrink-0"
                      />
                      <span className="text-xs text-slate-200 truncate">
                        {item.label} · <span className="font-mono text-slate-400">{item.path}</span>
                      </span>
                    </label>
                    <button
                      type="button"
                      aria-label="Quitar ruta"
                      onClick={() =>
                        onUpdateState({
                          ...state,
                          customDeletePaths: state.customDeletePaths.filter((x) => x.id !== item.id),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Page 6 Extra: DNS Selector */}
        {page === 6 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-slate-200">DNS privado para bajar ping</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'cloudflare', label: 'Cloudflare 1.1.1.1'},
                  {id: 'google', label: 'Google 8.8.8.8'},
                  {id: 'keep', label: 'Sin cambios'},
                ] as const
              ).map((dns) => (
                <button
                  key={dns.id}
                  type="button"
                  onClick={() => onUpdateState({...state, dnsMode: dns.id})}
                  className={`min-h-[44px] px-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    state.dnsMode === dns.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-[#0B0F17] text-slate-300'
                  }`}
                >
                  {dns.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Page 8 Extra: FPS & Game Quality Selector */}
        {page === 8 && (
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-200 mb-2">Objetivo de FPS / Hz</p>
              <div className="grid grid-cols-4 gap-2">
                {([90, 120, 144, 200] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => onUpdateState({...state, targetFps: fps})}
                    className={`min-h-[44px] rounded-xl text-xs font-mono-tabular font-semibold ${
                      state.targetFps === fps
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-800 bg-[#0B0F17] text-slate-300'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-200 mb-2">Calidad de renderizado</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {id: '75', label: 'Aceptable 75%'},
                    {id: '85', label: 'Nítida 85%'},
                    {id: '65', label: 'Máx FPS 65%'},
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onUpdateState({...state, gameQualityScale: q.id})}
                    className={`min-h-[44px] rounded-xl text-xs font-medium ${
                      state.gameQualityScale === q.id
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-800 bg-[#0B0F17] text-slate-300'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Page 10: Final Summary & Apply All */}
        {page === 10 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5">
                <p className="text-xs text-slate-400">Ajustes marcados</p>
                <p className="font-mono-tabular text-xl font-bold text-slate-50 mt-1">
                  {totals.count}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5">
                <p className="text-xs text-slate-400">RAM estimada a liberar</p>
                <p className="font-mono-tabular text-xl font-bold text-emerald-400 mt-1">
                  +{(totals.ramMb / 1024).toFixed(1)} GB
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5">
                <p className="text-xs text-slate-400">Espacio a recuperar</p>
                <p className="font-mono-tabular text-xl font-bold text-blue-400 mt-1">
                  +{(totals.diskMb / 1024).toFixed(1)} GB
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5">
                <p className="text-xs text-slate-400">Apps / rutas extra</p>
                <p className="font-mono-tabular text-xl font-bold text-slate-50 mt-1">
                  {totals.customAppsCount + totals.customPathsCount}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleApplyPage}
              className="w-full min-h-[52px] px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-base font-bold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Play className="w-5 h-5 shrink-0" />
              <span>{busy ? 'Aplicando todo...' : 'APLICAR LAS 10 PÁGINAS AHORA'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleRestoreAll}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] hover:border-slate-700 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar ajustes de fábrica</span>
            </button>
          </div>
        )}

        {/* Bottom Pager + Quick Page Apply (Pages 1..9) */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[44px] px-3 rounded-xl border border-slate-800 bg-[#0B0F17] text-xs font-medium text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Atrás</span>
          </button>

          {page <= 9 && (
            <button
              type="button"
              disabled={busy}
              onClick={handleApplyPage}
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span>{busy ? 'Aplicando...' : `Aplicar pág. ${page}`}</span>
            </button>
          )}

          <button
            type="button"
            disabled={page >= 10}
            onClick={() => setPage((p) => Math.min(10, p + 1))}
            className="min-h-[44px] px-3 rounded-xl border border-slate-800 bg-[#0B0F17] text-xs font-medium text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
