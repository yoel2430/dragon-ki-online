import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Ocurrió un error al conectar con los datos del personaje.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'No tienes permisos para acceder a estos datos. Verifica tu sesión e intenta de nuevo.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Se alcanzó el límite diario gratuito de Firebase Firestore. Intenta nuevamente mañana.';
      }

      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#0b101b] p-6 text-white">
          <div className="w-full max-w-[440px] rounded-2xl border border-amber-400/35 bg-slate-950/95 p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-amber-300">
              Dragon Ki Online
            </h1>
            <p className="mt-3 text-sm text-slate-300">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-sm font-bold text-slate-950 hover:brightness-110"
            >
              Recargar Juego
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
