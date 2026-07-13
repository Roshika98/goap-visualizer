import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  ElementRef,
  viewChild,
  DestroyRef,
  inject,
  afterNextRender,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import cytoscape from 'cytoscape';
import type { Core, ElementDefinition, CollectionReturnValue } from 'cytoscape';
import { Subscription, interval, take, concatMap, delay, of } from 'rxjs';

// ── Type augmentation for aStar (missing from @types/cytoscape) ──────────────
interface AStarOptions {
  root: string;
  goal: string;
  weight: (edge: cytoscape.EdgeSingular) => number;
  heuristic: (node: cytoscape.NodeSingular) => number;
  directed?: boolean;
}

interface AStarResult {
  found: boolean;
  distance: number;
  path: CollectionReturnValue;
  steps: number;
}

type AlgorithmType = 'BFS' | 'DFS' | 'A*';

// ── Graph data ───────────────────────────────────────────────────────────────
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
  { data: { id: 'e1', source: 'idle', target: 'has_axe', label: 'Get Axe', cost: 2 } },
  { data: { id: 'e2', source: 'idle', target: 'has_matches', label: 'Find Matches', cost: 1 } },
  { data: { id: 'e3', source: 'idle', target: 'has_twigs', label: 'Gather Twigs', cost: 3 } },
  { data: { id: 'e4', source: 'has_axe', target: 'has_wood', label: 'Chop Wood', cost: 5 } },
  { data: { id: 'e5', source: 'idle', target: 'has_wood', label: 'Buy Wood', cost: 10 } },
  { data: { id: 'e6', source: 'has_twigs', target: 'has_kindling', label: 'Prepare Kindling', cost: 2 } },
  { data: { id: 'e7', source: 'has_wood', target: 'fire_built', label: 'Build Fire', cost: 3 } },
  { data: { id: 'e8', source: 'has_kindling', target: 'fire_built', label: 'Start Small Fire', cost: 4 } },
  { data: { id: 'e9', source: 'has_matches', target: 'fire_built', label: 'Light Fire', cost: 8 } },
  { data: { id: 'e10', source: 'has_wood', target: 'shelter_built', label: 'Build Shelter', cost: 6 } },
  { data: { id: 'e11', source: 'has_axe', target: 'has_twigs', label: 'Cut Branches', cost: 4 } },
];

const START_NODE_ID = 'idle';
const GOAL_NODE_ID = 'fire_built';

// ── Cytoscape stylesheet ────────────────────────────────────────────────────
const CYTOSCAPE_STYLES: cytoscape.StylesheetStyle[] = [
  {
    selector: 'node',
    style: {
      'background-color': '#2d2d44',
      'border-width': 2,
      'border-color': '#4a4a6a',
      label: 'data(label)',
      color: '#ffffff',
      'font-size': '15px',
      'font-family': 'Inter, sans-serif',
      'font-weight': 600,
      'text-valign': 'center',
      'text-halign': 'center',
      width: 80,
      height: 80,
      'text-wrap': 'wrap',
      'text-max-width': '70px',
      'transition-property': 'background-color, border-color, border-width',
      'transition-duration': 300,
    },
  },
  {
    selector: 'edge',
    style: {
      width: 2,
      'line-color': '#4a4a6a',
      'target-arrow-color': '#4a4a6a',
      'target-arrow-shape': 'triangle',
      'curve-style': 'bezier',
      label: 'data(label)',
      'font-size': '11px',
      'font-family': 'Inter, sans-serif',
      'font-weight': 600,
      color: '#444444',
      'text-rotation': 'autorotate',
      'text-margin-y': -12,
      'text-background-opacity': 0,
      'transition-property': 'line-color, target-arrow-color, width',
      'transition-duration': 300,
    },
  },
  {
    selector: '.start-node',
    style: {
      'background-color': '#1b5e20',
      'border-color': '#4caf50',
      'border-width': 3,
    },
  },
  {
    selector: '.goal-node',
    style: {
      'background-color': '#b71c1c',
      'border-color': '#ef5350',
      'border-width': 3,
    },
  },
  {
    selector: '.highlighted',
    style: {
      'background-color': '#ffd700',
      'border-color': '#ffeb3b',
      'border-width': 4,
      color: '#1a1a2e',
    },
  },
  {
    selector: 'edge.highlighted',
    style: {
      'line-color': '#ffd700',
      'target-arrow-color': '#ffd700',
      width: 4,
      color: '#ffd700',
    },
  },
  {
    selector: '.explored',
    style: {
      'background-color': '#0d47a1',
      'border-color': '#4fc3f7',
      'border-width': 3,
      color: '#ffffff',
    },
  },
  {
    selector: 'edge.explored',
    style: {
      'line-color': '#4fc3f7',
      'target-arrow-color': '#4fc3f7',
      width: 3,
      color: '#4fc3f7',
    },
  },
];

@Component({
  selector: 'app-goap-visualizer',
  templateUrl: './goap-visualizer.html',
  styleUrl: './goap-visualizer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
})
export class GoapVisualizerComponent {
  private readonly destroyRef = inject(DestroyRef);

  /** Cytoscape container element reference */
  readonly cyContainer = viewChild.required<ElementRef<HTMLDivElement>>('cyContainer');

  /** Reactive state */
  readonly selectedAlgorithm = signal<AlgorithmType>('BFS');
  readonly currentStep = signal<string>('Select an algorithm and click "Run Traversal" to begin.');
  readonly isRunning = signal(false);
  readonly pathCost = signal<number | null>(null);

  /** Computed UI helpers */
  readonly runButtonLabel = computed(() => (this.isRunning() ? 'Running…' : '▶  Run Traversal'));

  private cy: Core | null = null;
  private animationSub: Subscription | null = null;

  constructor() {
    afterNextRender(() => {
      this.initCytoscape();
    });

    this.destroyRef.onDestroy(() => {
      this.cancelAnimation();
      this.cy?.destroy();
    });
  }

  // ── Public methods (template-bound) ──────────────────────────────────────

  onAlgorithmChange(value: string): void {
    this.selectedAlgorithm.set(value as AlgorithmType);
  }

  runTraversal(): void {
    if (this.isRunning() || !this.cy) return;

    this.resetGraph();
    this.isRunning.set(true);
    this.pathCost.set(null);

    const algorithm = this.selectedAlgorithm();
    const path = this.computePath(algorithm);

    if (!path || path.length === 0) {
      this.currentStep.set('No path found!');
      this.isRunning.set(false);
      return;
    }

    this.animatePath(path);
  }

  resetGraph(): void {
    this.cancelAnimation();
    this.isRunning.set(false);
    this.pathCost.set(null);
    this.currentStep.set('Select an algorithm and click "Run Traversal" to begin.');

    if (!this.cy) return;

    this.cy.elements().removeClass('highlighted explored');
    this.cy.$(`#${START_NODE_ID}`).addClass('start-node');
    this.cy.$(`#${GOAL_NODE_ID}`).addClass('goal-node');
  }

  // ── Private: Cytoscape initialization ────────────────────────────────────

  private initCytoscape(): void {
    const container = this.cyContainer().nativeElement;

    this.cy = cytoscape({
      container,
      elements: [...GRAPH_NODES, ...GRAPH_EDGES],
      style: CYTOSCAPE_STYLES,
      layout: {
        name: 'cose',
        padding: 50,
        nodeDimensionsIncludeLabels: true,
      },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      selectionType: 'single',
      minZoom: 0.3,
      maxZoom: 3,
    });

    // Mark start and goal nodes
    this.cy.$(`#${START_NODE_ID}`).addClass('start-node');
    this.cy.$(`#${GOAL_NODE_ID}`).addClass('goal-node');

    // Fit the graph nicely
    this.cy.fit(undefined, 50);
  }

  // ── Private: Algorithm execution ─────────────────────────────────────────

  private computePath(algorithm: AlgorithmType): CollectionReturnValue | null {
    if (!this.cy) return null;

    const elements = this.cy.elements();

    switch (algorithm) {
      case 'BFS': {
        const result = elements.bfs({
          root: `#${START_NODE_ID}`,
          visit: (v) => {
            if (v.id() === GOAL_NODE_ID) return true;
            return undefined;
          },
          directed: true,
        });
        return result.path as CollectionReturnValue;
      }

      case 'DFS': {
        const result = elements.dfs({
          root: `#${START_NODE_ID}`,
          visit: (v) => {
            if (v.id() === GOAL_NODE_ID) return true;
            return undefined;
          },
          directed: true,
        });
        return result.path as CollectionReturnValue;
      }

      case 'A*': {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const aStar = (elements as any).aStar as (options: AStarOptions) => AStarResult;
        const result = aStar.call(elements, {
          root: `#${START_NODE_ID}`,
          goal: `#${GOAL_NODE_ID}`,
          weight: (edge: cytoscape.EdgeSingular) => edge.data('cost') as number ?? 1,
          heuristic: () => 0, // Dijkstra-like (admissible, no spatial heuristic for abstract states)
          directed: true,
        });

        if (!result.found) return null;
        this.pathCost.set(result.distance);
        return result.path;
      }
    }
  }

  // ── Private: Step-by-step animation ──────────────────────────────────────

  private animatePath(path: CollectionReturnValue): void {
    const pathElements = path.toArray();
    const totalSteps = pathElements.length;

    this.currentStep.set(`Starting ${this.selectedAlgorithm()} traversal…`);

    this.animationSub = interval(600)
      .pipe(
        take(totalSteps),
        concatMap((index) => {
          const element = pathElements[index];

          // Mark previously highlighted elements as explored
          this.cy?.elements('.highlighted').removeClass('highlighted').addClass('explored');

          // Highlight the current element
          element.addClass('highlighted');

          // Update step description
          if (element.isNode()) {
            const label = element.data('label') as string;
            this.currentStep.set(
              `Step ${index + 1}/${totalSteps} — Exploring node: "${label}"`
            );
          } else if (element.isEdge()) {
            const label = element.data('label') as string;
            const cost = element.data('cost') as number;
            this.currentStep.set(
              `Step ${index + 1}/${totalSteps} — Traversing edge: "${label}" (cost: ${cost})`
            );
          }

          // Animate the camera to follow the current element
          if (element.isNode()) {
            this.cy?.animate({
              center: { eles: element },
              duration: 400,
            } as cytoscape.AnimationOptions);
          }

          // If this is the last element, complete
          if (index === totalSteps - 1) {
            return of(null).pipe(
              delay(200),
              concatMap(() => {
                element.addClass('highlighted');
                const costStr = this.pathCost() !== null
                  ? ` | Total cost: ${this.pathCost()}`
                  : '';
                this.currentStep.set(
                  `✓ ${this.selectedAlgorithm()} traversal complete! Path found in ${totalSteps} steps.${costStr}`
                );
                this.isRunning.set(false);
                return of(null);
              })
            );
          }

          return of(null);
        })
      )
      .subscribe();
  }

  private cancelAnimation(): void {
    if (this.animationSub) {
      this.animationSub.unsubscribe();
      this.animationSub = null;
    }
  }
}
