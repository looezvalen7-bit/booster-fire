import {DeviceDiagnostics} from '../types/optimizer';

interface NavigatorExtended extends Navigator {
  deviceMemory?: number;
  connection?: {
    effectiveType?: string;
    rtt?: number;
  };
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
  }>;
}

function detectOsLabel(): {os: string; isMobile: boolean} {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) {
    const match = ua.match(/Android\s([0-9.]+)/);
    return {os: match ? `Android ${match[1]}` : 'Android', isMobile: true};
  }
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return {os: 'iOS / iPadOS', isMobile: true};
  }
  if (/Windows NT 10\.0/i.test(ua)) {
    return {os: 'Windows 10 / 11', isMobile: false};
  }
  if (/Windows/i.test(ua)) {
    return {os: 'Windows', isMobile: false};
  }
  if (/Mac OS X/i.test(ua)) {
    return {os: 'macOS', isMobile: false};
  }
  if (/Linux/i.test(ua)) {
    return {os: 'Linux', isMobile: false};
  }
  return {os: 'Dispositivo web', isMobile: false};
}

function detectWebGlGpu(): {vendor: string; renderer: string} {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');

    if (!gl || !('getParameter' in gl)) {
      return {vendor: 'No disponible', renderer: 'WebGL no soportado'};
    }

    const webgl = gl as WebGLRenderingContext;
    const debugInfo = webgl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const vendor = String(webgl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || 'Desconocido');
      const renderer = String(webgl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'GPU estándar');
      return {vendor, renderer};
    }

    return {
      vendor: String(webgl.getParameter(webgl.VENDOR) || 'WebGL'),
      renderer: String(webgl.getParameter(webgl.RENDERER) || 'Renderizador WebGL'),
    };
  } catch {
    return {vendor: 'No accesible', renderer: 'Bloqueado por navegador'};
  }
}

export function measureDisplayRefreshRate(): Promise<number> {
  return new Promise((resolve) => {
    let frames = 0;
    let startTime = 0;

    function tick(now: number) {
      if (startTime === 0) {
        startTime = now;
      }
      frames += 1;
      const elapsed = now - startTime;
      if (elapsed >= 450) {
        const rawHz = (frames / elapsed) * 1000;
        const standardRates = [60, 75, 90, 120, 144, 165, 240];
        const closest = standardRates.reduce((prev, curr) =>
          Math.abs(curr - rawHz) < Math.abs(prev - rawHz) ? curr : prev,
        );
        resolve(Math.abs(closest - rawHz) <= 6 ? closest : Math.round(rawHz));
        return;
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  });
}

export async function collectDeviceDiagnostics(): Promise<DeviceDiagnostics> {
  const nav = navigator as NavigatorExtended;
  const {os, isMobile} = detectOsLabel();
  const gpu = detectWebGlGpu();

  let batteryLevelPct: number | null = null;
  let batteryCharging: boolean | null = null;
  if (typeof nav.getBattery === 'function') {
    try {
      const battery = await nav.getBattery();
      batteryLevelPct = Math.round(battery.level * 100);
      batteryCharging = battery.charging;
    } catch {
      batteryLevelPct = null;
    }
  }

  let storageUsedMb: number | null = null;
  let storageQuotaMb: number | null = null;
  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        storageUsedMb = Math.round((est.usage / (1024 * 1024)) * 10) / 10;
      }
      if (typeof est.quota === 'number') {
        storageQuotaMb = Math.round(est.quota / (1024 * 1024));
      }
    } catch {
      storageUsedMb = null;
    }
  }

  const estimatedRefreshHz = await measureDisplayRefreshRate();

  return {
    detectedOs: os,
    isMobileBrowser: isMobile,
    cpuCores: typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null,
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    gpuVendor: gpu.vendor,
    gpuRenderer: gpu.renderer,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    pixelRatio: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    estimatedRefreshHz,
    batteryLevelPct,
    batteryCharging,
    networkType: nav.connection?.effectiveType ? nav.connection.effectiveType.toUpperCase() : null,
    networkRttMs: typeof nav.connection?.rtt === 'number' ? nav.connection.rtt : null,
    storageUsedMb,
    storageQuotaMb,
  };
}
