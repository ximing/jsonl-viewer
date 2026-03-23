/**
 * Root application component
 * Manages top-level routing between WelcomePage and main viewer layout
 */

import { AppProvider } from './contexts/AppContext';
import { WelcomePage } from './components/WelcomePage';

function AppContent() {
  // For now, always show the WelcomePage as the entry point.
  // The full layout (sidebar + viewer) will be added in Task 13-17.
  return (
    <div className="h-screen w-screen overflow-hidden bg-zinc-900 text-white flex flex-col">
      <WelcomePage />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
