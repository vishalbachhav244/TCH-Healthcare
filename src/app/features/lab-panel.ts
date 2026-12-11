import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { LabPanel } from '../domain/diagnostics';

@Component({
  selector: 'tc-lab-panel',
  imports: [DatePipe],
  template: `
    <section aria-label="Laboratory measurements">
      <h3>Specimen and measurements</h3>
      <p class="specimen">
        {{ panel().specimen }} · Collected
        {{ panel().collectedAt | date: 'd MMM y, HH:mm' : '+0530' }} IST
      </p>
      @if (panel().amendment; as amendment) {
        <p class="amended">
          <strong>Amended report.</strong> {{ amendment.reason }} · {{ amendment.by }},
          {{ amendment.at | date: 'd MMM, HH:mm' : '+0530' }} IST
        </p>
      }
      <table>
        <caption class="sr-only">
          Laboratory measurements
        </caption>
        <thead>
          <tr>
            <th scope="col">Test</th>
            <th scope="col">Result</th>
            <th scope="col">Sample reference</th>
          </tr>
        </thead>
        <tbody>
          @for (row of panel().measurements; track row.name) {
            <tr>
              <th scope="row">{{ row.name }}</th>
              <td>
                <strong>{{ row.result }}</strong
                ><span>{{ row.interpretation }}</span>
              </td>
              <td>{{ row.reference }}</td>
            </tr>
          }
        </tbody>
      </table>
    </section>
  `,
  styles: `
    section {
      min-width: 0;
    }
    h3 {
      margin: 0;
      color: var(--ink);
      font-size: 1.08rem;
    }
    .amended {
      margin-block: 0 0.75rem;
      font-size: 0.94rem;
    }
    .specimen {
      margin-block: 0.25rem 0.75rem;
      color: var(--muted);
      font-size: 0.94rem;
    }
    table {
      width: 100%;
      min-width: 0;
      table-layout: fixed;
    }
    th,
    td {
      padding: 0.62rem 0.46rem;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    th[scope='row'] {
      background: none;
      color: var(--ink);
      font-weight: 580;
      text-align: start;
    }
    th[scope='col'] {
      font-size: 0.86rem;
      letter-spacing: 0;
      text-transform: none;
      text-align: start;
    }
    th,
    td {
      vertical-align: top;
    }
    td {
      font-size: 0.93rem;
    }
    td strong,
    td span {
      display: block;
    }
    td span {
      color: var(--muted);
      font-size: 0.84rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LaboratoryPanel {
  readonly panel = input.required<LabPanel>();
}
