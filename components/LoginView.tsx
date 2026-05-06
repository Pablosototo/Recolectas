import React, { useState } from "react";
import { User } from "../types";
import { login } from "../src/services/authApi";
import { loginRequest } from "../src/services/authService";

interface LoginViewProps {
  onLogin: (user: User) => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);
  setLoading(true);

  try {
    const response = await loginRequest(username, password);

    // 👇 ESTO ES LO NUEVO
    localStorage.setItem("token", response.token);
    localStorage.setItem("user", JSON.stringify(response.user));

    onLogin(response.user);

  } catch (err) {
    setError("Usuario o contraseña incorrectos");
    setLoading(false);
  }
};

  return (
    <div className="min-h-full flex items-center justify-center py-12 px-4 relative overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-carbone-teal/5 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-carbone-red/5 rounded-full blur-[120px]"></div>

      <div className="max-w-md w-full space-y-8 bg-white dark:bg-zinc-900 p-10 rounded-[3.5rem] shadow-2xl relative z-10 border border-zinc-200 dark:border-zinc-800 border-t-8 border-t-carbone-teal animate-in fade-in zoom-in duration-500">
        <div className="text-center">
          <div className="inline-flex flex-col items-center mb-8">
            <span className="text-5xl font-black italic tracking-tighter text-carbone-charcoal dark:text-white border-b-8 border-carbone-red leading-[0.8] pb-1">
              Carbone
            </span>
            <span className="text-[11px] font-black text-carbone-teal uppercase tracking-[0.6em] mt-3 pl-1">
              Costa Rica
            </span>
          </div>
          <h2 className="text-lg font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-tighter italic">
            Portal Logístico
          </h2>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-carbone-red/10 border border-carbone-red/20 p-4 rounded-2xl animate-in shake duration-300">
              <p className="text-[10px] font-black text-carbone-red uppercase tracking-wider text-center italic">
                {error}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div className="group">
              <label className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.3em] ml-4 mb-2 block italic">
                Nombre de Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-carbone-teal transition-colors">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <input
                  required
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ingresa tu usuario..."
                  className="block w-full pl-12 pr-4 py-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-xs font-black text-carbone-charcoal dark:text-white placeholder-zinc-300 dark:placeholder-zinc-700 outline-none focus:ring-4 focus:ring-carbone-teal/5 focus:border-carbone-teal transition-all shadow-inner"
                />
              </div>
            </div>

            <div className="group">
              <label className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.3em] ml-4 mb-2 block italic">
                Contraseña de Acceso
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-carbone-teal transition-colors">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-12 pr-12 py-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-xs font-black text-carbone-charcoal dark:text-white placeholder-zinc-300 dark:placeholder-zinc-700 outline-none focus:ring-4 focus:ring-carbone-teal/5 focus:border-carbone-teal transition-all shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-zinc-400 hover:text-carbone-teal transition-colors"
                >
                  {showPassword ? (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.882 9.882L5.146 5.147m13.708 13.708L14.122 14.12"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`group relative w-full flex justify-center py-5 px-4 border-b-8 border-teal-800 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] text-carbone-charcoal bg-carbone-teal hover:bg-carbone-teal shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 overflow-hidden`}
          >
            {loading ? (
              <svg
                className="animate-spin h-5 w-5 text-carbone-charcoal"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : (
              <span className="relative z-10">Autenticar Acceso</span>
            )}
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          </button>
        </form>

        <div className="pt-8 border-t border-zinc-100 dark:border-zinc-800 text-center space-y-2">
          <p className="text-[8px] text-zinc-400 dark:text-zinc-600 font-bold uppercase tracking-widest leading-relaxed">
            Este sistema es para uso exclusivo de personal autorizado de Carbone
            Costa Rica.
          </p>
          <div className="flex justify-center gap-4">
            <span className="text-[7px] font-black text-carbone-teal uppercase italic">
              Soporte IT: ext 404
            </span>
            <span className="text-[7px] font-black text-carbone-teal uppercase italic">
              v.2.5.0-2025
            </span>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-20 hover:opacity-100 transition-opacity">
        <p className="text-[7px] font-black text-zinc-400 uppercase tracking-widest text-center">
          Credenciales Demo: admin / admin
        </p>
      </div>
    </div>
  );
};

export default LoginView;
