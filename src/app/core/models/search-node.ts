import { WorldState } from './world-state';
import { Action } from './action';

export interface SearchNode {
  id: string; // Unique path ID, e.g. "start|Buy Materials|Build Vacuum Hull"
  stateKey: string; // serializeState(state) — used for closed-set dedup
  state: WorldState;
  parent?: SearchNode;
  action?: Action; // The action that led to this node from its parent
  g: number; // Cost of the path from start node to this node (daysPassed)
  h: number; // Heuristic estimate of cost to reach the goal from this node
  f: number; // Evaluated score (depends on algorithm: g+h, h, g, etc.)
}

/**
 * Creates a unique path-based tree node ID from parent and action.
 */
export function createTreeNodeId(parentId: string, actionName: string): string {
  return parentId === 'start' ? `start|${actionName}` : `${parentId}|${actionName}`;
}
