import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('Checking...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setStatus(data.ok ? 'API, database and Redis are working' : 'A service is down'))
      .catch(() => setStatus('Cannot reach the API'));
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-bold">Mireva</h1>
      <p className="mt-2">{status}</p>
    </main>
  );
}