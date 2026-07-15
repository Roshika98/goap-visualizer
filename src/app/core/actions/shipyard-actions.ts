import { Action } from '../models/action';
import { WorldState } from '../models/world-state';

export const SHIPYARD_ACTIONS: Action[] = [
  {
    name: 'Buy Materials',
    cost: 5,
    budgetCost: 10,
    preconditions: { materialsAvailable: false },
    effects: { materialsAvailable: true },
    execute: (s) => ({ ...s, materialsAvailable: true })
  },
  {
    name: 'Use Stored Materials',
    cost: 1,
    budgetCost: 0,
    preconditions: { materialsAvailable: true },
    effects: { materialsAvailable: true },
    execute: (s) => ({ ...s })
  },
  {
    name: 'Build Manual Hull',
    cost: 15,
    budgetCost: 10,
    preconditions: { materialsAvailable: true, hullComplete: false },
    effects: { hullComplete: true },
    execute: (s) => ({ ...s, hullComplete: true })
  },
  {
    name: 'Build Vacuum Hull',
    cost: 5,
    budgetCost: 30,
    preconditions: { materialsAvailable: true, hullComplete: false },
    effects: { hullComplete: true },
    execute: (s) => ({ ...s, hullComplete: true })
  },
  {
    name: 'Premade Hull Purchase',
    cost: 20,
    budgetCost: 50,
    preconditions: { hullComplete: false },
    effects: { hullComplete: true },
    execute: (s) => ({ ...s, hullComplete: true })
  },
  {
    name: 'Install Outboard Engine',
    cost: 3,
    budgetCost: 10,
    preconditions: { hullComplete: true, engineInstalled: false },
    effects: { engineInstalled: true },
    execute: (s) => ({ ...s, engineInstalled: true })
  },
  {
    name: 'Install Inboard Engine',
    cost: 10,
    budgetCost: 30,
    preconditions: { hullComplete: true, engineInstalled: false },
    effects: { engineInstalled: true },
    execute: (s) => ({ ...s, engineInstalled: true })
  },
  {
    name: 'Basic Interior',
    cost: 2,
    budgetCost: 5,
    preconditions: { interiorComplete: false },
    effects: { interiorComplete: true, interiorType: 'basic' },
    execute: (s) => ({ ...s, interiorComplete: true, interiorType: 'basic' })
  },
  {
    name: 'Premium Interior',
    cost: 6,
    budgetCost: 15,
    preconditions: { interiorComplete: false },
    effects: { interiorComplete: true, interiorType: 'premium' },
    execute: (s) => ({ ...s, interiorComplete: true, interiorType: 'premium' })
  },
  {
    name: 'Luxury Interior (Greedy Trap)',
    cost: 12,
    budgetCost: 80,
    preconditions: { interiorComplete: false },
    effects: { interiorComplete: true, interiorType: 'luxury' },
    execute: (s) => ({ ...s, interiorComplete: true, interiorType: 'luxury' })
  },
  {
    name: 'Launch Boat',
    cost: 1,
    budgetCost: 0,
    preconditions: { hullComplete: true, engineInstalled: true, interiorComplete: true, boatReady: false },
    effects: { boatReady: true },
    execute: (s) => ({ ...s, boatReady: true })
  }
];
