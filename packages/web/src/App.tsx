import { useEffect, useState } from 'react';

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // PWA service worker registration
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(() => {
          console.log('Service Worker registered successfully');
        })
        .catch((error) => {
          console.log('Service Worker registration failed:', error);
        });
    }

    setIsReady(true);
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-white">
      <header className="bg-zinc-800 border-b border-zinc-700 px-6 py-4">
        <h1 className="text-2xl font-bold">JSONL Viewer</h1>
        <p className="text-zinc-400 text-sm">
          Fast JSONL file viewer with filtering and virtual scrolling
        </p>
      </header>

      <main className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-zinc-800 rounded-lg border border-zinc-700 p-8">
            <h2 className="text-lg font-semibold mb-4">Welcome to JSONL Viewer</h2>
            <p className="text-zinc-300 mb-4">
              This is the basic application structure. More features coming soon!
            </p>
            <div className="bg-zinc-900 rounded p-4 text-sm text-zinc-400">
              <p>• React 18 with TypeScript</p>
              <p>• Tailwind CSS for styling</p>
              <p>• Vite for fast builds</p>
              <p>• PWA support enabled</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
