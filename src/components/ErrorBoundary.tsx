import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Marketplace ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F5F6] flex items-center justify-center p-6">
          <div className="bg-white border border-gray-200 rounded-md max-w-md w-full p-6 text-center shadow-sm">
            <h2 className="text-lg font-bold text-[#1A202C] mb-2">Something went wrong</h2>
            <p className="text-sm text-gray-600 mb-4 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#F85606] hover:bg-[#E04A00] text-white text-sm font-semibold rounded-md transition-colors"
            >
              Reload Marketplace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
