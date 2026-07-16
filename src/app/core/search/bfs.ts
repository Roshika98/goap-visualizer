import { WorldState } from '../models/world-state';
import { Action } from '../models/action';
import { SearchResult } from './search-types';
import { runGenericSearch } from './search-engine';

export function runBFS(
  initialState: WorldState,
  actions: Action[]
): SearchResult {
  return runGenericSearch(
    initialState,
    actions,
    'zero', // BFS ignores heuristics
    () => 0, // f is 0
    (frontier, node) => frontier.push(node), // FIFO insert (push to end)
    (frontier) => frontier.shift(), // FIFO pop (take from start)
    'BFS',
    { deduplicateByStateKey: false }
  );
}
