import { useEffect, useState } from 'react';
import { getHealth, type HealthResponse } from './lib/api.ts';

type Status = { state: 'loading' } | { state: 'ok'; data: HealthResponse } | { state: 'error'; message: string };

export default function App() {
  const [status, setStatus] = useState<Status>({ state: 'loading' });

  useEffect(() => {
    getHealth()
      .then((data) => setStatus({ state: 'ok', data }))
      .catch((err: unknown) =>
        setStatus({ state: 'error', message: err instanceof Error ? err.message : String(err) }),
      );
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-semibold">Dwello</h1>
        <p className="mt-1 text-sm text-slate-500">Find, list, and manage housing — user app scaffold.</p>

        <div className="mt-6 rounded-lg bg-slate-50 p-4 text-sm">
          <span className="font-medium">Backend: </span>
          {status.state === 'loading' && <span className="text-slate-500">checking…</span>}
          {status.state === 'ok' && <span className="text-emerald-600">{status.data.status}</span>}
          {status.state === 'error' && <span className="text-red-600">unreachable ({status.message})</span>}
        </div>
      </div>
    </main>
  );
}
