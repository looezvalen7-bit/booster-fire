export interface DesktopRunResult {
  ok: boolean;
  message: string;
  output?: string;
}

interface BoosterFireDesktopBridge {
  isDesktop: boolean;
  platform?: string;
  runCmd: (script: string, requireAdmin?: boolean) => Promise<DesktopRunResult>;
  pickFolder: () => Promise<string | null>;
  pickFile: () => Promise<string | null>;
}

declare global {
  interface Window {
    BoosterFireDesktop?: BoosterFireDesktopBridge;
  }
}

export function isNativePcDesktopApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.BoosterFireDesktop?.isDesktop);
}

export async function runPcScriptDirectly(
  script: string,
  requireAdmin = true,
): Promise<DesktopRunResult> {
  if (!window.BoosterFireDesktop) {
    return {
      ok: false,
      message: 'Esta función directa solo está disponible dentro de BoosterFire-PC.exe.',
    };
  }
  try {
    return await window.BoosterFireDesktop.runCmd(script, requireAdmin);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Error ejecutando comandos en Windows.',
    };
  }
}

export async function pickNativePcFolder(): Promise<string | null> {
  if (!window.BoosterFireDesktop) return null;
  try {
    return await window.BoosterFireDesktop.pickFolder();
  } catch {
    return null;
  }
}

export async function pickNativePcFile(): Promise<string | null> {
  if (!window.BoosterFireDesktop) return null;
  try {
    return await window.BoosterFireDesktop.pickFile();
  } catch {
    return null;
  }
}
