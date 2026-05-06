import React from "react";
import { User } from "../types";
import { UserRoleLabel } from "../types";

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  user,
  onLogout,
  theme,
  onToggleTheme,
  children,
}) => {
  return (
    <div className="h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
      <div className="h-1 bg-carbone-teal w-full shrink-0 relative z-50"></div>

      <header className="bg-white dark:bg-carbone-charcoal text-carbone-charcoal dark:text-white shrink-0 h-16 flex items-center relative z-40 border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-full px-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex flex-col">
              <span className="text-2xl font-black italic tracking-tighter leading-none">
                Carbone
              </span>
              <span className="text-[7px] font-black text-carbone-teal uppercase tracking-[0.5em] mt-1 pl-0.5">
                Costa Rica
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl bg-zinc-100 dark:bg-white/5 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 active:scale-90 transition-all"
            >
              {theme === "dark" ? (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                  />
                </svg>
              )}
            </button>

            {user && (
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="text-right border-r border-zinc-200 dark:border-white/10 pr-3 hidden sm:block">
                  <p className="text-[10px] font-black uppercase leading-none italic">
                    {user.name.split(" ")[0]}
                  </p>
                  <p className="text-[7px] text-carbone-teal font-black uppercase tracking-widest mt-0.5">
                    {UserRoleLabel[user.role]}
                  </p>
                </div>
                <button
                  onClick={onLogout}
                  className="bg-zinc-100 dark:bg-white/5 hover:bg-carbone-red hover:text-white text-zinc-500 p-2 rounded-xl transition-all active:scale-90 border border-zinc-200 dark:border-zinc-800"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 flex flex-col h-full overflow-hidden">
          {children}
        </div>
      </main>

      <footer className="bg-white dark:bg-carbone-charcoal h-8 shrink-0 flex items-center px-4 border-t border-zinc-200 dark:border-zinc-800 relative z-40">
        <div className="w-full flex justify-between items-center opacity-30">
          <p className="text-[7px] text-carbone-charcoal dark:text-white uppercase tracking-[0.4em] font-black">
            Logística 2025
          </p>
          <p className="text-[7px] text-carbone-charcoal dark:text-white uppercase tracking-[0.2em] font-black">
            Carbone CR
          </p>
        </div>
      </footer>
    </div>
  );
};
