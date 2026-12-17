import {Activity, Download, Gamepad2, Laptop, Layers, Smartphone} from 'lucide-react';
import {NavSection} from '../types/optimizer';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  gamesCount: number;
  estimatedRamSavedMb: number;
  cleanupAuthorized: boolean;
  isAppInstalled: boolean;
  onOpenInstallApp: () => void;
}

const NAV_ITEMS: {id: NavSection; label: string; icon: typeof Laptop}[] = [
  {id: 'pc', label: 'Optimizar PC', icon: Laptop},
  {id: 'optirig', label: 'OptiRig (10 págs)', icon: Layers},
  {id: 'mobile', label: 'Optimizar Celular', icon: Smartphone},
  {id: 'games', label: 'Mis juegos', icon: Gamepad2},
  {id: 'diagnostics', label: 'Diagnóstico y FPS', icon: Activity},
];

export function Sidebar({
  activeSection,
  onSelectSection,
  gamesCount,
  estimatedRamSavedMb,
  cleanupAuthorized,
  isAppInstalled,
  onOpenInstallApp,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-800/90 bg-[#0D121C]">
      <div className="px-5 py-4 border-b border-slate-800/90 flex items-center gap-2.5">
        <img src="./icon.svg" alt="" className="w-7 h-7 rounded-md shrink-0" />
        <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
          BoosterFire
        </span>
      </div>

      <nav className="flex-1 p-3 space-y-1" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'games' && gamesCount > 0 && (
                <span className="font-mono-tabular text-xs text-slate-400">
                  {gamesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/90 space-y-3 text-xs">
        {!isAppInstalled && (
          <button
            type="button"
            onClick={onOpenInstallApp}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-blue-500/40 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Instalar App (PC / Móvil)</span>
          </button>
        )}
        <div className="flex items-center justify-between">
          <span className="text-slate-400">RAM a liberar</span>
          <span className="font-mono-tabular font-medium text-slate-100">
            {estimatedRamSavedMb} MB
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Permiso limpieza</span>
          <span
            className={`font-medium ${
              cleanupAuthorized ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {cleanupAuthorized ? 'Autorizado' : 'Pendiente'}
          </span>
        </div>
      </div>
    </aside>
  );
}
