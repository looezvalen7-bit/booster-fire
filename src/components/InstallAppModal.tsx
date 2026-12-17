import {useState} from 'react';
import {Download, Laptop, Layers, Smartphone, X} from 'lucide-react';
import {BackgroundProcessItem, OptiRigState, SystemTweaks} from '../types/optimizer';
import {generateWindowsExeV2InstallerCmd} from '../utils/pcExeInstallerGenerator';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onNativeInstall: () => Promise<boolean>;
  tweaks: SystemTweaks;
  processes: BackgroundProcessItem[];
  cleanupAuthorized: boolean;
  optirigState: OptiRigState;
  onOpenMobileSection: () => void;
  onOpenOptiRigSection: () => void;
}

export function InstallAppModal({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onNativeInstall,
  tweaks,
  processes,
  cleanupAuthorized,
  optirigState,
  onOpenMobileSection,
  onOpenOptiRigSection,
}: InstallAppModalProps) {
  const [statusNote, setStatusNote] = useState<string | null>(null);

  if (!isOpen) return null;

  const downloadCmd = (content: string, filename: string, note: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusNote(note);
  };

  const handleInstallExeOnPc = () => {
    const content = generateWindowsExeV2InstallerCmd({
      tweaks: tweaks.pc,
      processes,
      cleanupAuthorized,
      optirig: optirigState,
    });
    downloadCmd(
      content,
      'BoosterFire-Instalador-PC-v2.cmd',
      'Descargaste el instalador único de BoosterFire + OptiRig. Abrilo UNA SOLA VEZ: instala BoosterFire.exe con ambos juntos en la misma ventana y crea el icono en el Escritorio.',
    );
  };

  const handleDownloadPortablePcApp = () => {
    const content = generateWindowsExeV2InstallerCmd({
      tweaks: tweaks.pc,
      processes,
      cleanupAuthorized,
      optirig: optirigState,
      portableOnly: true,
    });
    downloadCmd(
      content,
      'BoosterFire-Portable-PC.cmd',
      'Descargaste BoosterFire-Portable-PC.cmd con BoosterFire + OptiRig (10 páginas) + Modo Extremo 100% listo para abrir sin instalar.',
    );
  };

  const handleNativeWebInstall = async () => {
    const accepted = await onNativeInstall();
    if (accepted) {
      setStatusNote('BoosterFire se instaló como acceso directo en tu dispositivo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-[#111827] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2
              id="install-app-title"
              className="font-display text-base font-semibold text-slate-100"
            >
              Descargar BoosterFire para PC o Móvil
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Versión PC v2 actualizada con <span className="text-slate-200 font-medium">OptiRig (10 páginas)</span>, resoluciones bajas/personalizadas y lista libre de disco.
            </p>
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

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Unified Windows .exe App (BoosterFire + OptiRig) */}
            <div className="rounded-xl border border-emerald-500/35 bg-[#090D15] p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-100">
                  <Laptop className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h3 className="font-display text-sm font-semibold">
                    BoosterFire + OptiRig en una sola app (.exe)
                  </h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Un único programa <span className="font-mono text-slate-300">BoosterFire.exe</span> para Windows que ya incluye <span className="text-slate-200 font-medium">BoosterFire</span> (resolución, FPS, RAM, juegos) y <span className="text-slate-200 font-medium">OptiRig (10 páginas)</span> juntos en la misma ventana. También se compila como un solo <span className="font-mono text-slate-300">BoosterFire-PC.exe</span> en GitHub Actions.
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleInstallExeOnPc}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar BoosterFire + OptiRig (.exe)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPortablePcApp}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
                >
                  Solo abrir portable (sin instalar)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenOptiRigSection();
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Configurar OptiRig (10 páginas) antes de descargar</span>
                </button>
              </div>
            </div>

            {/* Mobile Android APK + Shizuku */}
            <div className="rounded-xl border border-slate-800 bg-[#090D15] p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-100">
                  <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
                  <h3 className="font-display text-sm font-semibold">
                    App para Móvil (Android .apk)
                  </h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  El <span className="font-mono text-slate-300">.apk</span> de Android se compila automáticamente en GitHub Actions con integración nativa de <span className="text-slate-200 font-medium">Shizuku</span> para aplicar todos los ajustes directo desde la app sin Root.
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onOpenMobileSection();
                    onClose();
                  }}
                  className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  Ir a Optimizar Celular (Shizuku)
                </button>
                {isInstallable && !isInstalled && (
                  <button
                    type="button"
                    onClick={handleNativeWebInstall}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
                  >
                    Crear acceso directo en pantalla
                  </button>
                )}
                {isIOS && !isInstalled && (
                  <p className="text-xs text-slate-500">
                    En iOS Safari podés usar Compartir → Agregar a inicio.
                  </p>
                )}
              </div>
            </div>
          </div>

          {statusNote && (
            <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200">
              {statusNote}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
