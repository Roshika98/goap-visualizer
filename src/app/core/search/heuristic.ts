import { WorldState } from '../models/world-state';

export type HeuristicType = 'shipyard' | 'zero';

/**
 * Estimates the remaining cost (in days) to reach the goal (boatReady: true) from the given state.
 * For A* to be optimal, the heuristic must be admissible (never overestimate).
 */
export function getHeuristicValue(state: WorldState, type: HeuristicType): number {
  if (state.boatReady) {
    return 0;
  }
  
  if (type === 'zero') {
    return 0;
  }

  let remaining = 0;

  // Admissible estimate for remaining components:
  if (!state.hullComplete) {
    // If materials are already available, remaining is 5 (vacuum hull).
    // Otherwise, remaining is 10 (buy materials 5 + vacuum hull 5).
    remaining += state.materialsAvailable ? 5 : 10;
  }
  
  if (!state.engineInstalled) {
    remaining += 3; // cost of outboard engine
  }

  if (!state.interiorComplete) {
    remaining += 2; // cost of basic interior
  } else {
    // Greedy Trap: Luxury interior has a lower heuristic value of 1,
    // making the goal look closer than basic/premium (heuristic 2).
    if (state.interiorType === 'luxury') {
      remaining += 1;
    } else {
      remaining += 2;
    }
  }

  // Cost to launch
  remaining += 1;

  return remaining;
}
