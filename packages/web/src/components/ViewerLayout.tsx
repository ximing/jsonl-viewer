/**
 * ViewerLayout component
 * Top-level layout container that renders the pane tree
 */

import { useAppContext } from '../contexts/AppContext';
import { PaneContainer } from './PaneContainer';

export function ViewerLayout() {
  const { state } = useAppContext();

  return (
    <div className="flex-1 min-h-0 overflow-hidden">
      <PaneContainer pane={state.layout} />
    </div>
  );
}
