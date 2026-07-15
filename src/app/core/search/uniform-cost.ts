import { WorldState } from '../models/world-state';
import { Action } from '../models/action';
import { SearchResult } from './search-types';
import { runGenericSearch } from './search-engine';

export function runUCS(
  initialState: WorldState,
  actions: Action[]
): SearchResult {
  return runGenericSearch(
    initialState,
    actions,
    'zero', // UCS ignores heuristics
    (g, h) => g, // f = g
    (frontier, node) => {
      frontier.push(node);
      frontier.sort((a, b) => a.g - b.g); // Priority queue: sort by path cost g(n)
    },
    (frontier) => frontier.shift(), // Pop the node with lowest g(n)
    'Uniform Cost Search'
  );
}
