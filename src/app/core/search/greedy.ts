import { WorldState } from '../models/world-state';
import { Action } from '../models/action';
import { SearchResult } from './search-types';
import { runGenericSearch } from './search-engine';
import { HeuristicType } from './heuristic';

export function runGreedy(
  initialState: WorldState,
  actions: Action[],
  heuristicType: HeuristicType = 'shipyard'
): SearchResult {
  return runGenericSearch(
    initialState,
    actions,
    heuristicType,
    (g, h) => h, // f = h
    (frontier, node) => {
      frontier.push(node);
      frontier.sort((a, b) => a.h - b.h); // Sort by h(n)
    },
    (frontier) => frontier.shift(), // Pop the node with lowest h(n)
    'Greedy Best First Search'
  );
}
