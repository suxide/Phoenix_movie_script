import React from 'react';
import { Outlet } from 'react-router-dom';
import AppProvider from '../providers/AppProvider';
import ThemeToggle from '../components/ThemeToggle';

const Layout: React.FC = () => {
  return (
    <AppProvider>
      <div className="min-h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-gray-100">
        {/* Professional Film Software Header */}
        <header className="w-full border-b border-gray-200 dark:border-zinc-800/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl sticky top-0 z-50 shadow-lg dark:shadow-2xl dark:shadow-black/20">
          <div className="max-w-full px-6 py-3">
            <div className="flex items-center justify-between">
              {/* Left: Branding */}
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
                      Agentic Studio
                    </h1>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 -mt-0.5">Story Production Suite</p>
                  </div>
                </div>
                
                {/* Divider */}
                <div className="h-8 w-px bg-gray-300 dark:bg-zinc-800"></div>
                
                {/* Version Badge */}
                <div className="px-2.5 py-1 bg-gray-100 dark:bg-zinc-800/50 rounded text-xs text-gray-600 dark:text-zinc-400 font-medium border border-gray-300 dark:border-zinc-700/50">
                  v1.0
                </div>
              </div>

              {/* Right: Theme Toggle */}
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="w-full min-h-[calc(100vh-57px)] bg-gray-50 dark:bg-zinc-950">
          <Outlet />
        </main>

        {/* Status Bar */}
        <footer className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-zinc-900/95 border-t border-gray-200 dark:border-zinc-800/50 backdrop-blur-xl z-40">
          <div className="max-w-full px-6 py-2 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-4 text-gray-600 dark:text-zinc-500">
              <div className="flex items-center space-x-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <span>Ready</span>
              </div>
              <div className="h-3 w-px bg-gray-300 dark:bg-zinc-800"></div>
              <span>AI Engine: Active</span>
            </div>
            <div className="text-gray-500 dark:text-zinc-600">
              &copy; 2025 Agentic Studio
            </div>
          </div>
        </footer>
      </div>
    </AppProvider>
  );
};

export default Layout;
