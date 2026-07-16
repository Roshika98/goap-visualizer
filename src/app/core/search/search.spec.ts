import { describe, it, expect, beforeEach } from 'vitest';
import { WorldState } from '../models/world-state';
import { runAStar } from './astar';
import { runBFS } from './bfs';
import { runGreedy } from './greedy';
import { buildEdgesFromSearchNodes, generateFullSearchTree } from './search-engine';
import { SearchNode } from '../models/search-node';
import { SHIPYARD_ACTIONS } from '../actions/shipyard-actions';

describe('Algorithm Graph Generation', () => {
  let baseState: WorldState;

  beforeEach(() => {
    baseState = {
      materialsAvailable: false,
      materialsUsed: false,
      hullComplete: false,
      engineInstalled: false,
      interiorComplete: false,
      boatReady: false,
      budget: 100,
      daysPassed: 0,
      interiorType: 'none',
    };
  });

  it('should build edges from parent references', () => {
    const parent: SearchNode = {
      id: 'start',
      stateKey: 'm-h-e-i-r-none',
      state: baseState,
      g: 0,
      h: 0,
      f: 0
    };
    const child: SearchNode = {
      id: 'start|Buy Materials',
      stateKey: 'M-h-e-i-r-none',
      state: { ...baseState, materialsAvailable: true },
      parent,
      g: 5,
      h: 0,
      f: 0
    };

    const edges = buildEdgesFromSearchNodes([parent, child]);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toEqual({
      id: 'edge_start_to_start|Buy Materials',
      source: 'start',
      target: 'start|Buy Materials'
    });
  });

  it('should produce both start branches from BFS without state dedup', () => {
    const result = runBFS(baseState, SHIPYARD_ACTIONS);

    const nodeIds = result.nodes.map(n => n.id);
    expect(nodeIds).toContain('start');
    expect(nodeIds).toContain('start|Buy Materials');
    expect(nodeIds).toContain('start|Premade Hull Purchase');
    expect(nodeIds).toContain('start|Buy Materials|Use Stored Materials');

    const startChildren = result.edges
      .filter(e => e.source === 'start')
      .map(e => e.target);
    expect(startChildren).toContain('start|Buy Materials');
    expect(startChildren).toContain('start|Premade Hull Purchase');
  });

  it('should assign unique path IDs while deduplicating by stateKey during search', () => {
    const result = runAStar(baseState, SHIPYARD_ACTIONS, 'shipyard');

    expect(result.success).toBe(true);
    expect(result.solutionPath[0]).toBe('start');

    const pathIds = new Set(result.solutionPath);
    expect(pathIds.size).toBe(result.solutionPath.length);

    const interiorNodes = result.nodes.filter(
      n => n.action?.name === 'Basic Interior' || n.action?.name === 'Premium Interior'
    );
    if (interiorNodes.length >= 2) {
      expect(interiorNodes[0].id).not.toBe(interiorNodes[1].id);
    }
  });
});

describe('GOAP Search Algorithms Scenarios', () => {
  let baseState: WorldState;

  beforeEach(() => {
    baseState = {
      materialsAvailable: false,
      materialsUsed: false,
      hullComplete: false,
      engineInstalled: false,
      interiorComplete: false,
      boatReady: false,
      budget: 100,
      daysPassed: 0,
      interiorType: 'none',
    };
  });

  // Scenario 1: Materials unavailable, normal budget
  it('should resolve Scenario 1 (materials unavailable): Buy Materials -> Vacuum Hull -> Outboard Engine -> Basic Interior -> Launch', () => {
    const result = runAStar(baseState, SHIPYARD_ACTIONS, 'shipyard');
    
    expect(result.success).toBe(true);
    
    const actionNames = result.solutionActions.map(a => a.name);
    
    // Check that we bought materials and built the vacuum hull (cheapest hull)
    expect(actionNames).toContain('Buy Materials');
    expect(actionNames).toContain('Build Vacuum Hull');
    expect(actionNames).toContain('Install Outboard Engine');
    expect(actionNames).toContain('Basic Interior');
    expect(actionNames).toContain('Launch Boat');
    
    // Should NOT buy premade hull or manual hull, and should NOT use inboard engine or luxury interior
    expect(actionNames).not.toContain('Premade Hull Purchase');
    expect(actionNames).not.toContain('Build Manual Hull');
    expect(actionNames).not.toContain('Install Inboard Engine');
    expect(actionNames).not.toContain('Luxury Interior (Greedy Trap)');
    
    // Check cost: Buy Materials (5) + Vacuum Hull (5) + Outboard Engine (3) + Basic Interior (2) + Launch (1) = 16 days
    expect(result.totalCost).toBe(16);
  });

  // Scenario 2: Materials already available
  it('should resolve Scenario 2 (materials available): skip Buy Materials', () => {
    baseState.materialsAvailable = true;
    const result = runAStar(baseState, SHIPYARD_ACTIONS, 'shipyard');
    
    expect(result.success).toBe(true);
    
    const actionNames = result.solutionActions.map(a => a.name);
    
    expect(actionNames).not.toContain('Buy Materials');
    expect(actionNames).toContain('Build Vacuum Hull');
    
    // Vacuum Hull (5) + Outboard Engine (3) + Basic Interior (2) + Launch (1) = 11 days
    expect(result.totalCost).toBe(11);
  });

  // Scenario 3: Low budget
  it('should resolve Scenario 3 (low budget = 50): avoid Luxury Interior and use Manual Hull', () => {
    baseState.budget = 50;
    const result = runAStar(baseState, SHIPYARD_ACTIONS, 'shipyard');
    
    expect(result.success).toBe(true);
    
    const actionNames = result.solutionActions.map(a => a.name);
    expect(actionNames).not.toContain('Luxury Interior (Greedy Trap)');
    expect(actionNames).toContain('Build Manual Hull'); // Selected because of lower budget cost than Vacuum Hull (10 vs 30)
    expect(result.totalBudgetSpent).toBeLessThanOrEqual(50);
  });

  // Scenario 4: Greedy search
  it('should fall into the Luxury Interior greedy trap when using Greedy Best-First Search', () => {
    // Increase budget to 200 so the greedy search can afford the luxury interior path
    baseState.budget = 200;
    
    const result = runGreedy(baseState, SHIPYARD_ACTIONS, 'shipyard');
    
    expect(result.success).toBe(true);
    
    const actionNames = result.solutionActions.map(a => a.name);
    expect(actionNames).toContain('Luxury Interior (Greedy Trap)');
    
    // Greedy path: Premade Hull (20) + Outboard (3) + Luxury Interior (12) + Launch (1) = 36 days.
    // (Under Greedy Best First, Premade Hull is expanded first due to low h(16) vs Buy Materials h(31)).
    expect(result.totalCost).toBe(36);
  });
});
