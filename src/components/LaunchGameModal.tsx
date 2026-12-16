import {useMemo, useRef, useState} from 'react';
import {Check, Copy, Download, ExternalLink, FolderOpen, Play, X} from 'lucide-react';
import {scanGameFolderFiles} from '../data/knownExecutables';
import {
  BackgroundProcessItem,
  CleanupTarget,
  GameProfile,
  SystemTweaks,
} from '../types/optimizer';
import {
  buildGameLaunchArgs,
  generateOneClickGameLauncher,
} from '../utils/scriptGenerator';
import {
  applyMobileTweaksViaShizuku,
  getShizukuStatus,
  launchAndroidPackage,
  requestShizukuAuthorization,
} from '../utils/shizukuBridge';

interface LaunchGameModalProps {
  game: GameProfile | null;
  tweaks: SystemTweaks;
  processes: BackgroundProcessItem[];
  cleanups: CleanupTarget[];
  cleanupAuthorized: boolean;
  onUpdateGameSource: (
    gameId: string,
    patch: {
      identifier?: string;
      folderName?: string;
      relativeExePath?: string;
      executablePath?: string;
    },
  ) => void;
  onClose: () => void;
}

interface DirectoryHandleLike {
  name: string;
  getFileHandle: (
    name: string,
    options?: {create?: boolean},
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

export function LaunchGameModal({
  game,
  tweaks,
  processes,
  cleanups,
  cleanupAuthorized,
  onUpdateGameSource,
  onClose,
}: LaunchGameModalProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [launchedNotice, setLaunchedNotice] = useState<string | null>(null);

  const launcher = useMemo(() => {
    if (!game) return null;
    return generateOneClickGameLauncher({
      game,
      tweaks,
      processes,
      cleanups,
      cleanupAuthorized,
    });
  }, [game, tweaks, processes, cleanups, cleanupAuthorized]);

  if (!game || !launcher) return null;

  const launchArgs = buildGameLaunchArgs(game);
  const ramToFreeMb = game.settings.freeRamOnLaunch
    ? processes
        .filter((p) => p.platform === game.platform && p.selected)
        .reduce((sum, p) => sum + p.estimatedRamMb, 0)
    : 0;

  const quickRunCommand =
    game.platform === 'pc'
      ? `cmd /c start "" ${game.settings.processPriority === 'alta' ? '/high' : ''} "${game.executablePath?.trim() || game.identifier}" ${launchArgs}`
      : `adb shell cmd game set --mode ${game.settings.preset === 'battery' ? 'battery' : game.settings.preset === 'balanced' ? 'standard' : 'performance'} --downscale ${(game.settings.renderScale / 100).toFixed(2)} ${game.identifier} && adb shell monkey -p ${game.identifier} 1`;

  const androidIntentHref = `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${game.identifier};end`;

  const handleDownloadLauncher = () => {
    const blob = new Blob([launcher.content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = launcher.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setLaunchedNotice(
      game.platform === 'pc'
        ? game.folderName
          ? `Descargaste ${launcher.fileName}. Guardalo dentro de tu carpeta "${game.folderName}" y hacé doble clic para abrir ${game.name} directo con los gráficos integrados.`
          : `Descargaste ${launcher.fileName}. Hacé doble clic sobre el archivo para aplicar los ajustes gráficos y abrir ${game.name}.`
        : `Descargaste ${launcher.fileName}. Ejecutalo con ADB o Shizuku para aplicar la resolución y abrir ${game.name}.`,
    );
  };

  const handleSaveDirectlyToFolder = async () => {
    const win = window as unknown as {
      showDirectoryPicker?: (opts?: {mode?: string}) => Promise<DirectoryHandleLike>;
    };

    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await win.showDirectoryPicker({mode: 'readwrite'});
        const fileHandle = await dirHandle.getFileHandle(launcher.fileName, {create: true});
        const writable = await fileHandle.createWritable();
        await writable.write(launcher.content);
        await writable.close();
        onUpdateGameSource(game.id, {folderName: dirHandle.name});
        setLaunchedNotice(
          `Listo: se guardó ${launcher.fileName} directo en tu carpeta "${dirHandle.name}". Abrilo desde ahí con doble clic para lanzar ${game.name}.`,
        );
        return;
      } catch {
        // If user cancelled or iframe blocks showDirectoryPicker, fall back to webkitdirectory picker
      }
    }

    folderInputRef.current?.click();
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(quickRunCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleApplyAndLaunchMobile = async () => {
    try {
      const status = await getShizukuStatus();
      if (!status.nativeAvailable) {
        const launched = await launchAndroidPackage(game.identifier);
        if (!launched) {
          setLaunchedNotice('Abrí la app BoosterFire (.apk) en tu celular para optimizar y abrir directo con Shizuku.');
        }
        return;
      }
      if (!status.running) {
        setLaunchedNotice('Shizuku no está iniciado. Abrí Shizuku e iniciá el servicio primero.');
        return;
      }
      if (!status.authorized) {
        const auth = await requestShizukuAuthorization();
        if (!auth.authorized && !auth.granted) {
          setLaunchedNotice('Autorizá BoosterFire en Shizuku para aplicar los ajustes al juego.');
          return;
        }
      }
      await applyMobileTweaksViaShizuku({
        tweaks: tweaks.mobile,
        processes,
        cleanups,
        cleanupAuthorized,
        linkedGame: game,
      });
      setLaunchedNotice(`Listo: ajustes aplicados con Shizuku y abriendo ${game.name}.`);
    } catch (err) {
      setLaunchedNotice(
        err instanceof Error ? err.message : 'No se pudo aplicar con Shizuku.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-[#111827] shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Play className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2
              id="launch-modal-title"
              className="font-display text-base font-semibold text-slate-100"
            >
              Abrir {game.name} con ajustes integrados
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-lg overflow-hidden border border-slate-800 bg-slate-800">
            <div className="p-3 bg-[#090D15]">
              <span className="text-xs text-slate-400 block">Resolución</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-100">
                {game.settings.resolutionWidth}×{game.settings.resolutionHeight}
              </span>
            </div>
            <div className="p-3 bg-[#090D15]">
              <span className="text-xs text-slate-400 block">Escala 3D</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-100">
                {game.settings.renderScale}%
              </span>
            </div>
            <div className="p-3 bg-[#090D15]">
              <span className="text-xs text-slate-400 block">Límite FPS</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-100">
                {game.settings.fpsLimit === 0 ? 'Ilimitado' : `${game.settings.fpsLimit} FPS`}
              </span>
            </div>
            <div className="p-3 bg-[#090D15]">
              <span className="text-xs text-slate-400 block">RAM a liberar</span>
              <span className="font-mono-tabular text-sm font-semibold text-emerald-400">
                {ramToFreeMb} MB
              </span>
            </div>
          </div>

          {game.platform === 'pc' && (
            <div className="rounded-lg border border-slate-800 bg-[#090D15] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200">
                    {game.folderName
                      ? `Carpeta seleccionada: ${game.folderName}`
                      : 'Seleccioná la carpeta donde está el juego'}
                  </p>
                  <p className="text-xs font-mono text-slate-400 truncate mt-0.5">
                    {game.relativeExePath || game.identifier}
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
                      onUpdateGameSource(game.id, {
                        folderName: scan.folderName,
                        identifier: scan.bestCandidate?.fileName || game.identifier,
                        relativeExePath: scan.bestCandidate?.relativePath,
                      });
                      setLaunchedNotice(
                        scan.bestCandidate
                          ? `Carpeta "${scan.folderName}" detectada con ${scan.bestCandidate.relativePath}. Descargá el lanzador y abrilo desde esa carpeta.`
                          : `Carpeta "${scan.folderName}" seleccionada.`,
                      );
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={handleSaveDirectlyToFolder}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>{game.folderName ? 'Cambiar carpeta' : 'Elegir carpeta'}</span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="launch-exe-path"
                  className="block text-xs text-slate-400 mb-1"
                >
                  O pegá la ruta de la carpeta de Windows (opcional, ej. D:\Juegos\{game.name})
                </label>
                <input
                  id="launch-exe-path"
                  type="text"
                  value={game.executablePath || ''}
                  onChange={(e) => onUpdateGameSource(game.id, {executablePath: e.target.value})}
                  placeholder={`Ej: C:\\Juegos\\${game.name}`}
                  className="w-full px-3 py-1.5 rounded-md bg-[#111827] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-800 bg-[#090D15] p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-200">
                Parámetros gráficos integrados
              </span>
              <span className="text-slate-400">
                API: {game.settings.graphicsApi.toUpperCase()} · Texturas {game.settings.textures} · Sombras {game.settings.shadows}
              </span>
            </div>
            <p className="font-mono text-slate-300 break-all bg-[#111827] px-2.5 py-2 rounded border border-slate-800">
              {launchArgs}
            </p>
          </div>

          {launchedNotice && (
            <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200 leading-relaxed">
              {launchedNotice}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            {game.platform === 'pc' ? (
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                {copiedCmd ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedCmd ? 'Comando copiado' : 'Copiar comando (Win + R)'}</span>
              </button>
            ) : (
              <a
                href={androidIntentHref}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Solo abrir juego</span>
              </a>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {game.platform === 'pc' ? (
                <button
                  type="button"
                  onClick={handleDownloadLauncher}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar lanzador (.bat)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyAndLaunchMobile}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>Aplicar y Abrir con Shizuku</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
