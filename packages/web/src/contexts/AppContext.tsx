/**
 * Global Application State Management
 * Uses React Context + useReducer pattern
 */

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { AppState, FileData, PaneLayout } from '../types';

/**
 * Action types for state mutations
 */
export type AppAction =
  | { type: 'ADD_FILE'; payload: FileData }
  | { type: 'REMOVE_FILE'; payload: { fileId: string } }
  | { type: 'UPDATE_FILE'; payload: { fileId: string; updates: Partial<FileData> } }
  | { type: 'UPDATE_FILES'; payload: FileData[] }
  | { type: 'SET_SEARCH'; payload: { fileId: string; searchText: string } }
  | { type: 'SET_SORT_ORDER'; payload: { fileId: string; sortOrder: 'asc' | 'desc' } }
  | { type: 'SET_VIEW_MODE'; payload: 'raw' | 'pretty' }
  | { type: 'SET_LAYOUT'; payload: PaneLayout }
  | { type: 'UPDATE_LAYOUT'; payload: Partial<PaneLayout> }
  | { type: 'RESET_STATE' };

/**
 * Initial state with default values
 */
const initialState: AppState = {
  files: [],
  layout: {
    id: 'root',
    type: 'tab',
    fileIds: [],
    size: 100,
  },
  viewMode: 'raw',
  theme: 'dark',
};

/**
 * Reducer function to handle state mutations
 */
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_FILE': {
      const newFile = action.payload;

      // Add file to files array
      const updatedFiles = [...state.files, newFile];

      // Add file to current layout
      const updatedLayout = addFileToLayout(state.layout, newFile.id);

      return {
        ...state,
        files: updatedFiles,
        layout: updatedLayout,
      };
    }

    case 'REMOVE_FILE': {
      const { fileId } = action.payload;

      // Remove from files array
      const updatedFiles = state.files.filter((f) => f.id !== fileId);

      // Remove from layout
      const updatedLayout = removeFileFromLayout(state.layout, fileId);

      return {
        ...state,
        files: updatedFiles,
        layout: updatedLayout,
      };
    }

    case 'UPDATE_FILE': {
      const { fileId, updates } = action.payload;

      const updatedFiles = state.files.map((file) =>
        file.id === fileId ? { ...file, ...updates, updatedAt: Date.now() } : file
      );

      return {
        ...state,
        files: updatedFiles,
      };
    }

    case 'UPDATE_FILES': {
      return {
        ...state,
        files: action.payload,
      };
    }

    case 'SET_SEARCH': {
      const { fileId, searchText } = action.payload;

      const updatedFiles = state.files.map((file) => {
        if (file.id !== fileId) return file;

        // Filter lines based on search text
        const filteredLines = searchText
          ? file.lines.filter((line) =>
              JSON.stringify(line).toLowerCase().includes(searchText.toLowerCase())
            )
          : file.lines;

        return {
          ...file,
          searchText,
          filteredLines,
          updatedAt: Date.now(),
        };
      });

      return {
        ...state,
        files: updatedFiles,
      };
    }

    case 'SET_SORT_ORDER': {
      const { fileId, sortOrder } = action.payload;

      const updatedFiles = state.files.map((file) => {
        if (file.id !== fileId) return file;

        // Sort filtered lines
        const sortedLines = [...file.filteredLines];
        if (sortOrder === 'desc') {
          sortedLines.reverse();
        }

        return {
          ...file,
          sortOrder,
          filteredLines: sortedLines,
          updatedAt: Date.now(),
        };
      });

      return {
        ...state,
        files: updatedFiles,
      };
    }

    case 'SET_VIEW_MODE': {
      return {
        ...state,
        viewMode: action.payload,
      };
    }

    case 'SET_LAYOUT': {
      return {
        ...state,
        layout: action.payload,
      };
    }

    case 'UPDATE_LAYOUT': {
      return {
        ...state,
        layout: {
          ...state.layout,
          ...action.payload,
        },
      };
    }

    case 'RESET_STATE': {
      return initialState;
    }

    default:
      return state;
  }
}

/**
 * Helper function to add a file to the layout
 */
function addFileToLayout(layout: PaneLayout, fileId: string): PaneLayout {
  if (layout.type === 'tab') {
    return {
      ...layout,
      fileIds: [...(layout.fileIds || []), fileId],
      activeFileId: fileId,
    };
  }

  // For split layouts, add to the first tab pane
  if (layout.children && layout.children.length > 0) {
    return {
      ...layout,
      children: [
        addFileToLayout(layout.children[0], fileId),
        ...layout.children.slice(1),
      ],
    };
  }

  return layout;
}

/**
 * Helper function to remove a file from the layout
 */
function removeFileFromLayout(layout: PaneLayout, fileId: string): PaneLayout {
  if (layout.type === 'tab') {
    const fileIds = (layout.fileIds || []).filter((id) => id !== fileId);
    const activeFileId = layout.activeFileId === fileId
      ? fileIds[0] || undefined
      : layout.activeFileId;

    return {
      ...layout,
      fileIds,
      activeFileId,
    };
  }

  // For split layouts, recursively remove from children
  if (layout.children) {
    return {
      ...layout,
      children: layout.children.map((child) => removeFileFromLayout(child, fileId)),
    };
  }

  return layout;
}

/**
 * Context type definition
 */
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

/**
 * Create context with undefined default
 */
const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * Provider component props
 */
interface AppProviderProps {
  children: ReactNode;
  initialState?: AppState;
}

/**
 * Provider component
 */
export function AppProvider({ children, initialState: providedInitialState }: AppProviderProps) {
  const [state, dispatch] = useReducer(
    appReducer,
    providedInitialState || initialState
  );

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

/**
 * Custom hook to use the app context
 * Throws error if used outside of AppProvider
 */
export function useAppContext() {
  const context = useContext(AppContext);

  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }

  return context;
}
