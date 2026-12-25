import { type SyntheticEvent, useState } from 'react';
import { signIn } from './api';

export default function AuthForm({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const input = 'mt-1 w-full border border-line bg-white px-3 py-2.5 font-normal';

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      await signIn(mode, Object.fromEntries(new FormData(event.currentTarget)));
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-3 border border-line bg-white p-8">
      <p className="text-center font-serif text-2xl tracking-[0.3em]">MIREVA</p>
      <h1 className="text-center font-serif text-3xl">{mode === 'login' ? 'Seller login' : 'Create your shop'}</h1>
      {mode === 'register' && (
        <label className="block text-sm font-medium">
          Shop name
          <input name="shopName" required minLength={2} className={input} />
        </label>
      )}
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={mode === 'register' ? 12 : 1}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          className={input}
        />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="w-full bg-ink py-3 text-sm text-paper">
        {mode === 'login' ? 'Log in' : 'Sign up'}
      </button>
      <button type="button" className="w-full text-sm underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New seller? Create a shop' : 'Already have a shop? Log in'}
      </button>
    </form>
  );
}