import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Wallet } from 'lucide-react';
import {
  FIELD_INPUT_CLASS,
  FIELD_INPUT_TRAILING_ICON_CLASS,
} from '../components/FormPrimitives';
import type { UserProfile } from '../types/bolso';

interface AuthScreenProps {
  user: UserProfile;
  onEnter: (payload: { name?: string; email?: string }) => void;
}

export function AuthScreen({ user, onEnter }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onEnter({
      name: mode === 'signup' && name.trim() ? name.trim() : undefined,
      email: email.trim() || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-[430px] lg:max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Brand & Welcome Column */}
        <header className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary text-on-primary inline-flex items-center justify-center shadow-bolso-primary">
              <Wallet className="w-6 h-6" aria-hidden="true" />
            </div>
            <span className="font-headline text-2xl font-bold text-on-surface tracking-tight">
              Bolso
            </span>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <h1 className="font-display text-[32px] lg:text-[42px] font-bold text-on-surface leading-[1.12] tracking-tight text-balance">
              Seu dinheiro sob controle.
            </h1>
            <p className="text-sm lg:text-base text-on-surface-variant leading-relaxed max-w-md">
              Acompanhe saldo, limites semanais e faturas em um só lugar, sem complicação.
            </p>
          </div>
        </header>

        {/* Auth Card */}
        <main className="flex flex-col gap-5">
          <section
            aria-label="Acesso à conta"
            className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
          >
            {/* Mode Toggle */}
            <div
              className="grid grid-cols-2 gap-1 bg-surface-container-low p-1 rounded-full"
              role="group"
              aria-label="Modo de acesso"
            >
              <button
                type="button"
                aria-pressed={mode === 'login'}
                onClick={() => setMode('login')}
                className={`py-2 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                aria-pressed={mode === 'signup'}
                onClick={() => setMode('signup')}
                className={`py-2 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Criar conta
              </button>
            </div>

            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-name" className="text-xs font-semibold text-on-surface">
                    Seu nome
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Marina Silva"
                    className={FIELD_INPUT_CLASS}
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-xs font-semibold text-on-surface">
                  E-mail
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className={FIELD_INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-on-surface">
                    Senha
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => onEnter({})}
                      className="text-xs font-medium text-primary hover:underline cursor-pointer"
                    >
                      Entrar direto
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    className={FIELD_INPUT_TRAILING_ICON_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPw}
                    className="absolute right-2 w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low inline-flex items-center justify-center cursor-pointer"
                  >
                    {showPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.99] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <span>{mode === 'signup' ? 'Criar conta local' : 'Entrar no Bolso'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-surface-container" />
              <span className="text-xs font-medium text-on-surface-variant">ou</span>
              <div className="h-px flex-1 bg-surface-container" />
            </div>

            <button
              type="button"
              onClick={() => onEnter({})}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span>Continuar sem conta (salvo neste navegador)</span>
            </button>
          </section>

          <footer className="flex items-center justify-center gap-1.5 text-on-surface-variant text-xs">
            <Lock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>Dados salvos localmente no seu dispositivo</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
