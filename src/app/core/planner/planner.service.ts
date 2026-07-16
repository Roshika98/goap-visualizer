import { Injectable, signal, computed } from '@angular/core';
import { WorldState, DEFAULT_WORLD_STATE } from '../models/world-state';
import { Action } from '../models/action';
import { SHIPYARD_ACTIONS } from '../actions/shipyard-actions';
import { SearchResult, SearchStep } from '../search/search-types';
import { runBFS } from '../search/bfs';
import { runDFS } from '../search/dfs';
import { runUCS } from '../search/uniform-cost';
import { runGreedy } from '../search/greedy';
import { runAStar } from '../search/astar';
import { HeuristicType } from '../search/heuristic';
import { generateFullSearchTree } from '../search/search-engine';

export type AlgorithmType = 'BFS' | 'DFS' | 'UCS' | 'GREEDY' | 'ASTAR';

@Injectable({
  providedIn: 'root'
})
export class PlannerService {
  // State Signals
  readonly initialWorldState = signal<WorldState>({ ...DEFAULT_WORLD_STATE });
  readonly selectedAlgorithm = signal<AlgorithmType>('ASTAR');
  readonly heuristicType = signal<HeuristicType>('shipyard');
  
  readonly searchResult = signal<SearchResult | null>(null);
  readonly currentStepIndex = signal<number>(-1);
  readonly isPlaying = signal<boolean>(false);
  readonly playbackSpeed = signal<number>(800); // milliseconds

  private playIntervalId: ReturnType<typeof setInterval> | null = null;
  private plannerRunId = 0;

  // Computed Signals
  readonly isSearchExecuted = computed(() => this.searchResult() !== null);
  
  readonly steps = computed<SearchStep[]>(() => {
    const result = this.searchResult();
    return result ? result.steps : [];
  });

  readonly currentStep = computed<SearchStep | null>(() => {
    const stepsList = this.steps();
    const idx = this.currentStepIndex();
    if (idx >= 0 && idx < stepsList.length) {
      return stepsList[idx];
    }
    return null;
  });

  readonly isAtStart = computed(() => this.currentStepIndex() <= 0);
  readonly isAtEnd = computed(() => {
    const stepsList = this.steps();
    return stepsList.length === 0 || this.currentStepIndex() >= stepsList.length - 1;
  });

  readonly solutionPath = computed<string[]>(() => {
    const result = this.searchResult();
    return result ? result.solutionPath : [];
  });

  readonly solutionActions = computed<Action[]>(() => {
    const result = this.searchResult();
    return result ? result.solutionActions : [];
  });

  readonly success = computed(() => {
    const result = this.searchResult();
    return result ? result.success : false;
  });

  readonly totalCost = computed(() => {
    const result = this.searchResult();
    return result ? result.totalCost : 0;
  });

  readonly totalBudgetSpent = computed(() => {
    const result = this.searchResult();
    return result ? result.totalBudgetSpent : 0;
  });

  readonly nodeCount = computed(() => {
    const result = this.searchResult();
    return result ? result.nodes.length : 0;
  });

  readonly edgeCount = computed(() => {
    const result = this.searchResult();
    return result ? result.edges.length : 0;
  });

  /**
   * Creates an isolated snapshot of the user-configured initial world state.
   */
  private createPlanningSnapshot(): WorldState {
    return {
      ...this.initialWorldState(),
      daysPassed: 0,
    };
  }

  /**
   * Triggers the planning search space generation and saves the result trace.
   */
  runPlanner(): void {
    this.stopAutoPlay();

    const runId = ++this.plannerRunId;
    const state = this.createPlanningSnapshot();
    const algorithm = this.selectedAlgorithm();
    const heuristic = this.heuristicType();

    let searchTrace: SearchResult;

    switch (algorithm) {
      case 'BFS':
        searchTrace = runBFS(state, SHIPYARD_ACTIONS);
        break;
      case 'DFS':
        searchTrace = runDFS(state, SHIPYARD_ACTIONS);
        break;
      case 'UCS':
        searchTrace = runUCS(state, SHIPYARD_ACTIONS);
        break;
      case 'GREEDY':
        searchTrace = runGreedy(state, SHIPYARD_ACTIONS, heuristic);
        break;
      case 'ASTAR':
      default:
        searchTrace = runAStar(state, SHIPYARD_ACTIONS, heuristic);
        break;
    }

    if (runId !== this.plannerRunId) {
      return;
    }

    // Build a full reachable graph for the given world state, but keep playback
    // (frontier/explored/current/solution) driven by the selected algorithm trace.
    const graphState = this.createPlanningSnapshot();
    const fullTree = generateFullSearchTree(graphState, SHIPYARD_ACTIONS);

    if (runId !== this.plannerRunId) {
      return;
    }

    const finalResult: SearchResult = {
      ...searchTrace,
      nodes: fullTree.nodes,
      edges: fullTree.edges
    };

    this.searchResult.set(finalResult);

    if (finalResult.steps.length > 0) {
      this.currentStepIndex.set(0);
    } else {
      this.currentStepIndex.set(-1);
    }
  }

  /**
   * Advances the visualization by one step.
   */
  nextStep(): void {
    const idx = this.currentStepIndex();
    const stepsList = this.steps();
    if (idx < stepsList.length - 1) {
      this.currentStepIndex.set(idx + 1);
    } else {
      this.stopAutoPlay();
    }
  }

  /**
   * Backtracks the visualization by one step.
   */
  prevStep(): void {
    const idx = this.currentStepIndex();
    if (idx > 0) {
      this.currentStepIndex.set(idx - 1);
    }
  }

  /**
   * Resets playback step back to the beginning.
   */
  resetPlayback(): void {
    this.stopAutoPlay();
    if (this.steps().length > 0) {
      this.currentStepIndex.set(0);
    }
  }

  /**
   * Starts or pauses the automatic step execution.
   */
  toggleAutoPlay(): void {
    if (this.isPlaying()) {
      this.stopAutoPlay();
    } else {
      this.startAutoPlay();
    }
  }

  private startAutoPlay(): void {
    if (this.isAtEnd()) {
      this.currentStepIndex.set(0);
    }
    
    this.isPlaying.set(true);
    
    if (this.playIntervalId) {
      clearInterval(this.playIntervalId);
    }
    
    this.playIntervalId = setInterval(() => {
      this.nextStep();
    }, this.playbackSpeed());
  }

  private stopAutoPlay(): void {
    this.isPlaying.set(false);
    if (this.playIntervalId) {
      clearInterval(this.playIntervalId);
      this.playIntervalId = null;
    }
  }

  /**
   * Fully resets the planner back to initial state, wiping any search result.
   */
  resetPlanner(): void {
    this.stopAutoPlay();
    this.plannerRunId++;
    this.searchResult.set(null);
    this.currentStepIndex.set(-1);
  }

  /**
   * Updates the initial world state properties.
   */
  updateInitialState(newState: Partial<WorldState>): void {
    this.initialWorldState.update(state => ({
      ...state,
      ...newState
    }));
    this.resetPlanner();
  }
}
