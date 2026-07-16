import { WorldState, serializeState, getStateLabel, getStateDelta } from '../models/world-state';
import { Action, isActionApplicable, applyAction } from '../models/action';
import { SearchNode, createTreeNodeId } from '../models/search-node';
import { SearchResult, SearchStep, SearchEdge } from './search-types';
import { getHeuristicValue, HeuristicType } from './heuristic';

/**
 * Derives parent-child edges from algorithm search nodes.
 */
export function buildEdgesFromSearchNodes(nodes: SearchNode[]): SearchEdge[] {
  return nodes
    .filter(n => n.parent)
    .map(n => ({
      id: `edge_${n.parent!.id}_to_${n.id}`,
      source: n.parent!.id,
      target: n.id
    }));
}

/**
 * Exhaustively generates the full search tree (up to a limit).
 * Retained for a possible future "full tree" display toggle — not used by the planner.
 */
export function generateFullSearchTree(initialState: WorldState, actions: Action[]): { nodes: SearchNode[]; edges: SearchEdge[] } {
  const startKey = serializeState(initialState);
  const startNode: SearchNode = {
    id: 'start',
    stateKey: startKey,
    state: initialState,
    g: 0,
    h: 0,
    f: 0
  };

  const openSet: SearchNode[] = [startNode];
  const allNodes: SearchNode[] = [startNode];
  const allEdges: SearchEdge[] = [];

  const MAX_NODES = 200;

  while (openSet.length > 0 && allNodes.length < MAX_NODES) {
    const current = openSet.shift()!;

    if (current.state.boatReady) {
      continue;
    }

    const applicableActions = actions.filter(act => isActionApplicable(act, current.state));

    for (const action of applicableActions) {
      if (allNodes.length >= MAX_NODES) {
        break;
      }

      const nextState = applyAction(action, current.state);
      const childId = createTreeNodeId(current.id, action.name);

      const childNode: SearchNode = {
        id: childId,
        stateKey: serializeState(nextState),
        state: nextState,
        parent: current,
        action: action,
        g: current.g + action.cost,
        h: 0,
        f: 0
      };

      allNodes.push(childNode);
      openSet.push(childNode);

      allEdges.push({
        id: `edge_${current.id}_to_${childId}`,
        source: current.id,
        target: childId
      });
    }
  }

  return {
    nodes: allNodes,
    edges: allEdges
  };
}

/**
 * Runs a generic state-space search using custom node prioritization,
 * capturing the exact execution steps for visual playback.
 */
export interface GenericSearchOptions {
  /** When false (BFS/DFS), explore every path node without merging by stateKey. */
  deduplicateByStateKey?: boolean;
}

export function runGenericSearch(
  initialState: WorldState,
  actions: Action[],
  heuristicType: HeuristicType,
  computeF: (g: number, h: number) => number,
  insertNode: (frontier: SearchNode[], newNode: SearchNode) => void,
  popNode: (frontier: SearchNode[]) => SearchNode | undefined,
  algorithmName: string,
  options: GenericSearchOptions = {}
): SearchResult {
  const deduplicateByStateKey = options.deduplicateByStateKey ?? true;
  const startKey = serializeState(initialState);
  const startNode: SearchNode = {
    id: 'start',
    stateKey: startKey,
    state: initialState,
    g: 0,
    h: getHeuristicValue(initialState, heuristicType),
    f: 0
  };
  startNode.f = computeF(startNode.g, startNode.h);

  const openSet: SearchNode[] = [];
  insertNode(openSet, startNode);

  const allNodes: SearchNode[] = [startNode];
  const steps: SearchStep[] = [];

  const closedSetStateKeys = new Set<string>();
  const closedSetNodeIds = new Set<string>();

  let success = false;
  let goalNode: SearchNode | undefined = undefined;

  const MAX_STEPS = 500;
  let stepIndex = 0;

  while (openSet.length > 0 && stepIndex < MAX_STEPS) {
    stepIndex++;

    const current = popNode(openSet);
    if (!current) {
      break;
    }

    const stateKey = current.stateKey;

    if (deduplicateByStateKey) {
      if (closedSetStateKeys.has(stateKey)) {
        continue;
      }
    } else if (closedSetNodeIds.has(current.id)) {
      continue;
    }

    const makeOpenSetSnapshot = () => openSet.map(n => ({
      id: n.id,
      g: n.g,
      h: n.h,
      f: n.f,
      stateLabel: n.action && n.parent
        ? `${n.action.name}\n${getStateDelta(n.parent.state, n.state)}`
        : getStateLabel(n.state)
    }));

    const currentStep: SearchStep = {
      currentNodeId: current.id,
      openSet: [],
      closedSet: [...closedSetNodeIds],
      generatedEdges: [],
      statusText: `Evaluating: ${current.action ? current.action.name : 'Start State'} (g: ${current.g}, h: ${current.h}, f: ${current.f})`
    };
    steps.push(currentStep);

    if (current.state.boatReady) {
      success = true;
      goalNode = current;
      currentStep.statusText = `Goal reached! [Boat Ready] Found solution path with total cost of ${current.g} days.`;

      if (deduplicateByStateKey) {
        closedSetStateKeys.add(stateKey);
      }
      closedSetNodeIds.add(current.id);
      currentStep.openSet = makeOpenSetSnapshot();
      break;
    }

    if (deduplicateByStateKey) {
      closedSetStateKeys.add(stateKey);
    }
    closedSetNodeIds.add(current.id);

    const applicableActions = actions.filter(act => isActionApplicable(act, current.state));

    for (const action of applicableActions) {
      const nextState = applyAction(action, current.state);
      const nextStateKey = serializeState(nextState);

      if (deduplicateByStateKey && closedSetStateKeys.has(nextStateKey)) {
        continue;
      }

      const childId = createTreeNodeId(current.id, action.name);
      const childNode: SearchNode = {
        id: childId,
        stateKey: nextStateKey,
        state: nextState,
        parent: current,
        action: action,
        g: current.g + action.cost,
        h: getHeuristicValue(nextState, heuristicType),
        f: 0
      };
      childNode.f = computeF(childNode.g, childNode.h);

      allNodes.push(childNode);

      currentStep.generatedEdges.push(`edge_${current.id}_to_${childId}`);

      insertNode(openSet, childNode);
    }

    // Capture frontier after expansion so BFS/DFS/UCS visual playback
    // reflects the queue/stack content users expect at each step.
    currentStep.openSet = makeOpenSetSnapshot();
  }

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

  return {
    nodes: allNodes,
    edges: buildEdgesFromSearchNodes(allNodes),
    steps,
    solutionPath,
    solutionActions,
    totalCost,
    totalBudgetSpent,
    success
  };
}
