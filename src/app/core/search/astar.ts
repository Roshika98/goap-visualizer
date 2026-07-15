import { WorldState } from '../models/world-state';
import { Action } from '../models/action';
import { SearchResult } from './search-types';
import { runGenericSearch } from './search-engine';
import { HeuristicType } from './heuristic';

export function runAStar(
  initialState: WorldState,
  actions: Action[],
  heuristicType: HeuristicType = 'shipyard'
): SearchResult {
  return runGenericSearch(
    initialState,
    actions,
    heuristicType,
    (g, h) => g + h, // f = g + h
    (frontier, node) => {
      frontier.push(node);
      // Sort by f(n), tie-break by h(n)
      frontier.sort((a, b) => a.f - b.f || a.h - b.h);
    },
    (frontier) => frontier.shift(), // Pop the node with lowest f(n)
    'A* Search'
  );
}
