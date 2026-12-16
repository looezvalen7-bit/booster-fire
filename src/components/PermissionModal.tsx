import {ShieldAlert, X} from 'lucide-react';
import {CleanupTarget} from '../types/optimizer';

interface PermissionModalProps {
  isOpen: boolean;
  selectedTargets: CleanupTarget[];
  onCancel: () => void;
  onConfirm: () => void;
}

export function PermissionModal({
  isOpen,
  selectedTargets,
  onCancel,
  onConfirm,
}: PermissionModalProps) {
  if (!isOpen) return null;

  const totalMb = selectedTargets.reduce((sum, item) => sum + item.estimatedSizeMb, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#111827] shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <h2
              id="permission-modal-title"
              className="font-display text-base font-semibold text-slate-100"
            >
              Confirmar permiso de limpieza de datos
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-300 leading-relaxed">
            Por seguridad, BoosterFire nunca incluye comandos de borrado sin tu autorización explícita.
            Al confirmar, se habilitarán únicamente las siguientes rutas temporales (estimado{' '}
            <span className="font-mono-tabular font-semibold text-slate-100">{totalMb} MB</span>) en
            los scripts exportados y en la limpieza del navegador:
          </p>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D15]">
            {selectedTargets.map((item) => (
              <div key={item.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-100">{item.title}</p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{item.targetPath}</p>
                </div>
                <span className="font-mono-tabular text-xs text-slate-300 shrink-0">
                  {item.estimatedSizeMb} MB
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-400">
            No se eliminarán partidas guardadas, fotos personales, contraseñas ni carpetas del
            usuario fuera de cachés y temporales.
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition-colors"
            >
              Autorizar limpieza
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
