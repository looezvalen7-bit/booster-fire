import {useMemo, useRef, useState} from 'react';
import {FolderOpen, Upload, X} from 'lucide-react';
import {buildPresetSettings} from '../data/defaultGames';
import {
  FolderExecutableCandidate,
  KNOWN_GAME_EXECUTABLES,
  KnownGameShortcut,
  parseExecutableFile,
  scanGameFolderFiles,
} from '../data/knownExecutables';
import {GameProfile, OptimizationPreset, Platform} from '../types/optimizer';

interface AddGameModalProps {
  isOpen: boolean;
  defaultPlatform: Platform;
  onClose: () => void;
  onAddGame: (game: GameProfile) => void;
}

export function AddGameModal({
  isOpen,
  defaultPlatform,
  onClose,
  onAddGame,
}: AddGameModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<Platform>(defaultPlatform);
  const [identifier, setIdentifier] = useState('');
  const [folderName, setFolderName] = useState<string | undefined>(undefined);
  const [relativeExePath, setRelativeExePath] = useState<string | undefined>(undefined);
  const [folderCandidates, setFolderCandidates] = useState<FolderExecutableCandidate[]>([]);
  const [genre, setGenre] = useState('Acción / Shooter');
  const [preset, setPreset] = useState<Exclude<OptimizationPreset, 'custom'>>('competitive');
  const [dragOver, setDragOver] = useState(false);
  const [pickedFileLabel, setPickedFileLabel] = useState<string | null>(null);
  const [error, setError] = useState('');

  const matchingSuggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    const pool = KNOWN_GAME_EXECUTABLES.filter((item) => item.platform === platform);
    if (!q) return pool.slice(0, 5);
    return pool
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.identifier.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [name, platform]);

  if (!isOpen) return null;

  const handleFilePicked = (file: File | undefined) => {
    if (!file) return;
    const parsed = parseExecutableFile(file.name);
    setPlatform(parsed.platform);
    setIdentifier(parsed.identifier);
    setFolderName(undefined);
    setRelativeExePath(undefined);
    setFolderCandidates([]);
    if (!name.trim()) {
      setName(parsed.suggestedName);
    }
    setPickedFileLabel(file.name);
    if (error) setError('');
  };

  const handleFolderPicked = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const scan = scanGameFolderFiles(files);
    setFolderName(scan.folderName);
    setFolderCandidates(scan.candidates);
    if (scan.bestCandidate) {
      setPlatform(scan.bestCandidate.platform);
      setIdentifier(scan.bestCandidate.fileName);
      setRelativeExePath(scan.bestCandidate.relativePath);
      setPickedFileLabel(`${scan.folderName}\\${scan.bestCandidate.relativePath}`);
    } else {
      setPickedFileLabel(`Carpeta: ${scan.folderName} (sin .exe/.apk detectado)`);
    }
    if (!name.trim()) {
      setName(scan.suggestedGameName);
    }
    if (error) setError('');
  };

  const applyShortcut = (shortcut: KnownGameShortcut) => {
    setName(shortcut.name);
    setPlatform(shortcut.platform);
    setIdentifier(shortcut.identifier);
    setGenre(shortcut.genre);
    setFolderName(undefined);
    setRelativeExePath(undefined);
    setFolderCandidates([]);
    setPickedFileLabel(null);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Ingresá el nombre del juego o elegí su carpeta.');
      return;
    }

    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 18);

    const fallbackId =
      platform === 'pc' ? `${slug || 'juego'}.exe` : `com.juego.${slug || 'app'}`;

    const newGame: GameProfile = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      platform,
      genre: genre.trim() || 'Personalizado',
      identifier: identifier.trim() || fallbackId,
      folderName,
      relativeExePath,
      engine: 'Personalizado',
      isCustom: true,
      settings: buildPresetSettings(platform, preset),
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onAddGame(newGame);
    setName('');
    setIdentifier('');
    setFolderName(undefined);
    setRelativeExePath(undefined);
    setFolderCandidates([]);
    setPickedFileLabel(null);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-game-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#111827] shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h2 id="add-game-title" className="font-display text-base font-semibold text-slate-100">
            Agregar juego a tu biblioteca
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFilePicked(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-lg border border-dashed p-3.5 transition-colors space-y-3 ${
              dragOver
                ? 'border-blue-400 bg-blue-600/15'
                : 'border-slate-700 bg-[#090D15] hover:border-slate-600'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-slate-200">
                {pickedFileLabel
                  ? `Detectado: ${pickedFileLabel}`
                  : 'Elegí la carpeta del juego y lo detectamos al instante'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {pickedFileLabel
                  ? 'Carpeta, nombre y ejecutable cargados automáticamente.'
                  : 'Seleccioná la carpeta donde está instalado tu juego o un archivo .exe / .apk.'}
              </p>
            </div>

            <input
              ref={folderInputRef}
              type="file"
              multiple
              {...({webkitdirectory: '', directory: ''} as Record<string, string>)}
              onChange={(e) => {
                handleFolderPicked(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".exe,.lnk,.bat,.apk"
              onChange={(e) => {
                handleFilePicked(e.target.files?.[0]);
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
                <span>Elegir carpeta del juego</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Elegir archivo (.exe / .apk)</span>
              </button>
            </div>

            {folderCandidates.length > 1 && (
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Ejecutables encontrados en la carpeta ({folderCandidates.length}):
                </label>
                <select
                  value={relativeExePath || ''}
                  onChange={(e) => {
                    const chosen = folderCandidates.find((c) => c.relativePath === e.target.value);
                    if (chosen) {
                      setIdentifier(chosen.fileName);
                      setRelativeExePath(chosen.relativePath);
                      setPickedFileLabel(`${folderName}\\${chosen.relativePath}`);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {folderCandidates.map((cand) => (
                    <option key={cand.relativePath} value={cand.relativePath}>
                      {cand.relativePath}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-200 mb-1.5">Plataforma</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPlatform('pc')}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                  platform === 'pc'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                PC (Windows)
              </button>
              <button
                type="button"
                onClick={() => setPlatform('mobile')}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                  platform === 'mobile'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Mobile (Android)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="game-name" className="block text-sm font-medium text-slate-200 mb-1.5">
              Nombre del juego
            </label>
            <input
              id="game-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ej: GTA V, Roblox, Warzone, Brawl Stars"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}

            {matchingSuggestions.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-slate-400 mb-1.5">
                  Completado rápido (clic para rellenar ejecutable):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchingSuggestions.map((item) => (
                    <button
                      key={item.identifier}
                      type="button"
                      onClick={() => applyShortcut(item)}
                      className="px-2.5 py-1 rounded-md border border-slate-800 bg-[#090D15] hover:border-blue-500/60 hover:text-blue-300 text-xs text-slate-300 transition-colors"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="game-identifier"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                {platform === 'pc' ? 'Ejecutable (.exe)' : 'Nombre de paquete'}
              </label>
              <input
                id="game-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={platform === 'pc' ? 'ej: game.exe' : 'ej: com.empresa.juego'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="game-genre" className="block text-sm font-medium text-slate-200 mb-1.5">
                Género
              </label>
              <input
                id="game-genre"
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Ej: Shooter, RPG, Mundo abierto"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-200 mb-1.5">
              Perfil inicial de optimización
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'competitive', label: 'FPS Máximos'},
                  {id: 'balanced', label: 'Balanceado'},
                  {id: 'battery', label: 'Bajo consumo'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    preset === item.id
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
            >
              Guardar juego
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
