import { SearchNode } from '../models/search-node';
import { Action } from '../models/action';

export interface SearchEdge {
  id: string;
  source: string;
  target: string;
}

export interface SearchStep {
  currentNodeId: string;
  openSet: { id: string; f: number; g: number; h: number; stateLabel: string }[];
  closedSet: string[];        // Array of SearchNode IDs that are closed
  generatedEdges: string[];   // Array of Edge IDs generated in this expansion
  statusText: string;
}

export interface SearchResult {
  nodes: SearchNode[];
  edges: SearchEdge[];
  steps: SearchStep[];
  solutionPath: string[];     // Array of SearchNode IDs from start to goal
  solutionActions: Action[];
  totalCost: number;
  totalBudgetSpent: number;
  success: boolean;
}
