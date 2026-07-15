import { WorldState, serializeState, getStateLabel } from '../models/world-state';
import { Action, isActionApplicable, applyAction } from '../models/action';
import { SearchNode } from '../models/search-node';
import { SearchResult, SearchStep } from './search-types';
import { getHeuristicValue, HeuristicType } from './heuristic';

/**
 * Exhaustively generates the full reachable state space (up to a limit)
 * so the visualizer can draw the complete potential graph.
 */
export function generateFullStateSpace(initialState: WorldState, actions: Action[]): { nodes: SearchNode[], edges: any[] } {
  const startKey = serializeState(initialState);
  const startNode: SearchNode = {
    id: startKey,
    state: initialState,
    g: 0,
    h: 0,
    f: 0
  };

  const openSet: SearchNode[] = [startNode];
  const allNodes = new Map<string, SearchNode>();
  allNodes.set(startKey, startNode);
  
  const allEdges: any[] = [];
  const closedSet = new Set<string>();

  const MAX_NODES = 200;
  let edgeCounter = 0;

  while (openSet.length > 0 && allNodes.size < MAX_NODES) {
    const current = openSet.shift()!; // BFS
    const currentKey = current.id;
    
    if (closedSet.has(currentKey)) {
      continue;
    }
    closedSet.add(currentKey);

    // Don't expand terminal goal state
    if (current.state.boatReady) {
      continue;
    }

    const applicableActions = actions.filter(act => isActionApplicable(act, current.state));

    for (const action of applicableActions) {
      const nextState = applyAction(action, current.state);
      const nextKey = serializeState(nextState);
      
      let childNode = allNodes.get(nextKey);
      
      if (!childNode) {
        childNode = {
          id: nextKey,
          state: nextState,
          parent: current,
          action: action,
          g: current.g + action.cost,
          h: 0,
          f: 0
        };
        allNodes.set(nextKey, childNode);
        openSet.push(childNode);
      }

      // Add directed edge (even to existing nodes, to show alternative paths)
      // Only add if edge doesn't already exist from this exact parent
      const edgeId = `edge_${currentKey}_to_${nextKey}_via_${action.name.replace(/\s+/g, '')}`;
      if (!allEdges.find(e => e.id === edgeId)) {
        allEdges.push({
          id: edgeId,
          source: currentKey,
          target: nextKey,
          actionName: action.name,
          cost: action.cost
        });
      }
    }
  }

  return {
    nodes: Array.from(allNodes.values()),
    edges: allEdges
  };
}

/**
 * Runs a generic state-space search using custom node prioritization,
 * capturing the exact execution steps for visual playback.
 */
export function runGenericSearch(
  initialState: WorldState,
  actions: Action[],
  heuristicType: HeuristicType,
  computeF: (g: number, h: number) => number,
  insertNode: (frontier: SearchNode[], newNode: SearchNode) => void,
  popNode: (frontier: SearchNode[]) => SearchNode | undefined,
  algorithmName: string
): SearchResult {
  
  const startKey = serializeState(initialState);
  const startNode: SearchNode = {
    id: startKey,
    state: initialState,
    g: 0,
    h: getHeuristicValue(initialState, heuristicType),
    f: 0
  };
  startNode.f = computeF(startNode.g, startNode.h);

  const openSet: SearchNode[] = [];
  insertNode(openSet, startNode);

  // We still track nodes here for the backtrack path, but we'll use the deterministic IDs
  const allNodes: SearchNode[] = [startNode];
  const steps: SearchStep[] = [];
  
  const closedSetStateKeys = new Set<string>();
  const closedSetNodeIds: string[] = [];

  let success = false;
  let goalNode: SearchNode | undefined = undefined;

  // Maximum search step guard to prevent infinite loops in bad states/searches
  const MAX_STEPS = 500;
  let stepIndex = 0;

  while (openSet.length > 0 && stepIndex < MAX_STEPS) {
    stepIndex++;
    
    // 1. Pop next node from frontier
    const current = popNode(openSet);
    if (!current) {
      break;
    }

    const stateKey = current.id; // It's already the deterministic key

    // If state key is already closed, skip this node expansion.
    if (closedSetStateKeys.has(stateKey)) {
      continue;
    }

    // 2. Format openSet snapshot for UI
    const openSetSnapshot = openSet.map(n => ({
      id: n.id,
      g: n.g,
      h: n.h,
      f: n.f,
      stateLabel: n.action ? `After: ${n.action.name}` : 'Start State'
    }));

    // Record step entry for this current expansion
    const currentStep: SearchStep = {
      currentNodeId: current.id,
      openSet: openSetSnapshot,
      closedSet: [...closedSetNodeIds],
      generatedEdges: [], // Not really needed for rendering logic anymore if we render the full graph upfront
      statusText: `Evaluating: ${current.action ? current.action.name : 'Start State'} (g: ${current.g}, h: ${current.h}, f: ${current.f})`
    };
    steps.push(currentStep);

    // 3. Goal test
    if (current.state.boatReady) {
      success = true;
      goalNode = current;
      currentStep.statusText = `Goal reached! [Boat Ready] Found solution path with total cost of ${current.g} days.`;
      
      // We still add it to closed set so the UI marks it as explored at the very end
      closedSetStateKeys.add(stateKey);
      closedSetNodeIds.push(current.id);
      break;
    }

    // 4. Mark state configuration as closed
    closedSetStateKeys.add(stateKey);
    closedSetNodeIds.push(current.id);

    // 5. Expand node: find applicable actions
    const applicableActions = actions.filter(act => isActionApplicable(act, current.state));

    for (const action of applicableActions) {
      const nextState = applyAction(action, current.state);
      const nextStateKey = serializeState(nextState);

      // If the child's state is already closed, we skip it
      if (closedSetStateKeys.has(nextStateKey)) {
        continue;
      }

      // Generate child search tree node
      const childNode: SearchNode = {
        id: nextStateKey,
        state: nextState,
        parent: current,
        action: action,
        g: current.g + action.cost,
        h: getHeuristicValue(nextState, heuristicType),
        f: 0
      };
      childNode.f = computeF(childNode.g, childNode.h);

      allNodes.push(childNode);

      // Edge recording for UI step highlights (source to target)
      currentStep.generatedEdges.push(`edge_${current.id}_to_${nextStateKey}_via_${action.name.replace(/\s+/g, '')}`);

      // Insert child into open set
      insertNode(openSet, childNode);
    }
  }

  // Backtrack if we succeeded
  const solutionPath: string[] = [];
  const solutionActions: Action[] = [];
  let totalCost = 0;
  let totalBudgetSpent = 0;

  if (success && goalNode) {
    let curr: SearchNode | undefined = goalNode;
    while (curr) {
      solutionPath.unshift(curr.id);
      if (curr.action) {
        solutionActions.unshift(curr.action);
        totalCost += curr.action.cost;
        totalBudgetSpent += curr.action.budgetCost;
      }
      curr = curr.parent;
    }
  }
  
  // Return the base result - planner.service will overwrite nodes/edges with the full graph
  return {
    nodes: allNodes, 
    edges: [],
    steps,
    solutionPath,
    solutionActions,
    totalCost,
    totalBudgetSpent,
    success
  };
}
