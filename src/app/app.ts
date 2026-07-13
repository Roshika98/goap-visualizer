import { Component } from '@angular/core';
import { GoapVisualizerComponent } from './goap-visualizer/goap-visualizer';

@Component({
  selector: 'app-root',
  imports: [GoapVisualizerComponent],
  template: '<app-goap-visualizer />',
})
export class App {}
