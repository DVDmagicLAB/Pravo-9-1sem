/**
 * © 2026 ПравоДіагностика 9: Екстернат (dvdaydenko@gmail.com). Усі права захищено.
 */

import React from 'react';
import { describeFirestoreError } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: describeFirestoreError(error),
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F7FB] dark:bg-[#0E1116]">
          <div className="max-w-lg w-full bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
              Виникла несподівана помилка
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
              {this.state.message}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors"
              >
                Оновити сторінку
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors"
              >
                Спробувати продовжити
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
