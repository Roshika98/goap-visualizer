import { describe, it, expect, beforeEach } from 'vitest';
import { WorldState } from '../models/world-state';
import { runAStar } from './astar';
import { runGreedy } from './greedy';
import { SHIPYARD_ACTIONS } from '../actions/shipyard-actions';

describe('GOAP Search Algorithms Scenarios', () => {
  let baseState: WorldState;

  beforeEach(() => {
    baseState = {
      materialsAvailable: false,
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
