import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { STORAGE_KEYS, storageAdapter } from '../utils/storage';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Error captured cleanly by boundary UI without exposing raw stack traces
  }

  private handleReload = (): void => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false });
    }
  };

  private handleResetDraft = (): void => {
    for (const key of Object.values(STORAGE_KEYS)) {
      storageAdapter.removeItem(key);
    }
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false });
    }
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] w-full items-center justify-center bg-[#F8F6F1] px-4 py-10 text-[#111915]">
          <div className="w-full max-w-md rounded-2xl border border-[#E3DCCB] bg-[#FFFEFB] p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-800">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-editorial text-2xl font-semibold text-[#0C261F]">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#555A53]">
              Maaf, halaman mengalami kendala tak terduga saat memuat data undangan. Silakan muat
              ulang halaman atau atur ulang draf lokal Anda.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0C261F] px-4 py-2.5 text-xs font-semibold text-[#F8F6F1] transition-colors hover:bg-[#14392E]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Muat Ulang Halaman</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetDraft}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D8CEB8] bg-white px-4 py-2.5 text-xs font-semibold text-[#111915] transition-colors hover:bg-[#F4F0E6]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Reset Draf Lokal</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
