import { WorldState } from '../models/world-state';
import { Action } from '../models/action';
import { SearchResult } from './search-types';
import { runGenericSearch } from './search-engine';

export function runDFS(
  initialState: WorldState,
  actions: Action[]
): SearchResult {
  return runGenericSearch(
    initialState,
    actions,
    'zero', // DFS ignores heuristics
    () => 0, // f is 0
    (frontier, node) => frontier.push(node), // LIFO insert (push to end)
    (frontier) => frontier.pop(), // LIFO pop (take from end)
    'DFS',
    { deduplicateByStateKey: false }
  );
}
