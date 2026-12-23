import { Building2, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth-store.ts';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);
  const accessDenied = useAuthStore((state) => state.accessDenied);
  const login = useAuthStore((state) => state.login);
  const clearError = useAuthStore((state) => state.clearError);

  if (status === 'authenticated') return <Navigate to="/overview" replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await login({ email: email.trim(), password });
  };

  const message = accessDenied ?? error?.message;

  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8F5] px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-[#DDE3DD] bg-white p-6 shadow-sm sm:p-8" aria-labelledby="login-heading">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-lg bg-[#183A2D] text-white">
            <Building2 size={20} strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div>
            <div className="text-lg font-semibold text-[#17211D]">Dwello</div>
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#68736D]">Admin</div>
          </div>
        </div>

        <h1 id="login-heading" className="mt-8 text-2xl font-semibold tracking-tight text-[#17211D]">
          Sign in to the dashboard
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#68736D]">
          Use an administrator account provisioned for Dwello.
        </p>

        {message && (
          <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800" role="alert">
            {message}
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} onChange={clearError}>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-[#17211D]">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-md border border-[#DDE3DD] px-3 text-sm outline-none placeholder:text-[#68736D]/70 focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15"
              placeholder="admin@example.test"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-[#17211D]">
              Password
            </label>
            <div className="relative">
              <LockKeyhole size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#68736D]" aria-hidden="true" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-11 w-full rounded-md border border-[#DDE3DD] pl-9 pr-11 text-sm outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={status === 'loading'}
            className="h-11 w-full rounded-md bg-[#2F654D] text-sm font-semibold text-white outline-none hover:bg-[#24533F] focus-visible:ring-2 focus-visible:ring-[#2F654D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === 'loading' ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
