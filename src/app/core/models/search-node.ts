import { WorldState } from './world-state';
import { Action } from './action';

export interface SearchNode {
  id: string; // Unique path identifier for graph rendering (e.g., node_0, node_1)
  state: WorldState;
  parent?: SearchNode;
  action?: Action; // The action that led to this node from its parent
  g: number; // Cost of the path from start node to this node (daysPassed)
  h: number; // Heuristic estimate of cost to reach the goal from this node
  f: number; // Evaluated score (depends on algorithm: g+h, h, g, etc.)
}
