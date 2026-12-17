import {Component, ErrorInfo, ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {isNativeAndroidApk} from './utils/shizukuBridge';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al iniciar BoosterFire.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BoosterFire render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0B0F17] text-slate-100 p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-800 bg-[#111827] p-5 space-y-3">
            <h1 className="text-base font-bold text-slate-50">
              BoosterFire tuvo un problema al cargar
            </h1>
            <p className="text-xs text-slate-300 font-mono break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-medium text-white"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  );
  (window as unknown as {__BOOSTERFIRE_MOUNTED__?: boolean}).__BOOSTERFIRE_MOUNTED__ = true;
}

if (!isNativeAndroidApk()) {
  try {
    registerSW({immediate: true});
  } catch {
    // Ignore SW registration failures in restricted WebViews
  }
}
