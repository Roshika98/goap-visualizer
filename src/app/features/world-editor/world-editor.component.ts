import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlannerService } from '../../core/planner/planner.service';

@Component({
  selector: 'app-world-editor',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="glass-card">
      <h2 class="card-header-title">
        <span class="card-title-indicator"></span>
        Configure Initial World State
      </h2>
      
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <!-- Checkboxes for state flags -->
        <div class="state-checkbox-grid">
          <label class="state-checkbox-label">
            <input 
              type="checkbox" 
              [ngModel]="state().materialsAvailable" 
              (ngModelChange)="updateState('materialsAvailable', $event)"
              class="state-checkbox-input"
            />
            <span class="state-checkbox-text">Materials Available</span>
          </label>

          <label class="state-checkbox-label">
            <input 
              type="checkbox" 
              [ngModel]="state().hullComplete" 
              (ngModelChange)="updateState('hullComplete', $event)"
              class="state-checkbox-input"
            />
            <span class="state-checkbox-text">Hull Complete</span>
          </label>

          <label class="state-checkbox-label">
            <input 
              type="checkbox" 
              [ngModel]="state().engineInstalled" 
              (ngModelChange)="updateState('engineInstalled', $event)"
              class="state-checkbox-input"
            />
            <span class="state-checkbox-text">Engine Installed</span>
          </label>

          <label class="state-checkbox-label">
            <input 
              type="checkbox" 
              [ngModel]="state().interiorComplete" 
              (ngModelChange)="updateState('interiorComplete', $event)"
              class="state-checkbox-input"
            />
            <span class="state-checkbox-text">Interior Complete</span>
          </label>
        </div>

        <!-- Budget input and numerical status -->
        <div class="form-group">
          <label class="form-label">
            Shipyard Budget ($)
          </label>
          <div class="form-input-row">
            <input 
              type="number" 
              [ngModel]="state().budget" 
              (ngModelChange)="updateState('budget', $event)"
              min="0"
              max="1000"
              class="form-input"
            />
            <span class="input-badge">
              Initial: {{ state().budget }} $
            </span>
          </div>
        </div>

        <!-- Warning / Tip -->
        <div class="info-tip">
          <strong>Tip:</strong> Modifying state properties immediately resets any planned actions, letting you re-evaluate how different initial conditions change the graph!
        </div>
      </div>
    </div>
  `
})
export class WorldEditorComponent {
  private readonly plannerService = inject(PlannerService);
  readonly state = this.plannerService.initialWorldState;

  updateState(key: string, val: any): void {
    this.plannerService.updateInitialState({ [key]: val });
  }
}
