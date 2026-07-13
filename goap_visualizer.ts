import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import cytoscape, { ElementDefinition, StylesheetStyle } from 'cytoscape';

const START_NODE_ID = 'idle';
const GOAL_NODE_ID = 'fire_built';

// Mock Heuristics for A* (Guess of distance to goal)
const HEURISTICS: Record<string, number> = {
  'idle': 10,
  'has_axe': 8,
  'has_matches': 6,
  'has_twigs': 7,
  'has_wood': 4,
  'has_kindling': 3,
  'shelter_built': 10, // Dead end regarding the fire
  'fire_built': 0
};

const GRAPH_NODES: ElementDefinition[] = [
  { data: { id: 'idle', label: 'Idle' } },
  { data: { id: 'has_axe', label: 'Has Axe' } },
  { data: { id: 'has_wood', label: 'Has Wood' } },
  { data: { id: 'has_twigs', label: 'Has Twigs' } },
  { data: { id: 'has_matches', label: 'Has Matches' } },
  { data: { id: 'has_kindling', label: 'Has Kindling' } },
  { data: { id: 'fire_built', label: 'Fire Built' } },
  { data: { id: 'shelter_built', label: 'Shelter Built' } },
];

const GRAPH_EDGES: ElementDefinition[] = [
  { data: { id: 'e1', source: 'idle', target: 'has_axe', label: 'Get Axe (2)', cost: 2 } },
  { data: { id: 'e2', source: 'idle', target: 'has_matches', label: 'Find Matches (1)', cost: 1 } },
  { data: { id: 'e3', source: 'idle', target: 'has_twigs', label: 'Gather Twigs (3)', cost: 3 } },
  { data: { id: 'e4', source: 'has_axe', target: 'has_wood', label: 'Chop Wood (5)', cost: 5 } },
  { data: { id: 'e5', source: 'idle', target: 'has_wood', label: 'Buy Wood (10)', cost: 10 } },
  { data: { id: 'e6', source: 'has_twigs', target: 'has_kindling', label: 'Prep Kindling (2)', cost: 2 } },
  { data: { id: 'e7', source: 'has_wood', target: 'fire_built', label: 'Build Fire (3)', cost: 3 } },
  { data: { id: 'e8', source: 'has_kindling', target: 'fire_built', label: 'Start Small Fire (4)', cost: 4 } },
  { data: { id: 'e9', source: 'has_matches', target: 'fire_built', label: 'Light Fire (8)', cost: 8 } },
  { data: { id: 'e10', source: 'has_wood', target: 'shelter_built', label: 'Build Shelter (6)', cost: 6 } },
  { data: { id: 'e11', source: 'has_axe', target: 'has_twigs', label: 'Cut Branches (4)', cost: 4 } },
];

const CYTOSCAPE_STYLES: StylesheetStyle[] = [
  {
    selector: 'node',
    style: {
      'background-color': '#2d2d44',
      'border-width': 2,
      'border-color': '#4a4a6a',
      'label': 'data(label)',
      'color': '#ffffff',
      'font-size': '13px',
      'font-family': 'Inter, sans-serif',
      'font-weight': 500,
      'text-valign': 'center',
      'text-halign': 'center',
      'width': 80,
      'height': 80,
      'text-wrap': 'wrap',
      'text-max-width': '75px',
      'transition-property': 'background-color, border-color, border-width, color',
      'transition-duration': 300,
    },
  },
  {
    selector: 'edge',
    style: {
      'width': 2,
      'line-color': '#4a4a6a',
      'target-arrow-color': '#4a4a6a',
      'target-arrow-shape': 'triangle',
      'curve-style': 'bezier',
      'label': 'data(label)',
      'font-size': '11px',
      'font-family': 'Inter, sans-serif',
      'color': '#8888aa',
      'text-rotation': 'autorotate',
      'text-margin-y': -15,
      'text-background-color': '#111827',
      'text-background-opacity': 0.8,
      'text-background-padding': '4px',
      'transition-property': 'line-color, target-arrow-color, width, color',
      'transition-duration': 300,
    },
  },
  {
    selector: '.start-node',
    style: {
      'background-color': '#064e3b',
      'border-color': '#10b981',
      'border-width': 3,
    },
  },
  {
    selector: '.goal-node',
    style: {
      'background-color': '#7f1d1d',
      'border-color': '#ef4444',
      'border-width': 3,
    },
  },
  // The 'Currently Exploring' State
  {
    selector: '.highlighted',
    style: {
      'background-color': '#fbbf24',
      'border-color': '#f59e0b',
      'border-width': 4,
      'color': '#111827',
    },
  },
  {
    selector: 'edge.highlighted',
    style: {
      'line-color': '#fbbf24',
      'target-arrow-color': '#fbbf24',
      'width': 4,
      'color': '#fbbf24',
    },
  },
  // The 'Fully Explored' State
  {
    selector: '.explored',
    style: {
      'background-color': '#1e3a8a',
      'border-color': '#3b82f6',
      'border-width': 3,
      'color': '#ffffff',
    },
  },
  {
    selector: 'edge.explored',
    style: {
      'line-color': '#3b82f6',
      'target-arrow-color': '#3b82f6',
      'width': 3,
      'color': '#3b82f6',
    },
  },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col h-screen w-full bg-gray-900 text-gray-100 font-sans">
      
      <!-- Top Control Panel -->
      <div class="flex-none bg-gray-800 border-b border-gray-700 p-4 shadow-md z-10">
        <div class="max-w-7xl mx-auto">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            <div class="flex flex-col">
              <h1 class="text-2xl font-bold text-blue-400 tracking-tight">GOAP Visualizer</h1>
              <span class="text-sm text-gray-400">Search Algorithm Explorer</span>
            </div>

            <div class="flex items-center gap-3">
              <div class="flex flex-col">
                <label class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Algorithm</label>
                <select 
                  [(ngModel)]="selectedAlgorithm" 
                  class="bg-gray-900 border border-gray-700 text-gray-200 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none transition-colors">
                  <option value="BFS">BFS — Breadth-First Search</option>
                  <option value="DFS">DFS — Depth-First Search</option>
                  <option value="ASTAR">A* — Heuristic Search</option>
                </select>
              </div>

              <button 
                (click)="runTraversal()" 
                [disabled]="isRunning"
                class="mt-5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg text-sm px-5 py-2.5 flex items-center gap-2 transition-colors focus:ring-4 focus:ring-indigo-900 outline-none">
                <svg *ngIf="!isRunning" class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" fill-rule="evenodd"></path></svg>
                <svg *ngIf="isRunning" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                {{ isRunning ? 'Running...' : 'Run Traversal' }}
              </button>

              <button 
                (click)="resetGraph()" 
                [disabled]="isRunning"
                class="mt-5 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed text-gray-200 font-medium rounded-lg text-sm px-5 py-2.5 transition-colors outline-none">
                Reset
              </button>
            </div>
          </div>

          <!-- Status and Legend -->
          <div class="mt-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-900 rounded-lg p-3 border border-gray-700">
            <div class="flex items-center gap-4 text-xs font-medium text-gray-400">
              <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-emerald-600 border border-emerald-400"></span> Start (Idle)</div>
              <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-red-800 border border-red-500"></span> Goal (Fire Built)</div>
              <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-yellow-400 border border-yellow-300"></span> Exploring</div>
              <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-blue-800 border border-blue-400"></span> Explored</div>
            </div>
            <div class="text-sm font-mono text-gray-300 flex items-center gap-2">
               <span class="text-blue-400">►</span> {{ statusMessage }}
            </div>
          </div>
        </div>
      </div>

      <!-- Cytoscape Graph Container -->
      <div class="flex-1 relative w-full overflow-hidden bg-[#0f111a]">
        <div #cyContainer class="absolute inset-0 w-full h-full"></div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; height: 100vh; width: 100vw; overflow: hidden; }
  `]
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('cyContainer', { static: true }) cyContainer!: ElementRef;
  
  private cy!: cytoscape.Core;
  private animationTimer: any;
  private stepsToAnimate: { edgeId: string | null, nodeId: string }[] = [];
  
  selectedAlgorithm: 'BFS' | 'DFS' | 'ASTAR' = 'BFS';
  isRunning: boolean = false;
  statusMessage: string = 'Awaiting traversal...';

  ngAfterViewInit(): void {
    this.initCytoscape();
  }

  ngOnDestroy(): void {
    if (this.animationTimer) clearInterval(this.animationTimer);
    if (this.cy) this.cy.destroy();
  }

  private initCytoscape(): void {
    const container = this.cyContainer.nativeElement;

    this.cy = cytoscape({
      container,
      elements: [...GRAPH_NODES, ...GRAPH_EDGES],
      style: CYTOSCAPE_STYLES,
      // Change to physics-based layout (COSE) to create a readable Web instead of a straight line
      layout: {
        name: 'cose',
        animate: true,
        animationDuration: 1000,
        nodeDimensionsIncludeLabels: true,
        randomize: true,
        componentSpacing: 120, // Forces branches apart
        nodeRepulsion: () => 300000, // Magnetic repulsion
        edgeElasticity: () => 50,    // Spring tension
        gravity: 80
      },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
    });

    // Mark structural nodes
    this.cy.$(`#${START_NODE_ID}`).addClass('start-node');
    this.cy.$(`#${GOAL_NODE_ID}`).addClass('goal-node');

    // Run layout and fit
    this.cy.layout({ name: 'cose' } as any).run();
  }

  resetGraph(): void {
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
      this.animationTimer = null;
    }
    this.isRunning = false;
    this.statusMessage = 'Graph reset. Awaiting traversal...';
    
    // Strip dynamic classes
    this.cy.elements().removeClass('highlighted explored');
  }

  runTraversal(): void {
    this.resetGraph();
    this.isRunning = true;
    this.stepsToAnimate = [];
    this.statusMessage = `Initializing ${this.selectedAlgorithm}...`;

    const rootNode = this.cy.$(`#${START_NODE_ID}`);

    if (this.selectedAlgorithm === 'BFS') {
      this.generateBfsSteps(rootNode);
    } else if (this.selectedAlgorithm === 'DFS') {
      this.generateDfsSteps(rootNode);
    } else if (this.selectedAlgorithm === 'ASTAR') {
      this.generateAStarSteps();
    }

    this.animateSteps();
  }

  // Uses Cytoscape's built-in BFS, but captures the VISIT event to build our animation queue!
  private generateBfsSteps(root: cytoscape.NodeCollection): void {
    this.cy.elements().bfs({
      roots: root,
      directed: true,
      visit: (v, e, u, i, depth) => {
        this.stepsToAnimate.push({
          nodeId: v.id(),
          edgeId: e ? e.id() : null
        });
        // Stop evaluating if we hit our target (optional, but realistic)
        if (v.id() === GOAL_NODE_ID) return false;
        return true; 
      }
    });
  }

  // Uses Cytoscape's built-in DFS, capturing the VISIT event.
  private generateDfsSteps(root: cytoscape.NodeCollection): void {
    this.cy.elements().dfs({
      roots: root,
      directed: true,
      visit: (v, e, u, i, depth) => {
        this.stepsToAnimate.push({
          nodeId: v.id(),
          edgeId: e ? e.id() : null
        });
        if (v.id() === GOAL_NODE_ID) return false;
        return true; 
      }
    });
  }

  /* STREAMING_CHUNK: Custom A* Implementation for Live Traversal Tracking */
  // Cytoscape's A* only returns the final shortest path. To show the actual
  // "decision making" process, we implement a lightweight A* here to yield steps.
  private generateAStarSteps(): void {
    interface AStarNode { id: string; f: number; g: number; parentEdge: string | null; }
    
    const openSet: AStarNode[] = [{ id: START_NODE_ID, f: 0, g: 0, parentEdge: null }];
    const closedSet = new Set<string>();

    while (openSet.length > 0) {
      // Sort open set by lowest f-score (Min-Heap simulation)
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift()!;

      if (closedSet.has(current.id)) continue;
      closedSet.add(current.id);

      // Record this visit for the animation!
      this.stepsToAnimate.push({ nodeId: current.id, edgeId: current.parentEdge });

      if (current.id === GOAL_NODE_ID) {
        break; // Goal reached
      }

      // Expand neighbors
      const nodeElement = this.cy.$(`#${current.id}`);
      const outgoingEdges = nodeElement.outgoers('edge');

      outgoingEdges.forEach(edge => {
        const targetId = edge.target().id();
        if (!closedSet.has(targetId)) {
          const cost = edge.data('cost') || 1;
          const gScore = current.g + cost;
          const hScore = HEURISTICS[targetId] || 0; // H() function
          const fScore = gScore + hScore;           // F() = G() + H()

          openSet.push({ id: targetId, f: fScore, g: gScore, parentEdge: edge.id() });
        }
      });
    }
  }

  private animateSteps(): void {
    let index = 0;
    let prevNode: cytoscape.NodeCollection | null = null;
    let prevEdge: cytoscape.EdgeCollection | null = null;

    this.animationTimer = setInterval(() => {
      // 1. Move previous elements to 'Explored' state
      if (prevNode) prevNode.removeClass('highlighted').addClass('explored');
      if (prevEdge) prevEdge.removeClass('highlighted').addClass('explored');

      // 2. Check if animation is finished
      if (index >= this.stepsToAnimate.length) {
        clearInterval(this.animationTimer);
        this.animationTimer = null;
        this.isRunning = false;
        
        const finalNodeId = this.stepsToAnimate[this.stepsToAnimate.length - 1].nodeId;
        if (finalNodeId === GOAL_NODE_ID) {
          this.statusMessage = `${this.selectedAlgorithm} successfully reached the Goal!`;
        } else {
          this.statusMessage = `${this.selectedAlgorithm} exhausted all options. Goal not reached.`;
        }
        return;
      }

      // 3. Highlight the current step
      const step = this.stepsToAnimate[index];
      const currNode = this.cy.$(`#${step.nodeId}`);
      const currEdge = step.edgeId ? this.cy.$(`#${step.edgeId}`) : null;

      currNode.addClass('highlighted');
      if (currEdge) currEdge.addClass('highlighted');

      // 4. Update UI Text
      const costText = currEdge ? ` (Cost: ${currEdge.data('cost')})` : '';
      this.statusMessage = `Evaluating: [${currNode.data('label')}]${costText}`;

      // 5. Store for next iteration
      prevNode = currNode;
      prevEdge = currEdge;
      index++;
    }, 600); // 600ms per frame for a nice readable pacing
  }
}