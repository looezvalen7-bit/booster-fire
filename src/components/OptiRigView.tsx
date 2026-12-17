import {useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Flame,
  FolderOpen,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {OPTIRIG_OPTIONS, OPTIRIG_PAGES} from '../data/optirigData';
import {OptiRigRisk, OptiRigState} from '../types/optimizer';
import {
  isNativePcDesktopApp,
  pickNativePcFile,
  pickNativePcFolder,
  runPcScriptDirectly,
} from '../utils/desktopBridge';
import {generateExtreme100PcCmd} from '../utils/extremeOptimizerGenerator';
import {
  generateOptiRigApplyCmd,
  generateOptiRigRestoreCmd,
  isProtectedSystemPath,
} from '../utils/optirigScriptGenerator';

interface OptiRigViewProps {
  state: OptiRigState;
  onUpdateState: (next: OptiRigState) => void;
}

function formatStorage(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(1)} GB`;
  }
  return `${mb} MB`;
}

function riskLabel(risk: OptiRigRisk): {text: string; className: string} {
  if (risk === 'avanzado') {
    return {text: 'Avanzado', className: 'text-rose-400'};
  }
  if (risk === 'moderado') {
    return {text: 'Moderado', className: 'text-amber-400'};
  }
  return {text: 'Seguro', className: 'text-emerald-400'};
}

export function OptiRigView({state, onUpdateState}: OptiRigViewProps) {
  const isDesktopApp = useMemo(() => isNativePcDesktopApp(), []);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  // Page 3: Custom secondary app
  const [customAppName, setCustomAppName] = useState('');
  const [customAppPkg, setCustomAppPkg] = useState('');

  // Page 4: Free disk deletion list
  const [deleteLabel, setDeleteLabel] = useState('');
  const [deletePath, setDeletePath] = useState('');
  const [deleteKind, setDeleteKind] = useState<'carpeta' | 'archivo'>('carpeta');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const folderPickerRef = useRef<HTMLInputElement | null>(null);

  // Page 5: Custom startup app
  const [customStartupName, setCustomStartupName] = useState('');

  const selectedSet = useMemo(() => new Set(state.selectedIds), [state.selectedIds]);
  const pageMeta = OPTIRIG_PAGES[currentPage - 1];

  const pageOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OPTIRIG_OPTIONS.filter((opt) => {
      if (opt.page !== currentPage) return false;
      if (!q) return true;
      return (
        opt.title.toLowerCase().includes(q) ||
        opt.detail.toLowerCase().includes(q) ||
        opt.commandPreview.toLowerCase().includes(q)
      );
    });
  }, [currentPage, searchQuery]);

  const countsByPage = useMemo(() => {
    const map: Record<number, number> = {};
    for (let p = 1; p <= 10; p++) map[p] = 0;
    for (const opt of OPTIRIG_OPTIONS) {
      if (selectedSet.has(opt.id)) {
        map[opt.page] = (map[opt.page] || 0) + 1;
      }
    }
    map[3] += state.customAppsToRemove.filter((a) => a.selected).length;
    map[4] += state.customDeleteItems.filter((d) => d.selected).length;
    map[5] += state.customStartupDisable.length;
    if (state.dnsProvider !== 'keep') map[6] += 1;
    return map;
  }, [selectedSet, state.customAppsToRemove, state.customDeleteItems, state.customStartupDisable, state.dnsProvider]);

  const totals = useMemo(() => {
    let ramMb = 0;
    let diskMb = 0;
    let totalCount = 0;
    for (const opt of OPTIRIG_OPTIONS) {
      if (selectedSet.has(opt.id)) {
        totalCount += 1;
        ramMb += opt.ramMb || 0;
        diskMb += opt.diskMb || 0;
      }
    }
    totalCount += state.customAppsToRemove.filter((a) => a.selected).length;
    totalCount += state.customDeleteItems.filter((d) => d.selected).length;
    totalCount += state.customStartupDisable.length;
    if (state.dnsProvider !== 'keep') totalCount += 1;
    return {ramMb, diskMb, totalCount};
  }, [selectedSet, state.customAppsToRemove, state.customDeleteItems, state.customStartupDisable, state.dnsProvider]);

  const toggleOption = (id: string) => {
    const next = new Set(state.selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUpdateState({...state, selectedIds: Array.from(next)});
  };

  const selectPagePreset = (mode: 'recommended' | 'all' | 'none') => {
    const pageIds = OPTIRIG_OPTIONS.filter((o) => o.page === currentPage);
    const next = new Set(state.selectedIds);
    for (const opt of pageIds) {
      if (mode === 'none') {
        next.delete(opt.id);
      } else if (mode === 'all') {
        next.add(opt.id);
      } else if (opt.recommended) {
        next.add(opt.id);
      } else {
        next.delete(opt.id);
      }
    }
    onUpdateState({...state, selectedIds: Array.from(next)});
  };

  const handleActivateExtreme100KeepGraphics = () => {
    // Select ALL extreme optimizations across all 9 pages EXCEPT p8_visual_effects (keeps Windows graphics 100% intact)
    // and p1_defender_realtime (keeps antivirus protection unless user explicitly checks it)
    const excludedIds = new Set(['p8_visual_effects', 'p1_defender_realtime']);
    const extremeIds = OPTIRIG_OPTIONS.filter((o) => !excludedIds.has(o.id)).map((o) => o.id);
    onUpdateState({
      ...state,
      selectedIds: extremeIds,
      dnsProvider: state.dnsProvider === 'keep' ? 'cloudflare' : state.dnsProvider,
      createRestorePoint: true,
    });
    setStatusIsError(false);
    setStatusNote(
      `Modo Extremo 100% marcado (${extremeIds.length} ajustes en las 9 páginas + DNS rápido) manteniendo intacta la gráfica visual de Windows. Tocá "Aplicar OptiRig Completo" en Página 10 o "Aplicar Extremo 100%".`,
    );
  };

  const handleRunExtreme100Direct = () => {
    const script = generateExtreme100PcCmd();
    void runDirectOrDownload(
      script,
      'BoosterFire-Extremo-100-PC.cmd',
      'Descargaste BoosterFire-Extremo-100-PC.cmd: cierra procesos pesados, purga memoria RAM real y optimiza Windows al 100% sin perder la gráfica.',
      '¡Modo Extremo 100% aplicado en Windows! RAM purgada, procesos pesados cerrados y gráfica de Windows intacta.',
    );
  };

  const downloadCmd = (content: string, filename: string, message: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusIsError(false);
    setStatusNote(message);
  };

  const runDirectOrDownload = async (
    script: string,
    filename: string,
    downloadMsg: string,
    directSuccessMsg: string,
  ) => {
    if (isDesktopApp) {
      setIsApplying(true);
      setStatusIsError(false);
      setStatusNote('Aplicando en Windows... Aceptá el aviso de Administrador si aparece.');
      const res = await runPcScriptDirectly(script, true);
      setIsApplying(false);
      setStatusIsError(!res.ok);
      setStatusNote(res.ok ? directSuccessMsg : res.message);
      return;
    }
    downloadCmd(script, filename, downloadMsg);
  };

  const handleApplyAll = () => {
    const script = generateOptiRigApplyCmd(state);
    void runDirectOrDownload(
      script,
      'OptiRig-Aplicar-PC.cmd',
      `Descargaste OptiRig-Aplicar-PC.cmd con ${totals.totalCount} ajustes listos. Hacé doble clic en tu PC y aceptá el permiso de Administrador.`,
      `Listo: se aplicaron ${totals.totalCount} ajustes de OptiRig directamente en tu PC.`,
    );
  };

  const handleApplyCurrentPage = () => {
    const script = generateOptiRigApplyCmd(state, currentPage);
    void runDirectOrDownload(
      script,
      `OptiRig-Pagina-${currentPage}-PC.cmd`,
      `Descargaste OptiRig-Pagina-${currentPage}-PC.cmd solo con los ajustes de la Página ${currentPage}. Hacé doble clic en tu PC para aplicarla.`,
      `Listo: se aplicó la Página ${currentPage} de OptiRig directamente en tu PC.`,
    );
  };

  const handleRestoreAll = () => {
    void runDirectOrDownload(
      generateOptiRigRestoreCmd(),
      'OptiRig-Restaurar-PC.cmd',
      'Descargaste OptiRig-Restaurar-PC.cmd para devolver los servicios, antivirus, energía, red y efectos visuales a los valores originales.',
      'Listo: se restauraron los servicios, antivirus, energía, red y efectos visuales de Windows.',
    );
  };

  const handlePickFolderClick = async () => {
    if (isDesktopApp) {
      const picked = await pickNativePcFolder();
      if (picked) {
        if (isProtectedSystemPath(picked)) {
          setDeleteError('Por seguridad no se permite agregar la raíz del disco ni carpetas críticas de Windows.');
          return;
        }
        const folderName = picked.split(/[\\/]/).filter(Boolean).pop() || 'Carpeta';
        setDeleteKind('carpeta');
        setDeleteLabel(folderName);
        setDeletePath(picked);
        setDeleteError(null);
      }
      return;
    }
    folderPickerRef.current?.click();
  };

  const handlePickFileClick = async () => {
    if (isDesktopApp) {
      const picked = await pickNativePcFile();
      if (picked) {
        if (isProtectedSystemPath(picked)) {
          setDeleteError('Por seguridad no se permite agregar archivos críticos de Windows.');
          return;
        }
        const fileName = picked.split(/[\\/]/).filter(Boolean).pop() || 'Archivo';
        setDeleteKind('archivo');
        setDeleteLabel(fileName);
        setDeletePath(picked);
        setDeleteError(null);
      }
      return;
    }
    filePickerRef.current?.click();
  };

  const handleAddCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customAppName.trim();
    const pkg = customAppPkg.trim() || name;
    if (!name) return;
    onUpdateState({
      ...state,
      customAppsToRemove: [
        ...state.customAppsToRemove,
        {
          id: `capp-${Date.now()}`,
          name,
          packagePattern: pkg,
          selected: true,
        },
      ],
    });
    setCustomAppName('');
    setCustomAppPkg('');
  };

  const handleAddCustomDelete = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPath = deletePath.trim();
    if (!cleanPath) {
      setDeleteError('Escribí la ruta del archivo o carpeta en Windows (ej: C:\\Users\\TuUsuario\\Downloads\\viejo).');
      return;
    }
    if (isProtectedSystemPath(cleanPath)) {
      setDeleteError('Por seguridad no se permite agregar la raíz del disco ni carpetas críticas de Windows.');
      return;
    }
    setDeleteError(null);
    const fallbackLabel = cleanPath.split(/[\\/]/).filter(Boolean).pop() || cleanPath;
    onUpdateState({
      ...state,
      customDeleteItems: [
        ...state.customDeleteItems,
        {
          id: `cdel-${Date.now()}`,
          label: deleteLabel.trim() || fallbackLabel,
          path: cleanPath,
          kind: deleteKind,
          selected: true,
        },
      ],
    });
    setDeleteLabel('');
    setDeletePath('');
  };

  const handleQuickDeletePreset = (label: string, path: string, kind: 'carpeta' | 'archivo') => {
    if (state.customDeleteItems.some((i) => i.path.toLowerCase() === path.toLowerCase())) {
      return;
    }
    onUpdateState({
      ...state,
      customDeleteItems: [
        ...state.customDeleteItems,
        {
          id: `cdel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          path,
          kind,
          selected: true,
        },
      ],
    });
  };

  const handleAddCustomStartup = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customStartupName.trim();
    if (!val) return;
    if (!state.customStartupDisable.includes(val)) {
      onUpdateState({
        ...state,
        customStartupDisable: [...state.customStartupDisable, val],
      });
    }
    setCustomStartupName('');
  };

  return (
    <div className="space-y-6">
      {/* Top KPI summary strip (flat hairline grid, tabular numerals) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden border border-slate-800 bg-slate-800">
        <div className="bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Página activa</p>
          <p className="font-mono-tabular text-xl font-bold text-slate-50 mt-1">
            {currentPage} / 10
          </p>
        </div>
        <div className="bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Ajustes marcados</p>
          <p className="font-mono-tabular text-xl font-bold text-blue-400 mt-1">
            {totals.totalCount}
          </p>
        </div>
        <div className="bg-[#111827] p-4">
          <p className="text-xs text-slate-400">RAM estimada a liberar</p>
          <p className="font-mono-tabular text-xl font-bold text-emerald-400 mt-1">
            +{formatStorage(totals.ramMb)}
          </p>
        </div>
        <div className="bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Espacio en disco a ganar</p>
          <p className="font-mono-tabular text-xl font-bold text-emerald-400 mt-1">
            +{formatStorage(totals.diskMb)}
          </p>
        </div>
      </section>

      {/* 10-page step navigator */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Navegador OptiRig (10 Páginas de optimización PC)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleActivateExtreme100KeepGraphics}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-medium text-amber-200 transition-colors whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Marcar Extremo 100% (Sin perder gráfica)</span>
            </button>
            <button
              type="button"
              onClick={handleRunExtreme100Direct}
              disabled={isApplying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>{isDesktopApp ? 'Purgar RAM + Extremo 100%' : 'Extremo 100% (.cmd)'}</span>
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1));
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-200 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={currentPage >= 10}
              onClick={() => {
                setCurrentPage((p) => Math.min(10, p + 1));
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-200 disabled:opacity-40 whitespace-nowrap"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {OPTIRIG_PAGES.map((p) => {
            const active = p.page === currentPage;
            const count = countsByPage[p.page] || 0;
            return (
              <button
                key={p.page}
                type="button"
                onClick={() => {
                  setCurrentPage(p.page);
                  setSearchQuery('');
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                    : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                }`}
              >
                <span className="truncate">
                  <span className="font-mono-tabular mr-1.5">{p.page}.</span>
                  {p.shortTitle}
                </span>
                {p.page < 10 && count > 0 && (
                  <span className="font-mono-tabular text-[11px] text-emerald-400 shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active page workspace */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {pageMeta.title}
            </h2>
            <p className="text-xs text-slate-400 mt-1">{pageMeta.subtitle}</p>
          </div>

          {currentPage < 10 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => selectPagePreset('recommended')}
                className="px-3 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-200 whitespace-nowrap"
              >
                Recomendados
              </button>
              <button
                type="button"
                onClick={() => selectPagePreset('all')}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                Marcar todo
              </button>
              <button
                type="button"
                onClick={() => selectPagePreset('none')}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-400 hover:text-slate-200 whitespace-nowrap"
              >
                Desmarcar
              </button>
            </div>
          )}
        </div>

        {/* Pages 1..9 options list */}
        {currentPage < 10 ? (
          <div className="p-5 space-y-5">
            {currentPage === 1 && selectedSet.has('p1_defender_realtime') && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Aviso de seguridad: marcaste desactivar el análisis en tiempo real de Windows Defender. Úsalo solo mientras jugás y volvé a activarlo cuando termines con el botón Restaurar.
                </span>
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filtrar opciones en Página ${currentPage}...`}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D15]">
              {pageOptions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No hay opciones que coincidan con "{searchQuery}".
                </div>
              ) : (
                pageOptions.map((opt) => {
                  const checked = selectedSet.has(opt.id);
                  const r = riskLabel(opt.risk);
                  return (
                    <label
                      key={opt.id}
                      className="flex items-start justify-between gap-4 px-4 py-3.5 cursor-pointer hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOption(opt.id)}
                          className="mt-1 h-4 w-4 accent-blue-600 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100">{opt.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                            {opt.detail}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                            <span className={r.className}>{r.text}</span>
                            {opt.ramMb ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular text-emerald-400">
                                  +{opt.ramMb} MB RAM
                                </span>
                              </>
                            ) : null}
                            {opt.diskMb ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular text-emerald-400">
                                  +{formatStorage(opt.diskMb)} disco
                                </span>
                              </>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-slate-500 truncate max-w-full">
                              {opt.commandPreview}
                            </span>
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>

            {/* Page 3 extra: Custom Secondary Apps to Uninstall */}
            {currentPage === 3 && (
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Agregar otra app secundaria para desinstalar
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sumá cualquier app de Windows Store que quieras quitar (ej: Skype, Spotify, Cámara, Alarma).
                  </p>
                </div>

                <form onSubmit={handleAddCustomApp} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={customAppName}
                    onChange={(e) => setCustomAppName(e.target.value)}
                    placeholder="Nombre (ej: Cámara o Notas)"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={customAppPkg}
                    onChange={(e) => setCustomAppPkg(e.target.value)}
                    placeholder="Paquete opcional (ej: WindowsCamera)"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar</span>
                  </button>
                </form>

                {state.customAppsToRemove.length > 0 && (
                  <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D15]">
                    {state.customAppsToRemove.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={app.selected}
                            onChange={() =>
                              onUpdateState({
                                ...state,
                                customAppsToRemove: state.customAppsToRemove.map((a) =>
                                  a.id === app.id ? {...a, selected: !a.selected} : a,
                                ),
                              })
                            }
                            className="h-4 w-4 accent-blue-600 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-100 truncate">
                              {app.name}
                            </p>
                            <p className="text-xs font-mono text-slate-400 truncate">
                              *{app.packagePattern}*
                            </p>
                          </div>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState({
                              ...state,
                              customAppsToRemove: state.customAppsToRemove.filter(
                                (a) => a.id !== app.id,
                              ),
                            })
                          }
                          aria-label="Quitar de la lista"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Page 4 extra: Custom Free Disk Deletion List */}
            {currentPage === 4 && (
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Lista libre para borrar cualquier carpeta o archivo del disco duro
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Agregá cualquier ruta de tu PC que quieras eliminar (carpetas de descargas viejas, juegos borrados, instaladores `.exe` o videos pesados). Las carpetas críticas de Windows están protegidas automáticamente.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={folderPickerRef}
                      type="file"
                      multiple
                      {...({webkitdirectory: '', directory: ''} as Record<string, string>)}
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          const rel = files[0].webkitRelativePath || files[0].name;
                          const rootFolder = rel.split('/')[0] || 'Carpeta';
                          setDeleteKind('carpeta');
                          setDeleteLabel(rootFolder);
                          setDeletePath(`%USERPROFILE%\\Downloads\\${rootFolder}`);
                          setDeleteError(
                            'Ajustá la ruta completa abajo si esta carpeta está en otro disco (ej. D:\\' +
                              rootFolder +
                              ').',
                          );
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <input
                      ref={filePickerRef}
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setDeleteKind('archivo');
                          setDeleteLabel(file.name);
                          setDeletePath(`%USERPROFILE%\\Downloads\\${file.name}`);
                          setDeleteError(
                            'Confirmá la ruta completa del archivo en Windows antes de sumarlo a la lista.',
                          );
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => void handlePickFolderClick()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Elegir carpeta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePickFileClick()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#090D15] hover:border-blue-500 text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Elegir archivo</span>
                    </button>
                  </div>
                </div>

                {/* Quick common disk folders to add to custom deletion list */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400">Accesos rápidos:</span>
                  {[
                    {
                      label: 'Instaladores en Descargas (*.exe / *.msi)',
                      path: '%USERPROFILE%\\Downloads\\*.exe',
                      kind: 'archivo' as const,
                    },
                    {
                      label: 'Videos grabados en Capturas',
                      path: '%USERPROFILE%\\Videos\\Captures',
                      kind: 'carpeta' as const,
                    },
                    {
                      label: 'Archivos viejos de C:\\Windows.old',
                      path: 'C:\\Windows.old',
                      kind: 'carpeta' as const,
                    },
                    {
                      label: 'Carpeta temporal de Roblox / Juegos',
                      path: '%LOCALAPPDATA%\\Temp\\Roblox',
                      kind: 'carpeta' as const,
                    },
                  ].map((preset) => (
                    <button
                      key={preset.path}
                      type="button"
                      onClick={() =>
                        handleQuickDeletePreset(preset.label, preset.path, preset.kind)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#090D15] hover:border-blue-500 text-slate-300 transition-colors"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddCustomDelete} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    value={deleteKind}
                    onChange={(e) => setDeleteKind(e.target.value as 'carpeta' | 'archivo')}
                    aria-label="Tipo de elemento"
                    className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100"
                  >
                    <option value="carpeta">Carpeta</option>
                    <option value="archivo">Archivo</option>
                  </select>
                  <input
                    type="text"
                    value={deleteLabel}
                    onChange={(e) => setDeleteLabel(e.target.value)}
                    placeholder="Nombre (ej: Clips viejos)"
                    className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={deletePath}
                    onChange={(e) => {
                      setDeletePath(e.target.value);
                      setDeleteError(null);
                    }}
                    placeholder="Ruta exacta (ej: D:\Videos\Clips)"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Sumar</span>
                  </button>
                </form>

                {deleteError && (
                  <p className="text-xs text-amber-300">{deleteError}</p>
                )}

                <div className="rounded-lg border border-slate-800 bg-[#090D15] divide-y divide-slate-800">
                  {state.customDeleteItems.length === 0 ? (
                    <div className="p-4 text-xs text-slate-400">
                      Tu lista libre está vacía. Agregá cualquier carpeta o archivo arriba para borrarlo junto con la limpieza de disco.
                    </div>
                  ) : (
                    state.customDeleteItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() =>
                              onUpdateState({
                                ...state,
                                customDeleteItems: state.customDeleteItems.map((d) =>
                                  d.id === item.id ? {...d, selected: !d.selected} : d,
                                ),
                              })
                            }
                            className="h-4 w-4 accent-blue-600 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-100 truncate">
                              {item.label}{' '}
                              <span className="text-slate-500 font-normal">
                                · {item.kind === 'carpeta' ? 'Carpeta' : 'Archivo'}
                              </span>
                            </p>
                            <p className="text-xs font-mono text-slate-400 truncate">
                              {item.path}
                            </p>
                          </div>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState({
                              ...state,
                              customDeleteItems: state.customDeleteItems.filter(
                                (d) => d.id !== item.id,
                              ),
                            })
                          }
                          aria-label="Eliminar de la lista"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Page 5 extra: Custom startup entry */}
            {currentPage === 5 && (
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Quitar otro programa del arranque de Windows
                </h3>
                <form onSubmit={handleAddCustomStartup} className="flex gap-2">
                  <input
                    type="text"
                    value={customStartupName}
                    onChange={(e) => setCustomStartupName(e.target.value)}
                    placeholder="Nombre del programa en Inicio (ej: OperaGX, WallpaperEngine)"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
                  >
                    Sumar
                  </button>
                </form>
                {state.customStartupDisable.length > 0 && (
                  <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D15]">
                    {state.customStartupDisable.map((name) => (
                      <div key={name} className="flex items-center justify-between px-4 py-2.5 text-xs">
                        <span className="font-mono text-slate-200">{name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateState({
                              ...state,
                              customStartupDisable: state.customStartupDisable.filter(
                                (n) => n !== name,
                              ),
                            })
                          }
                          className="text-slate-400 hover:text-rose-400"
                        >
                          Quitar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Page 6 extra: DNS Selector */}
            {currentPage === 6 && (
              <div className="pt-4 border-t border-slate-800 space-y-2.5">
                <label className="block text-xs font-medium text-slate-300">
                  DNS rápido para juegos (menor resolución de ping)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'keep', label: 'Mantener DNS actual', sub: 'Sin cambios'},
                      {id: 'cloudflare', label: 'Cloudflare (1.1.1.1)', sub: 'Más rápido para gaming'},
                      {id: 'google', label: 'Google (8.8.8.8)', sub: 'Estable y confiable'},
                    ] as const
                  ).map((dns) => {
                    const active = state.dnsProvider === dns.id;
                    return (
                      <button
                        key={dns.id}
                        type="button"
                        onClick={() => onUpdateState({...state, dnsProvider: dns.id})}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-blue-600/20 border-blue-500 text-slate-50'
                            : 'bg-[#090D15] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <p className="text-xs font-semibold">{dns.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{dns.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ===================== PÁGINA 10: RESUMEN Y APLICAR ===================== */
          <div className="p-5 space-y-5">
            <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D15]">
              {OPTIRIG_PAGES.slice(0, 9).map((p) => {
                const count = countsByPage[p.page] || 0;
                return (
                  <div
                    key={p.page}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-slate-500 mr-2">
                        Pág. {p.page}
                      </span>
                      <span className="font-medium text-slate-100">{p.shortTitle}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono-tabular ${
                          count > 0 ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {count} {count === 1 ? 'ajuste' : 'ajustes'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p.page)}
                        className="text-blue-400 hover:text-blue-300 font-medium"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <label className="flex items-start justify-between gap-4 p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 cursor-pointer">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    Crear Punto de Restauración de Windows antes de aplicar
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Recomendado: guarda el estado actual de Windows para poder volver atrás en cualquier momento.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.createRestorePoint}
                onChange={(e) =>
                  onUpdateState({...state, createRestorePoint: e.target.checked})
                }
                className="mt-1 h-4 w-4 accent-emerald-600 shrink-0"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestoreAll}
                disabled={isApplying}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {isDesktopApp ? 'Restaurar Windows ahora' : 'Descargar Restaurador (.cmd)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleApplyAll}
                disabled={totals.totalCount === 0 || isApplying}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50"
              >
                {isDesktopApp ? <Zap className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>
                  {isApplying
                    ? 'Aplicando en Windows...'
                    : `Aplicar OptiRig Completo (${totals.totalCount} ajustes)`}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Footer action bar inside card */}
        <div className="px-5 py-4 border-t border-slate-800 bg-[#0D121C] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            {isDesktopApp ? (
              <span>Se aplica directo en Windows desde BoosterFire PC (con permiso de Administrador).</span>
            ) : (
              <span>
                Al abrir el <span className="font-mono text-slate-200">.cmd</span> en tu PC pide permisos de Administrador automáticamente.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentPage < 10 && (
              <button
                type="button"
                onClick={handleApplyCurrentPage}
                disabled={(countsByPage[currentPage] || 0) === 0 || isApplying}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap disabled:opacity-40"
              >
                {isDesktopApp ? <Zap className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>
                  {isApplying ? 'Aplicando...' : `Aplicar solo Página ${currentPage}`}
                </span>
              </button>
            )}

            {currentPage < 10 ? (
              <button
                type="button"
                onClick={() => {
                  setCurrentPage((p) => Math.min(10, p + 1));
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                <span>Siguiente (Página {currentPage + 1})</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#090D15] hover:border-slate-600 text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                Volver a Página 1
              </button>
            )}
          </div>
        </div>
      </section>

      {statusNote && (
        <div
          className={`p-3.5 rounded-lg border text-xs ${
            statusIsError
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {statusNote}
        </div>
      )}
    </div>
  );
}
