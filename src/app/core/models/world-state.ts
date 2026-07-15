export interface WorldState {
  materialsAvailable: boolean;
  hullComplete: boolean;
  engineInstalled: boolean;
  interiorComplete: boolean;
  boatReady: boolean;
  budget: number;
  daysPassed: number;
  interiorType?: 'none' | 'basic' | 'premium' | 'luxury';
}

export const DEFAULT_WORLD_STATE: WorldState = {
  materialsAvailable: false,
  hullComplete: false,
  engineInstalled: false,
  interiorComplete: false,
  boatReady: false,
  budget: 100,
  daysPassed: 0,
  interiorType: 'none',
};

/**
 * Serializes the logical component of the WorldState (excluding resources like budget/daysPassed)
 * to check for duplicate search nodes.
 */
export function serializeState(state: WorldState): string {
  return `${state.materialsAvailable ? 'M' : 'm'}-${state.hullComplete ? 'H' : 'h'}-${state.engineInstalled ? 'E' : 'e'}-${state.interiorComplete ? 'I' : 'i'}-${state.boatReady ? 'R' : 'r'}-${state.interiorType || 'none'}`;
}

/**
 * Returns a human-readable summary description of the world state.
 */
export function getStateLabel(state: WorldState): string {
  if (state.boatReady) {
    return 'Boat Ready! ⛵';
  }
  const parts: string[] = [];
  if (state.materialsAvailable) parts.push('Materials');
  if (state.hullComplete) parts.push('Hull');
  if (state.engineInstalled) parts.push('Engine');
  if (state.interiorComplete) {
    parts.push(`Interior (${state.interiorType || 'basic'})`);
  }
  return parts.length === 0 ? 'Start (Idle)' : parts.join(' + ');
}
