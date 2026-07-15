import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlannerService, AlgorithmType } from '../../core/planner/planner.service';
import { WorldEditorComponent } from '../world-editor/world-editor.component';
import { GraphViewerComponent } from '../graph-viewer/graph-viewer.component';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, FormsModule, WorldEditorComponent, GraphViewerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host
      display: block
      width: 100%
      height: 100%
  `],
  template: `
    <div class="app-container">
      
      <!-- Premium App Header -->
      <header class="app-header">
        <div class="header-brand">
          <div class="brand-icon-wrapper">
            <!-- Ship Icon -->
            <svg style="width: 24px; height: 24px; fill: none; stroke: currentColor;" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
            </svg>
          </div>
          <div>
            <h1 class="brand-title">GOAP Shipyard Planning Visualizer</h1>
            <span class="brand-subtitle">Goal-Oriented Action Planning Search Space Explorer</span>
          </div>
        </div>
        
        <div class="header-status">
          <span class="status-dot"></span>
          <span>Goal: [boatReady: true]</span>
        </div>
      </header>

      <!-- Main Layout Container -->
      <main class="main-layout">
        
        <!-- Left Side: Controls & Editor -->
        <div class="column-left">
          
          <!-- World State Editor -->
          <app-world-editor></app-world-editor>

          <!-- Search Options Panel -->
          <div class="glass-card">
            <h2 class="card-header-title">
              <span class="card-title-indicator"></span>
              Search Parameters
            </h2>

            <!-- Algorithm selection -->
            <div class="form-group" style="margin-bottom: 16px;">
              <label class="form-label">
                Select Search Algorithm
              </label>
              <div class="param-option-list">
                <div 
                  (click)="selectAlgorithm('ASTAR')"
                  class="param-option-card"
                  [class.active]="selectedAlgorithm() === 'ASTAR'"
                >
                  <div class="option-details">
                    <span class="option-title">A* Search</span>
                    <span class="option-desc">f(n) = g(n) + h(n) — Optimal path</span>
                  </div>
                  <div class="radio-circle">
                    @if (selectedAlgorithm() === 'ASTAR') {
                      <span class="radio-dot"></span>
                    }
                  </div>
                </div>

                <div 
                  (click)="selectAlgorithm('GREEDY')"
                  class="param-option-card"
                  [class.active]="selectedAlgorithm() === 'GREEDY'"
                >
                  <div class="option-details">
                    <span class="option-title">Greedy Best-First</span>
                    <span class="option-desc">f(n) = h(n) — Luxury Trap demo</span>
                  </div>
                  <div class="radio-circle">
                    @if (selectedAlgorithm() === 'GREEDY') {
                      <span class="radio-dot"></span>
                    }
                  </div>
                </div>

                <div 
                  (click)="selectAlgorithm('UCS')"
                  class="param-option-card"
                  [class.active]="selectedAlgorithm() === 'UCS'"
                >
                  <div class="option-details">
                    <span class="option-title">Uniform Cost Search</span>
                    <span class="option-desc">f(n) = g(n) — Dijkstra Search</span>
                  </div>
                  <div class="radio-circle">
                    @if (selectedAlgorithm() === 'UCS') {
                      <span class="radio-dot"></span>
                    }
                  </div>
                </div>

                <div 
                  (click)="selectAlgorithm('BFS')"
                  class="param-option-card"
                  [class.active]="selectedAlgorithm() === 'BFS'"
                >
                  <div class="option-details">
                    <span class="option-title">Breadth-First (BFS)</span>
                    <span class="option-desc">Queue — Explores level-by-level</span>
                  </div>
                  <div class="radio-circle">
                    @if (selectedAlgorithm() === 'BFS') {
                      <span class="radio-dot"></span>
                    }
                  </div>
                </div>

                <div 
                  (click)="selectAlgorithm('DFS')"
                  class="param-option-card"
                  [class.active]="selectedAlgorithm() === 'DFS'"
                >
                  <div class="option-details">
                    <span class="option-title">Depth-First (DFS)</span>
                    <span class="option-desc">Stack — Explores deep paths first</span>
                  </div>
                  <div class="radio-circle">
                    @if (selectedAlgorithm() === 'DFS') {
                      <span class="radio-dot"></span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <!-- Heuristic configuration (Only for A* and Greedy) -->
            @if (selectedAlgorithm() === 'ASTAR' || selectedAlgorithm() === 'GREEDY') {
              <div class="form-group" style="padding-top: 16px; border-top: 1px solid var(--border-color); margin-bottom: 16px;">
                <label class="form-label">Heuristic Strategy</label>
                <div class="grid-toggle">
                  <button 
                    (click)="selectHeuristic('shipyard')"
                    class="btn-toggle"
                    [class.active]="heuristicType() === 'shipyard'"
                  >
                    Shipyard Heuristic
                  </button>
                  <button 
                    (click)="selectHeuristic('zero')"
                    class="btn-toggle"
                    [class.active]="heuristicType() === 'zero'"
                  >
                    Zero Heuristic
                  </button>
                </div>
              </div>
            }

            <button (click)="triggerSearch()" class="btn-submit">
              <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 20 20">
                <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" fill-rule="evenodd"></path>
              </svg>
              Start Plan Search
            </button>
          </div>

        </div>

        <!-- Center Column: Graph Visualization (takes most space) -->
        <div class="column-center">

          <!-- Playback Navigation Panel -->
          @if (isSearchExecuted()) {
            <div class="playback-panel">
              
              <!-- Left: Playback step details -->
              <div class="step-counter-wrapper">
                <span class="step-badge">
                  Step {{ currentStepIndex() + 1 }} / {{ steps().length }}
                </span>
                <span class="step-node-text">
                  Expanding node: <strong style="color: var(--text-primary);">{{ currentStep() ? currentStep()!.currentNodeId : 'None' }}</strong>
                </span>
              </div>

              <!-- Center: Control buttons -->
              <div class="playback-controls">
                <button 
                  (click)="prevStep()"
                  [disabled]="isAtStart()"
                  class="btn-circle"
                  title="Previous Step"
                >
                  <svg style="width: 18px; height: 18px; fill: none; stroke: currentColor;" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>
                </button>

                <button (click)="toggleAutoPlay()" class="btn-play-pause">
                  @if (isPlaying()) {
                    <svg style="width: 14px; height: 14px; fill: currentColor;" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                    Pause
                  } @else {
                    <svg style="width: 14px; height: 14px; fill: currentColor;" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    Auto Play
                  }
                </button>

                <button 
                  (click)="nextStep()"
                  [disabled]="isAtEnd()"
                  class="btn-circle"
                  title="Next Step"
                >
                  <svg style="width: 18px; height: 18px; fill: none; stroke: currentColor;" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
                </button>

                <button (click)="resetPlayback()" class="btn-restart">
                  Restart
                </button>
              </div>

              <!-- Right: Speed controls -->
              <div class="speed-controller">
                <span>Speed:</span>
                <input 
                  type="range" 
                  min="200" 
                  max="2000" 
                  step="200"
                  [ngModel]="playbackSpeed()"
                  (ngModelChange)="updatePlaybackSpeed($event)"
                  class="speed-slider"
                />
                <span class="speed-val">
                  {{ playbackSpeed() }}ms
                </span>
              </div>

            </div>
          } @else {
            <div class="awaiting-overlay">
              🚀 Awaiting search initiation. Click <strong>Start Plan Search</strong> on the left to dynamically generate the search graph and trace how planners explore the states.
            </div>
          }

          <!-- Cytoscape Graph Canvas -->
          <div class="canvas-wrapper">
            <app-graph-viewer></app-graph-viewer>
          </div>

        </div>

        <!-- Right Column: Logs, Queue & Solution -->
        <div class="column-info">
          @if (isSearchExecuted()) {
            
            <!-- Status Box -->
            <div class="glass-card" style="padding: 16px;">
              <h3 class="panel-section-title" style="margin-bottom: 8px;">Step Status Log</h3>
              <div class="status-box">
                <span class="status-arrow">►</span>
                <p style="color: var(--text-primary);">
                  {{ currentStep() ? currentStep()!.statusText : 'Step trace initialization...' }}
                </p>
              </div>
            </div>

            <!-- Frontier/Open Set Details -->
            <div class="glass-card" style="padding: 16px;">
              <div class="panel-title-row">
                <h3 class="panel-section-title">
                  Frontier Queue
                </h3>
                <span class="panel-header-badge">
                  Size: {{ currentStep() ? currentStep()!.openSet.length : 0 }}
                </span>
              </div>

              <div class="queue-scroller">
                @if (currentStep() && currentStep()!.openSet.length > 0) {
                  @for (item of currentStep()!.openSet; track item.id; let first = $first) {
                    <div class="queue-item-card" [class.is-first]="first">
                      <div class="queue-item-left">
                        <span class="queue-item-dot"></span>
                        <span class="queue-node-id">{{ item.id }}</span>
                        <span class="queue-node-label">{{ item.stateLabel }}</span>
                      </div>
                      
                      <div class="queue-scores">
                        @if (selectedAlgorithm() === 'ASTAR') {
                          <span>f = <strong class="score-highlight">{{ item.f }}</strong> <span style="font-size: 8px;">(g:{{item.g}} + h:{{item.h}})</span></span>
                        } @else if (selectedAlgorithm() === 'GREEDY') {
                          <span>h = <strong class="score-highlight">{{ item.h }}</strong></span>
                        } @else if (selectedAlgorithm() === 'UCS') {
                          <span>g = <strong class="score-highlight">{{ item.g }}</strong></span>
                        } @else {
                          <span>Depth-ordered</span>
                        }
                      </div>
                    </div>
                  }
                } @else {
                  <div style="text-align: center; padding: 24px; font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">
                    Frontier is empty. Search has terminated.
                  </div>
                }
              </div>
            </div>

            <!-- Final solution plan -->
            <div class="glass-card" style="padding: 16px;">
              
              <div class="panel-title-row">
                <h3 class="panel-section-title">Planned Solution</h3>
                @if (success()) {
                  <span class="panel-header-badge" style="background-color: rgba(16, 185, 129, 0.15); border-color: rgba(16, 185, 129, 0.3); color: #34d399; font-weight: 700;">
                    SOLVED
                  </span>
                } @else {
                  <span class="panel-header-badge" style="background-color: rgba(239, 68, 68, 0.15); border-color: rgba(239, 68, 68, 0.3); color: #f87171; font-weight: 700;">
                    FAILED
                  </span>
                }
              </div>

              <div class="solution-panel-content">
                @if (success()) {
                  <div style="display: flex; flex-direction: column; justify-content: space-between; flex: 1;">
                    
                    <!-- Action sequence -->
                    <div class="solution-actions-list">
                      @for (act of solutionActions(); track act.name; let idx = $index) {
                        <div class="solution-action-card">
                          <span class="action-index-badge">
                            {{ idx + 1 }}
                          </span>
                          <div class="action-detail-wrapper">
                            <div class="action-name">{{ act.name }}</div>
                            <div class="action-costs">
                              cost: {{ act.cost }} days | budget: {{ act.budgetCost }} $
                            </div>
                          </div>
                        </div>
                      }
                    </div>

                    <!-- Stats Summary -->
                    <div class="solution-summary-stats">
                      <div class="stat-row">
                        <span>Optimal Plan Duration:</span>
                        <span class="stat-value-emerald">{{ totalCost() }} days</span>
                      </div>
                      <div class="stat-row">
                        <span>Total Budget Consumed:</span>
                        <span class="stat-value-sky">{{ totalBudgetSpent() }} $</span>
                      </div>
                      <div class="stat-divider"></div>
                      <div class="stat-row" style="color: var(--text-muted);">
                        <span>Total State Nodes:</span>
                        <span>{{ nodeCount() }}</span>
                      </div>
                      <div class="stat-row" style="color: var(--text-muted);">
                        <span>Iterations Evaluated:</span>
                        <span>{{ steps().length }}</span>
                      </div>
                    </div>

                  </div>
                } @else {
                  <div class="solution-failed-wrapper">
                    <!-- Alert Icon -->
                    <svg class="fail-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                    </svg>
                    <p class="fail-title">No Valid Action Plan</p>
                    <p class="fail-desc">
                      The search algorithm could not satisfy the goal conditions under the current shipyard constraints. Check preconditions or budget resources.
                    </p>
                  </div>
                }
              </div>

            </div>

          } @else {
            <div class="awaiting-overlay" style="font-size: 0.8rem;">
              📊 Search results, frontier queue, and planned solution will appear here after running a search.
            </div>
          }
        </div>

      </main>

    </div>
  `
})
export class DashboardComponent {
  private readonly plannerService = inject(PlannerService);

  readonly selectedAlgorithm = this.plannerService.selectedAlgorithm;
  readonly heuristicType = this.plannerService.heuristicType;
  readonly searchResult = this.plannerService.searchResult;
  readonly currentStepIndex = this.plannerService.currentStepIndex;
  readonly isPlaying = this.plannerService.isPlaying;
  readonly playbackSpeed = this.plannerService.playbackSpeed;
  
  readonly isSearchExecuted = this.plannerService.isSearchExecuted;
  readonly steps = this.plannerService.steps;
  readonly currentStep = this.plannerService.currentStep;
  readonly isAtStart = this.plannerService.isAtStart;
  readonly isAtEnd = this.plannerService.isAtEnd;
  readonly solutionActions = this.plannerService.solutionActions;
  readonly success = this.plannerService.success;
  readonly totalCost = this.plannerService.totalCost;
  readonly totalBudgetSpent = this.plannerService.totalBudgetSpent;
  readonly nodeCount = this.plannerService.nodeCount;
  readonly edgeCount = this.plannerService.edgeCount;

  selectAlgorithm(alg: AlgorithmType): void {
    this.plannerService.selectedAlgorithm.set(alg);
    this.plannerService.resetPlanner();
  }

  selectHeuristic(type: 'shipyard' | 'zero'): void {
    this.plannerService.heuristicType.set(type);
    this.plannerService.resetPlanner();
  }

  triggerSearch(): void {
    this.plannerService.runPlanner();
  }

  prevStep(): void {
    this.plannerService.prevStep();
  }

  nextStep(): void {
    this.plannerService.nextStep();
  }

  toggleAutoPlay(): void {
    this.plannerService.toggleAutoPlay();
  }

  resetPlayback(): void {
    this.plannerService.resetPlayback();
  }

  updatePlaybackSpeed(speed: number): void {
    this.plannerService.playbackSpeed.set(speed);
  }
}
