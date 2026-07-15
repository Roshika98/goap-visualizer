import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, ChangeDetectionStrategy, inject, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import cytoscape, { ElementDefinition, StylesheetStyle } from 'cytoscape';
import { PlannerService } from '../../core/planner/planner.service';
import { SearchNode } from '../../core/models/search-node';
import { getStateLabel } from '../../core/models/world-state';

const CYTOSCAPE_STYLES: StylesheetStyle[] = [
  {
    selector: 'node',
    style: {
      'background-color': '#1e293b',
      'border-width': 2.5,
      'border-color': '#475569',
      'label': 'data(label)',
      'color': '#e2e8f0',
      'font-size': '10px',
      'font-family': 'Inter, sans-serif',
      'font-weight': 600,
      'text-valign': 'center',
      'text-halign': 'center',
      'width': 105,
      'height': 105,
      'text-wrap': 'wrap',
      'text-max-width': '95px',
      'transition-property': 'background-color, border-color, border-width, color',
      'transition-duration': 250,
    },
  },
  {
    selector: 'edge',
    style: {
      'width': 2.5,
      'line-color': '#334155',
      'target-arrow-color': '#334155',
      'target-arrow-shape': 'triangle',
      'curve-style': 'bezier',
      'label': 'data(label)',
      'font-size': '9px',
      'font-family': 'Inter, sans-serif',
      'font-weight': 500,
      'color': '#94a3b8',
      'text-rotation': 'autorotate',
      'text-margin-y': -12,
      'text-background-color': '#0f172a',
      'text-background-opacity': 0.85,
      'text-background-padding': '4px',
      'transition-property': 'line-color, target-arrow-color, width, color',
      'transition-duration': 250,
    },
  },
  {
    selector: '.start-node',
    style: {
      'background-color': '#064e3b',
      'border-color': '#10b981',
      'border-width': 4.5,
      'color': '#ffffff',
    },
  },
  {
    selector: '.goal-node',
    style: {
      'background-color': '#7f1d1d',
      'border-color': '#ef4444',
      'border-width': 4.5,
      'color': '#ffffff',
    },
  },
  {
    selector: '.current-node',
    style: {
      'background-color': '#78350f',
      'border-color': '#fbbf24',
      'border-width': 5,
      'color': '#ffffff',
    },
  },
  {
    selector: '.explored',
    style: {
      'background-color': '#1e3a8a',
      'border-color': '#3b82f6',
      'border-width': 3.5,
      'color': '#ffffff',
    },
  },
  {
    selector: '.frontier',
    style: {
      'background-color': '#0f172a',
      'border-color': '#64748b',
      'border-style': 'dashed',
      'border-width': 2.5,
      'color': '#94a3b8',
    },
  },
  {
    selector: '.solution',
    style: {
      'background-color': '#065f46',
      'border-color': '#34d399',
      'border-width': 5,
      'color': '#ffffff',
    },
  },
  {
    selector: 'edge.solution',
    style: {
      'line-color': '#34d399',
      'target-arrow-color': '#34d399',
      'width': 5,
      'color': '#34d399',
    },
  },
  {
    selector: 'edge.highlighted-edge',
    style: {
      'line-color': '#3b82f6',
      'target-arrow-color': '#3b82f6',
      'width': 4,
      'color': '#3b82f6',
    },
  },
  {
    selector: 'edge.frontier-edge',
    style: {
      'line-color': '#64748b',
      'target-arrow-color': '#64748b',
      'width': 2,
      'color': '#64748b',
    },
  },
];

@Component({
  selector: 'app-graph-viewer',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host
      display: flex
      flex-direction: column
      width: 100%
      height: 100%
      flex: 1 1 auto

    .graph-outer
      position: relative
      width: 100%
      height: 100%
      flex: 1 1 auto
      display: flex
      flex-direction: column
      background: #0b0f19
      border-radius: 1rem
      border: 1px solid rgba(107, 114, 128, 0.4)
      overflow: hidden
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5)

    .graph-legend
      position: absolute
      top: 1rem
      left: 1rem
      z-index: 10
      background: rgba(15, 23, 42, 0.9)
      backdrop-filter: blur(12px)
      padding: 0.75rem 1rem
      border-radius: 0.75rem
      border: 1px solid rgba(107, 114, 128, 0.4)
      font-size: 0.75rem
      display: flex
      flex-direction: column
      gap: 0.5rem
      max-width: 22rem
      pointer-events: none
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3)

    .legend-title
      font-weight: 600
      color: #d1d5db
      letter-spacing: 0.05em
      border-bottom: 1px solid #1f2937
      padding-bottom: 0.25rem
      display: flex
      align-items: center
      gap: 0.375rem

    .legend-title svg
      width: 0.875rem
      height: 0.875rem
      color: #38bdf8

    .legend-grid
      display: grid
      grid-template-columns: 1fr 1fr
      column-gap: 1rem
      row-gap: 0.375rem
      font-weight: 500
      color: #9ca3af

    .legend-item
      display: flex
      align-items: center
      gap: 0.5rem

    .legend-dot
      width: 0.75rem
      height: 0.75rem
      border-radius: 50%
      flex-shrink: 0

    .cy-container
      width: 100%
      flex: 1 1 auto
      min-height: 400px
  `],
  template: `
    <div class="graph-outer">
      <!-- Legend Panel -->
      <div class="graph-legend">
        <div class="legend-title">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>
          Search Tree Legend
        </div>
        <div class="legend-grid">
          <div class="legend-item"><span class="legend-dot" style="background: #064e3b; border: 2px solid #34d399;"></span> Start Node</div>
          <div class="legend-item"><span class="legend-dot" style="background: #7f1d1d; border: 2px solid #ef4444;"></span> Goal Node</div>
          <div class="legend-item"><span class="legend-dot" style="background: #78350f; border: 2px solid #fbbf24;"></span> Expanding</div>
          <div class="legend-item"><span class="legend-dot" style="background: #1e3a5f; border: 2px solid #3b82f6;"></span> Explored</div>
          <div class="legend-item"><span class="legend-dot" style="background: #020617; border: 2px dashed #64748b;"></span> Frontier</div>
          <div class="legend-item"><span class="legend-dot" style="background: #022c22; border: 2px solid #34d399;"></span> Solution</div>
        </div>
      </div>

      <!-- Cytoscape Target Container -->
      <div #cyContainer class="cy-container"></div>
    </div>
  `
})
export class GraphViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('cyContainer', { static: true }) cyContainer!: ElementRef;
  
  private readonly plannerService = inject(PlannerService);
  private cy!: cytoscape.Core;
  
  readonly isInitialized = signal(false);
  
  constructor() {
    // Effect 1: Re-render graph when new search result is executed
    effect(() => {
      if (!this.isInitialized()) return;
      
      const result = this.plannerService.searchResult();
      if (result) {
        this.renderGraph(result.nodes, result.edges);
      } else {
        this.cy.elements().remove();
      }
    });

    // Effect 2: Update styling reactively when current step or selection changes
    effect(() => {
      if (!this.isInitialized()) return;
      
      const currentStep = this.plannerService.currentStep();
      const isAtEnd = this.plannerService.isAtEnd();
      const success = this.plannerService.success();
      const solutionPath = this.plannerService.solutionPath();

      this.updateGraphVisuals(currentStep, isAtEnd, success, solutionPath);
    });
  }

  ngAfterViewInit(): void {
    this.initCytoscape();
    this.isInitialized.set(true);
  }

  ngOnDestroy(): void {
    if (this.cy) {
      this.cy.destroy();
    }
  }

  private initCytoscape(): void {
    this.cy = cytoscape({
      container: this.cyContainer.nativeElement,
      elements: [],
      style: CYTOSCAPE_STYLES,
      layout: { name: 'null' },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      minZoom: 0.1,
      maxZoom: 1.5, // Prevents infinite zoom on single nodes
    });
  }

  /**
   * Translates models into Cytoscape data nodes and renders them, laying out a Tree structure.
   */
  private renderGraph(nodes: SearchNode[], edges: any[]): void {
    this.cy.elements().remove();

    const cyNodes: ElementDefinition[] = nodes.map(n => {
      // Build visual multiline label
      const stateLabel = n.action ? `After: ${n.action.name}` : 'Start';
      const label = `${stateLabel}\ng:${n.g} h:${n.h}\nf:${n.f}`;

      return {
        data: {
          id: n.id,
          label: label,
          isStart: !n.parent,
          isGoal: n.state.boatReady
        }
      };
    });

    const cyEdges: ElementDefinition[] = edges.map(e => ({
      data: {
        id: e.id,
        source: e.source,
        target: e.target,
        label: `${e.actionName} (${e.cost})`
      }
    }));

    this.cy.add([...cyNodes, ...cyEdges]);

    // Apply special marker classes for Start and Goal nodes
    this.cy.nodes().forEach(node => {
      if (node.data('isStart')) {
        node.addClass('start-node');
      }
      if (node.data('isGoal')) {
        node.addClass('goal-node');
      }
    });

    // Run custom tree-like hierarchical layouts (Breadth-First is very good for trees)
    this.cy.layout({
      name: 'breadthfirst',
      directed: true,
      padding: 50,
      circle: false,
      spacingFactor: 1.3,
      fit: true,
      animate: false
    } as any).run();
  }

  /**
   * Applies CSS classes on Cytoscape nodes/edges based on the current playback state step.
   */
  private updateGraphVisuals(currentStep: any, isAtEnd: boolean, success: boolean, solutionPath: string[]): void {
    // 1. Reset all dynamic classes
    this.cy.elements().removeClass('current-node explored frontier solution highlighted-edge frontier-edge');

    // Restore basic start/goal shapes in case they were altered
    this.cy.nodes().forEach(node => {
      if (node.data('isStart')) node.addClass('start-node');
      if (node.data('isGoal')) node.addClass('goal-node');
    });

    if (!currentStep) {
      return;
    }

    // 2. Set Frontier (Open Set) nodes
    currentStep.openSet.forEach((item: any) => {
      const node = this.cy.$(`#${item.id}`);
      node.addClass('frontier');
      node.incomers('edge').addClass('frontier-edge');
    });

    // 3. Set Explored (Closed Set) nodes
    currentStep.closedSet.forEach((nodeId: string) => {
      const node = this.cy.$(`#${nodeId}`);
      node.addClass('explored');
      node.incomers('edge').addClass('highlighted-edge');
    });

    // 4. Set Current Node (Yellow)
    const currNode = this.cy.$(`#${currentStep.currentNodeId}`);
    currNode.removeClass('frontier explored'); // override
    currNode.addClass('current-node');
    currNode.incomers('edge').addClass('highlighted-edge');

    // 5. Highlight Solution Path if we succeeded AND we are at the final step
    if (isAtEnd && success && solutionPath.length > 0) {
      solutionPath.forEach((nodeId: string) => {
        const node = this.cy.$(`#${nodeId}`);
        node.addClass('solution');
      });

      // Highlight edges in the solution path
      for (let i = 0; i < solutionPath.length - 1; i++) {
        const src = solutionPath[i];
        const tgt = solutionPath[i + 1];
        this.cy.elements().filter(`edge[source="${src}"][target="${tgt}"]`).addClass('solution');
      }
    }
  }
}
