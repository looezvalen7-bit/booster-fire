import {useMemo, useRef, useState} from 'react';
import {FolderOpen, Play, Plus, RotateCcw, Search, Trash2, Upload} from 'lucide-react';
import {buildPresetSettings} from '../data/defaultGames';
import {parseExecutableFile, scanGameFolderFiles} from '../data/knownExecutables';
import {
  GameProfile,
  GameSettings,
  GraphicQuality,
  OptimizationPreset,
} from '../types/optimizer';

interface GamesViewProps {
  games: GameProfile[];
  selectedGameId: string;
  onSelectGame: (id: string) => void;
  onUpdateGameSettings: (gameId: string, settings: GameSettings) => void;
  onUpdateGameSource: (
    gameId: string,
    patch: {
      identifier?: string;
      folderName?: string;
      relativeExePath?: string;
      executablePath?: string;
    },
  ) => void;
  onDeleteGame: (gameId: string) => void;
  onOpenAddModal: () => void;
  onLaunchGame: (game: GameProfile) => void;
}

const PC_RESOLUTIONS = [
  {label: '3840 × 2160 (4K UHD)', w: 3840, h: 2160},
  {label: '2560 × 1440 (2K QHD)', w: 2560, h: 1440},
  {label: '1920 × 1080 (Full HD)', w: 1920, h: 1080},
  {label: '1600 × 900 (HD+)', w: 1600, h: 900},
  {label: '1366 × 768 (Laptop HD)', w: 1366, h: 768},
  {label: '1280 × 720 (HD)', w: 1280, h: 720},
  {label: '1280 × 960 (4:3 Estirada)', w: 1280, h: 960},
  {label: '1152 × 648 (Media-Baja)', w: 1152, h: 648},
  {label: '1024 × 576 (16:9 Baja)', w: 1024, h: 576},
  {label: '960 × 540 (qHD Ligera)', w: 960, h: 540},
  {label: '854 × 480 (480p FPS)', w: 854, h: 480},
  {label: '800 × 600 (SVGA Baja)', w: 800, h: 600},
  {label: '640 × 480 (VGA Muy Baja)', w: 640, h: 480},
  {label: '640 × 360 (360p Extrema)', w: 640, h: 360},
  {label: '512 × 384 (Ultra Baja)', w: 512, h: 384},
];

const MOBILE_RESOLUTIONS = [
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

export function GamesView({
  games,
  selectedGameId,
  onSelectGame,
  onUpdateGameSettings,
  onUpdateGameSource,
  onDeleteGame,
  onOpenAddModal,
  onLaunchGame,
}: GamesViewProps) {
  const execInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [localFilter, setLocalFilter] = useState<'all' | 'pc' | 'mobile'>('all');

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      const matchPlatform = localFilter === 'all' || g.platform === localFilter;
      const matchSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        g.identifier.toLowerCase().includes(q);
      return matchPlatform && matchSearch;
    });
  }, [games, localFilter, searchQuery]);

  const activeGame =
    games.find((g) => g.id === selectedGameId) || filteredGames[0] || games[0] || null;

  const updateField = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    if (!activeGame) return;
    onUpdateGameSettings(activeGame.id, {
      ...activeGame.settings,
      preset: 'custom',
      [key]: value,
    });
  };

  const applyPreset = (preset: Exclude<OptimizationPreset, 'custom'>) => {
    if (!activeGame) return;
    onUpdateGameSettings(activeGame.id, buildPresetSettings(activeGame.platform, preset));
  };

  const resOptions = activeGame?.platform === 'pc' ? PC_RESOLUTIONS : MOBILE_RESOLUTIONS;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Biblioteca de juegos
            </h2>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar juego o paquete..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#090D15] border border-slate-800">
            {(
              [
                {id: 'all', label: 'Todos'},
                {id: 'pc', label: 'PC'},
                {id: 'mobile', label: 'Móvil'},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLocalFilter(tab.id)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  localFilter === tab.id
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-800/80 max-h-[540px] overflow-y-auto">
          {filteredGames.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-sm text-slate-400">
                {games.length === 0
                  ? 'Todavía no agregaste juegos.'
                  : 'No encontramos juegos con ese filtro.'}
              </p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                Agregar juego
              </button>
            </div>
          ) : (
            filteredGames.map((game) => {
              const isSelected = activeGame?.id === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    isSelected ? 'bg-blue-600/15' : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-slate-100 truncate">{game.name}</span>
                    <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                      {game.settings.fpsLimit === 0 ? 'Max FPS' : `${game.settings.fpsLimit} FPS`}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 truncate">
                    <span>{game.platform === 'pc' ? 'PC Windows' : 'Mobile Android'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{game.settings.renderScale}% escala</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{game.genre}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-8">
        {!activeGame ? (
          <div className="rounded-xl border border-slate-800 bg-[#111827] p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              Tu biblioteca está limpia (0 juegos precargados).
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Agregá únicamente los juegos que quieras eligiendo su carpeta o archivo, o usá directamente los ajustes generales en Optimizar PC y Optimizar Celular.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white"
            >
              Agregar mi primer juego
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-[#111827]">
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 border-b border-slate-800">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  {activeGame.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeGame.platform === 'pc' ? 'PC (Windows)' : 'Mobile (Android)'} ·{' '}
                  <span className="font-mono">{activeGame.identifier}</span> · {activeGame.engine}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLaunchGame(activeGame)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Abrir juego</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('balanced')}
                  title="Restaurar perfil balanceado"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar</span>
                </button>
                {activeGame.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteGame(activeGame.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 space-y-6">
              <div className="space-y-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-200">
                      {activeGame.folderName
                        ? `Carpeta vinculada: ${activeGame.folderName}`
                        : 'Carpeta o ejecutable del juego'}
                    </p>
                    <p className="text-xs font-mono text-slate-400 truncate mt-0.5">
                      {activeGame.relativeExePath || activeGame.identifier}
                    </p>
                  </div>

                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    {...({webkitdirectory: '', directory: ''} as Record<string, string>)}
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        const scan = scanGameFolderFiles(files);
                        onUpdateGameSource(activeGame.id, {
                          folderName: scan.folderName,
                          identifier: scan.bestCandidate?.fileName || activeGame.identifier,
                          relativeExePath: scan.bestCandidate?.relativePath,
                        });
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <input
                    ref={execInputRef}
                    type="file"
                    accept=".exe,.lnk,.bat,.apk"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const parsed = parseExecutableFile(file.name);
                        onUpdateGameSource(activeGame.id, {
                          identifier: parsed.identifier,
                          relativeExePath: undefined,
                        });
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Elegir carpeta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => execInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Elegir archivo</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70">
                  <div>
                    <label
                      htmlFor="edit-game-identifier"
                      className="block text-xs text-slate-400 mb-1"
                    >
                      {activeGame.platform === 'pc'
                        ? 'Ejecutable (.exe)'
                        : 'Paquete Android / APK'}
                    </label>
                    <input
                      id="edit-game-identifier"
                      type="text"
                      value={activeGame.identifier}
                      onChange={(e) =>
                        onUpdateGameSource(activeGame.id, {identifier: e.target.value})
                      }
                      className="w-full px-3 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  {activeGame.platform === 'pc' && (
                    <div>
                      <label
                        htmlFor="edit-game-folder-path"
                        className="block text-xs text-slate-400 mb-1"
                      >
                        Ruta de carpeta (opcional, ej. D:\Juegos\GTA V)
                      </label>
                      <input
                        id="edit-game-folder-path"
                        type="text"
                        value={activeGame.executablePath || ''}
                        onChange={(e) =>
                          onUpdateGameSource(activeGame.id, {executablePath: e.target.value})
                        }
                        placeholder="Opcional si guardás el lanzador en la carpeta"
                        className="w-full px-3 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-400 mb-2">Perfil rápido de juego</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      {id: 'competitive', label: 'FPS Máximos'},
                      {id: 'balanced', label: 'Balanceado'},
                      {id: 'battery', label: 'Ahorro / Térmico'},
                      {id: 'custom', label: 'Personalizado'},
                    ] as const
                  ).map((p) => {
                    const active = activeGame.settings.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (p.id !== 'custom') applyPreset(p.id);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-800/80">
                <div className="space-y-2.5">
                  <label className="block text-sm font-medium text-slate-200">
                    Resolución del juego (presets o personalizada)
                  </label>
                  <select
                    value={
                      resOptions.some(
                        (o) =>
                          o.w === activeGame.settings.resolutionWidth &&
                          o.h === activeGame.settings.resolutionHeight,
                      )
                        ? `${activeGame.settings.resolutionWidth}x${activeGame.settings.resolutionHeight}`
                        : 'custom'
                    }
                    onChange={(e) => {
                      if (e.target.value === 'custom') return;
                      const [w, h] = e.target.value.split('x').map(Number);
                      onUpdateGameSettings(activeGame.id, {
                        ...activeGame.settings,
                        preset: 'custom',
                        resolutionWidth: w,
                        resolutionHeight: h,
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    {resOptions.map((opt) => (
                      <option key={opt.label} value={`${opt.w}x${opt.h}`}>
                        {opt.label}
                      </option>
                    ))}
                    <option value="custom">
                      Personalizada ({activeGame.settings.resolutionWidth} ×{' '}
                      {activeGame.settings.resolutionHeight})
                    </option>
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="custom-res-w"
                        className="block text-xs text-slate-400 mb-1"
                      >
                        Personalizar Ancho (px)
                      </label>
                      <input
                        id="custom-res-w"
                        type="number"
                        min={200}
                        max={3840}
                        step={10}
                        value={activeGame.settings.resolutionWidth}
                        onChange={(e) =>
                          updateField(
                            'resolutionWidth',
                            Math.max(200, Number(e.target.value) || 200),
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-res-h"
                        className="block text-xs text-slate-400 mb-1"
                      >
                        Personalizar Alto (px)
                      </label>
                      <input
                        id="custom-res-h"
                        type="number"
                        min={240}
                        max={4320}
                        step={10}
                        value={activeGame.settings.resolutionHeight}
                        onChange={(e) =>
                          updateField(
                            'resolutionHeight',
                            Math.max(240, Number(e.target.value) || 240),
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="game-render-scale" className="font-medium text-slate-200">
                      Escala de renderizado 3D
                    </label>
                    <span className="font-mono-tabular text-slate-300">
                      {activeGame.settings.renderScale}%
                    </span>
                  </div>
                  <input
                    id="game-render-scale"
                    type="range"
                    min={25}
                    max={100}
                    step={5}
                    value={activeGame.settings.renderScale}
                    onChange={(e) => updateField('renderScale', Number(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>25% (Extrema)</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Límite de FPS
                  </label>
                  <select
                    value={activeGame.settings.fpsLimit}
                    onChange={(e) => updateField('fpsLimit', Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                    <option value={90}>90 FPS</option>
                    <option value={120}>120 FPS</option>
                    <option value={144}>144 FPS</option>
                    <option value={240}>240 FPS</option>
                    <option value={0}>Ilimitado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    API Gráfica
                  </label>
                  <select
                    value={activeGame.settings.graphicsApi}
                    onChange={(e) =>
                      updateField(
                        'graphicsApi',
                        e.target.value as GameSettings['graphicsApi'],
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="auto">Automática</option>
                    {activeGame.platform === 'pc' ? (
                      <>
                        <option value="dx11">DirectX 11 (Estable)</option>
                        <option value="dx12">DirectX 12</option>
                        <option value="vulkan">Vulkan</option>
                        <option value="opengl">OpenGL</option>
                      </>
                    ) : (
                      <>
                        <option value="vulkan">Vulkan (Menor consumo)</option>
                        <option value="opengl">OpenGL ES 3.2</option>
                      </>
                    )}
                  </select>
                </div>

                {activeGame.platform === 'mobile' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      Densidad DPI táctil
                    </label>
                    <select
                      value={activeGame.settings.dpiOverride || 400}
                      onChange={(e) => updateField('dpiOverride', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value={320}>320 DPI (Texto grande)</option>
                      <option value={360}>360 DPI (Ligero)</option>
                      <option value={400}>400 DPI (Estándar)</option>
                      <option value={460}>460 DPI (Alta precisión)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      Antialiasing
                    </label>
                    <select
                      value={activeGame.settings.antialiasing}
                      onChange={(e) =>
                        updateField(
                          'antialiasing',
                          e.target.value as GameSettings['antialiasing'],
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="desactivado">Desactivado (Máx. FPS)</option>
                      <option value="fxaa">FXAA (Ligero)</option>
                      <option value="taa">TAA</option>
                      <option value="msaa2x">MSAA 2x</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
                {(
                  [
                    {key: 'textures', label: 'Texturas'},
                    {key: 'viewDistance', label: 'Distancia visión'},
                    {key: 'effects', label: 'Efectos / Partículas'},
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      {item.label}
                    </label>
                    <select
                      value={activeGame.settings[item.key]}
                      onChange={(e) =>
                        updateField(item.key, e.target.value as GraphicQuality)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 capitalize focus:outline-none focus:border-blue-500"
                    >
                      <option value="baja">Baja</option>
                      <option value="media">Media</option>
                      <option value="alta">Alta</option>
                    </select>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Sombras
                  </label>
                  <select
                    value={activeGame.settings.shadows}
                    onChange={(e) =>
                      updateField('shadows', e.target.value as GameSettings['shadows'])
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 capitalize focus:outline-none focus:border-blue-500"
                  >
                    <option value="desactivadas">Desactivadas</option>
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800/80">
                {(
                  [
                    {
                      key: 'lowLatencyMode',
                      title: 'Modo baja latencia (Reflex / Frame pacing)',
                      desc: 'Reduce la cola de frames entre CPU y GPU.',
                    },
                    {
                      key: 'freeRamOnLaunch',
                      title: 'Liberar RAM al iniciar juego',
                      desc: 'Suspende procesos seleccionados antes de abrir este título.',
                    },
                    {
                      key: 'cleanTempOnLaunch',
                      title: 'Limpiar temporales al iniciar',
                      desc: 'Ejecuta limpieza de caché si diste permiso en Sistema.',
                    },
                    {
                      key: 'vsync',
                      title: 'Sincronización vertical (VSync)',
                      desc: 'Evita cortes en pantalla a cambio de algo más de latencia.',
                    },
                  ] as const
                ).map((toggle) => {
                  const checked = activeGame.settings[toggle.key];
                  return (
                    <label
                      key={toggle.key}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-slate-800 bg-[#090D15] cursor-pointer hover:border-slate-700 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-100">{toggle.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{toggle.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => updateField(toggle.key, e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-blue-600 shrink-0"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
                <p className="text-xs text-slate-400">
                  Los cambios se guardan automáticamente y se integran al abrir el juego.
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchGame(activeGame)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>Abrir {activeGame.name}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
