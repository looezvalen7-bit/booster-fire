import {useState} from 'react';
import {Download, Laptop, Smartphone, X} from 'lucide-react';
import {BackgroundProcessItem, SystemTweaks} from '../types/optimizer';
import {
  generateNativeWindowsAppCmd,
  generateWindowsInstallerCmd,
} from '../utils/scriptGenerator';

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
  onOpenMobileSection: () => void;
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
  onOpenMobileSection,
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
    const content = generateWindowsInstallerCmd({
      tweaks: tweaks.pc,
      processes,
      cleanupAuthorized,
    });
    downloadCmd(
      content,
      'BoosterFire-Instalador-PC.cmd',
      'Descargaste BoosterFire-Instalador-PC.cmd. Abrilo UNA SOLA VEZ: instala BoosterFire.exe en tu PC, crea el icono en el Escritorio y Menú Inicio, y ya se abre sin CMD.',
    );
  };

  const handleDownloadPortablePcApp = () => {
    const content = generateNativeWindowsAppCmd({
      tweaks: tweaks.pc,
      processes,
      cleanupAuthorized,
    });
    downloadCmd(
      content,
      'BoosterFire-Portable-PC.cmd',
      'Descargaste la versión portable BoosterFire-Portable-PC.cmd.',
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
              Instalar BoosterFire 100% en tu PC o Móvil
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              El instalador compila <span className="font-mono text-slate-300">BoosterFire.exe</span> en Windows para abrirla directo desde el Escritorio sin CMD.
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
            {/* Full Windows .exe Installer */}
            <div className="rounded-xl border border-emerald-500/30 bg-[#090D15] p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-100">
                  <Laptop className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h3 className="font-display text-sm font-semibold">
                    Instalar en PC (.exe real)
                  </h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ejecutás el instalador una vez y compila <span className="font-mono text-slate-300">BoosterFire.exe</span> en tu computadora, crea acceso directo en Escritorio y Menú Inicio, y se abre directo como programa normal sin CMD ni navegador.
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleInstallExeOnPc}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Instalar BoosterFire.exe en PC</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPortablePcApp}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
                >
                  Solo abrir portable (sin instalar)
                </button>
              </div>
            </div>

            {/* Mobile Native Reality + Shizuku / APK info */}
            <div className="rounded-xl border border-slate-800 bg-[#090D15] p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-100">
                  <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
                  <h3 className="font-display text-sm font-semibold">
                    App para Móvil (Android .apk)
                  </h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Para un <span className="font-mono text-slate-300">.apk</span> binario hay que compilar en Android Studio / Capacitor (esta web no compila archivos <span className="font-mono text-slate-300">.apk</span>). En Android podés aplicar todos los ajustes sin Root hoy mismo con <span className="text-slate-200 font-medium">Shizuku</span>.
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
