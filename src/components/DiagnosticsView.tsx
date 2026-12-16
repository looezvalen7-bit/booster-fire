import {useEffect, useRef, useState} from 'react';
import {Play, RefreshCw, Square} from 'lucide-react';
import {BenchmarkResult, DeviceDiagnostics} from '../types/optimizer';

interface DiagnosticsViewProps {
  diagnostics: DeviceDiagnostics | null;
  loadingDiagnostics: boolean;
  onRefreshDiagnostics: () => void;
  benchmarkHistory: BenchmarkResult[];
  onSaveBenchmark: (result: BenchmarkResult) => void;
}

export function DiagnosticsView({
  diagnostics,
  loadingDiagnostics,
  onRefreshDiagnostics,
  benchmarkHistory,
  onSaveBenchmark,
}: DiagnosticsViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [renderScale, setRenderScale] = useState<number>(100);
  const [particleLoad, setParticleLoad] = useState<'baja' | 'media' | 'alta'>('media');
  const [running, setRunning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [liveFps, setLiveFps] = useState<number | null>(null);
  const [liveFrameMs, setLiveFrameMs] = useState<number | null>(null);

  const stopBenchmark = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setRunning(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startBenchmark = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    stopBenchmark();
    setRunning(true);
    setProgressPct(0);

    const baseW = 720;
    const baseH = 260;
    const scaleFactor = renderScale / 100;
    canvas.width = Math.max(180, Math.round(baseW * scaleFactor));
    canvas.height = Math.max(90, Math.round(baseH * scaleFactor));

    const count = particleLoad === 'baja' ? 350 : particleLoad === 'media' ? 1200 : 2800;
    const particles = Array.from({length: count}, (_, i) => ({
      x: (i * 37) % canvas.width,
      y: (i * 73) % canvas.height,
      vx: ((i % 9) - 4) * 0.8 + 0.35,
      vy: ((i % 7) - 3) * 0.8 + 0.25,
      size: ((i % 3) + 1.5) * scaleFactor,
    }));

    const durationMs = 8000;
    const startTime = performance.now();
    let lastTime = startTime;
    let lastUiUpdate = startTime;
    const frameTimes: number[] = [];

    const renderFrame = (now: number) => {
      const dt = Math.max(0.5, now - lastTime);
      lastTime = now;
      frameTimes.push(dt);

      const elapsed = now - startTime;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));

      ctx.fillStyle = '#090D15';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      const step = Math.max(16, Math.round(32 * scaleFactor));
      ctx.beginPath();
      for (let gx = 0; gx < canvas.width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, canvas.height);
      }
      for (let gy = 0; gy < canvas.height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(canvas.width, gy);
      }
      ctx.stroke();

      // Update & draw particles + short connections for realistic GPU/CPU fillrate load
      ctx.fillStyle = '#3B82F6';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      if (particleLoad !== 'baja') {
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.beginPath();
        const limit = Math.min(particles.length, 240);
        for (let i = 0; i < limit - 1; i += 2) {
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[i + 1].x, particles[i + 1].y);
        }
        ctx.stroke();
      }

      if (now - lastUiUpdate >= 180) {
        const recent = frameTimes.slice(-12);
        const avgDt = recent.reduce((a, b) => a + b, 0) / recent.length;
        setLiveFps(Math.round(1000 / avgDt));
        setLiveFrameMs(Math.round(avgDt * 10) / 10);
        setProgressPct(pct);
        lastUiUpdate = now;
      }

      if (elapsed < durationMs) {
        rafRef.current = requestAnimationFrame(renderFrame);
      } else {
        setRunning(false);
        setProgressPct(100);
        rafRef.current = null;

        const validFrames = frameTimes.slice(3); // ignore initial warmup frames
        if (validFrames.length > 0) {
          const avgDt = validFrames.reduce((a, b) => a + b, 0) / validFrames.length;
          const sortedSlowest = [...validFrames].sort((a, b) => b - a);
          const maxDt = sortedSlowest[0];
          const onePercentIdx = Math.max(0, Math.floor(sortedSlowest.length * 0.01));
          const onePercentDt = sortedSlowest[onePercentIdx];

          const result: BenchmarkResult = {
            timestamp: new Date().toLocaleTimeString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            renderScale,
            particleLoad,
            avgFps: Math.round(1000 / avgDt),
            minFps: Math.round(1000 / maxDt),
            onePercentLowFps: Math.round(1000 / onePercentDt),
            avgFrameTimeMs: Math.round(avgDt * 10) / 10,
            framesRendered: validFrames.length,
          };

          setLiveFps(result.avgFps);
          setLiveFrameMs(result.avgFrameTimeMs);
          onSaveBenchmark(result);
        }
      }
    };

    rafRef.current = requestAnimationFrame(renderFrame);
  };

  const hardwareRows = diagnostics
    ? [
        {label: 'Sistema detectado', value: diagnostics.detectedOs},
        {
          label: 'Núcleos de CPU',
          value: diagnostics.cpuCores !== null ? `${diagnostics.cpuCores} hilos lógicos` : 'No expuesto',
        },
        {
          label: 'Memoria RAM aproximada',
          value:
            diagnostics.deviceMemoryGb !== null
              ? `${diagnostics.deviceMemoryGb} GB`
              : 'Restringido por navegador',
        },
        {label: 'GPU / Renderizador WebGL', value: diagnostics.gpuRenderer},
        {
          label: 'Pantalla y escala',
          value: `${diagnostics.screenWidth} × ${diagnostics.screenHeight} (DPR ${diagnostics.pixelRatio}x)`,
        },
        {
          label: 'Frecuencia de refresco',
          value:
            diagnostics.estimatedRefreshHz !== null
              ? `${diagnostics.estimatedRefreshHz} Hz medidos`
              : 'Midendo...',
        },
        {
          label: 'Batería',
          value:
            diagnostics.batteryLevelPct !== null
              ? `${diagnostics.batteryLevelPct}% · ${diagnostics.batteryCharging ? 'Cargando' : 'En uso'}`
              : 'No disponible en este navegador',
        },
        {
          label: 'Red y latencia estimada',
          value:
            diagnostics.networkType !== null
              ? `${diagnostics.networkType}${diagnostics.networkRttMs !== null ? ` · ${diagnostics.networkRttMs} ms RTT` : ''}`
              : 'Información no expuesta',
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-800 bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Hardware detectado en este dispositivo
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Lectura directa mediante APIs del navegador (WebGL, pantalla, CPU y almacenamiento).
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshDiagnostics}
            disabled={loadingDiagnostics}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-sm font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingDiagnostics ? 'animate-spin' : ''}`} />
            <span>Volver a medir</span>
          </button>
        </div>

        {loadingDiagnostics && !diagnostics ? (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({length: 6}).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-800/40 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-800/70">
            {hardwareRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-5 py-3.5 bg-[#111827]"
              >
                <span className="text-sm text-slate-400">{row.label}</span>
                <span className="font-mono-tabular text-sm font-medium text-slate-100 sm:text-right break-words max-w-md">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Prueba de FPS y escala de resolución en vivo
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Comprobá en tiempo real cuántos cuadros por segundo gana tu dispositivo al bajar la escala interna.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!running ? (
              <button
                type="button"
                onClick={startBenchmark}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                <span>Iniciar prueba (8s)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopBenchmark}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4" />
                <span>Detener</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#090D15]">
              <canvas
                ref={canvasRef}
                width={720}
                height={260}
                className="w-full h-56 block"
                style={{imageRendering: renderScale < 100 ? 'pixelated' : 'auto'}}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-slate-400">FPS actuales: </span>
                  <span className="font-mono-tabular font-semibold text-slate-100">
                    {liveFps !== null ? liveFps : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Frame time: </span>
                  <span className="font-mono-tabular font-semibold text-slate-100">
                    {liveFrameMs !== null ? `${liveFrameMs} ms` : '—'}
                  </span>
                </div>
              </div>
              <span className="font-mono-tabular text-xs text-slate-400">
                Progreso: {progressPct}%
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-medium text-slate-200">Escala de renderizado</span>
                <span className="font-mono-tabular text-slate-300">{renderScale}%</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[100, 75, 50].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={running}
                    onClick={() => setRenderScale(val)}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap disabled:opacity-50 ${
                      renderScale === val
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {val}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-200 mb-2">Carga de partículas</p>
              <div className="grid grid-cols-3 gap-2">
                {(['baja', 'media', 'alta'] as const).map((load) => (
                  <button
                    key={load}
                    type="button"
                    disabled={running}
                    onClick={() => setParticleLoad(load)}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border capitalize transition-colors whitespace-nowrap disabled:opacity-50 ${
                      particleLoad === load
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {load}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <p className="text-xs font-medium text-slate-400 mb-2.5">
                Últimas mediciones guardadas
              </p>
              {benchmarkHistory.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Ejecutá una prueba para comparar el rendimiento entre 100%, 75% y 50% de escala.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg overflow-hidden">
                  {benchmarkHistory.slice(0, 4).map((item, idx) => (
                    <div
                      key={`${item.timestamp}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 text-xs bg-[#090D15]"
                    >
                      <span className="text-slate-400">
                        {item.renderScale}% · carga {item.particleLoad}
                      </span>
                      <span className="font-mono-tabular font-medium text-slate-100">
                        {item.avgFps} FPS (1% low: {item.onePercentLowFps})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
