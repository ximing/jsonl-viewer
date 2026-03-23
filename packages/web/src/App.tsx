/**
 * Root application component
 * Manages top-level routing between WelcomePage and main viewer layout
 */

import { AppProvider } from './contexts/AppContext';
import { useAppContext } from './contexts/AppContext';
import { WelcomePage } from './components/WelcomePage';
import { FileManagerSidebar } from './components/FileManagerSidebar';
import { ViewerLayout } from './components/ViewerLayout';
import { DragDropProvider } from './components/DragDropProvider';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppContent() {
  const { state, dispatch } = useAppContext();

  const hasFiles = state.files.length > 0;

  // Find the active file from the layout
  const getActiveFileId = (): string | undefined => {
    const layout = state.layout;
    if (layout.type === 'tab') {
      return layout.activeFileId ?? layout.fileIds?.[0];
    }
    return undefined;
  };

  const handleFileOpen = (fileId: string) => {
    // If the file is already in a tab, set it as active
    dispatch({
      type: 'UPDATE_LAYOUT',
      payload: { activeFileId: fileId },
    });
  };

  if (!hasFiles) {
    return (
      <div className="h-screen w-screen overflow-hidden bg-zinc-900 text-white">
        <WelcomePage />
      </div>
    );
  }

  return (
    <DragDropProvider>
      <div className="h-screen w-screen overflow-hidden bg-zinc-900 text-white flex">
        <ErrorBoundary>
          <FileManagerSidebar activeFileId={getActiveFileId()} onFileOpen={handleFileOpen} />
        </ErrorBoundary>

        <ErrorBoundary>
          <ViewerLayout />
        </ErrorBoundary>
      </div>
    </DragDropProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
