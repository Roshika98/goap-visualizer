import { WorldState } from './world-state';

export interface Action {
  name: string;
  cost: number;        // Cost in days
  budgetCost: number;  // Cost in budget
  preconditions: Partial<WorldState>;
  effects: Partial<WorldState>;
  execute(state: WorldState): WorldState;
}

/**
 * Checks if an action is applicable for a given world state.
 * Returns true if all preconditions match and there is enough budget.
 */
export function isActionApplicable(action: Action, state: WorldState): boolean {
  // Check conditions matching preconditions
  for (const key of Object.keys(action.preconditions) as Array<keyof WorldState>) {
    if (action.preconditions[key] !== undefined && state[key] !== action.preconditions[key]) {
      return false;
    }
  }

  // Check budget constraint
  if (state.budget < action.budgetCost) {
    return false;
  }

  return true;
}

/**
 * Executes an action on a given world state, applying its logical effects,
 * incrementing daysPassed by its cost, and decrementing budget by its budgetCost.
 */
export function applyAction(action: Action, state: WorldState): WorldState {
  const nextLogicalState = action.execute(state);
  return {
    ...nextLogicalState,
    daysPassed: state.daysPassed + action.cost,
    budget: state.budget - action.budgetCost
  };
}
