import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FFFFFF] p-6 text-[#111111]">
          <div className="w-full max-w-md rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-6">
            <h1 className="text-lg font-bold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-2 font-serif text-sm leading-relaxed text-[#555555]">
              The page encountered an unexpected error. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-sm bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E87A1E]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
