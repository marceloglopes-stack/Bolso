import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { clearDailyDigest } from '../utils/notifications';
import { removeStoredState } from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error captured to show recovery UI instead of a blank screen.
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    removeStoredState();
    clearDailyDigest();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-[24px] p-6 shadow-bolso flex flex-col items-center text-center gap-4">
          <span className="w-12 h-12 rounded-2xl bg-error-container text-on-error-container inline-flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </span>

          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-2xl font-semibold text-on-surface">
              Algo deu errado
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              O Bolso encontrou um erro inesperado ao abrir seus dados. Você pode recarregar a
              página ou restaurar a base de exemplo.
            </p>
          </div>

          <div className="w-full flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Recarregar aplicativo
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="w-full py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restaurar base de exemplo</span>
            </button>
          </div>
        </div>
      </main>
    );
  }
}
