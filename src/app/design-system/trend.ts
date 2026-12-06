import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import type { DashboardData } from '../domain/operations';

use([LineChart, GridComponent, TooltipComponent, SVGRenderer]);

const dateLabel = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

@Component({
  selector: 'tc-trend',
  template: '<div #plot class="trend-plot" aria-hidden="true"></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Trend {
  readonly days = input.required<DashboardData['days']>();
  private readonly element = viewChild<ElementRef<HTMLDivElement>>('plot');

  constructor() {
    effect((cleanup) => {
      const node = this.element()?.nativeElement;
      const days = this.days();
      if (!node) return;
      const palette = getComputedStyle(node);
      const accent = palette.getPropertyValue('--teal').trim();
      const tint = palette.getPropertyValue('--accent-soft').trim();
      const labels = palette.getPropertyValue('--muted').trim();
      const gridLine = palette.getPropertyValue('--line').trim();
      const chart = init(node, undefined, { renderer: 'svg' });
      const observer = new ResizeObserver(() => chart.resize());
      observer.observe(node);
      chart.setOption({
        animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        animationDuration: 320,
        textStyle: { fontFamily: 'Inter Variable, sans-serif', color: labels },
        grid: { top: 16, right: 16, bottom: 25, left: 37 },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: days.map((item) => dateLabel.format(new Date(item.day))),
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: { color: labels, margin: 14, fontSize: 11, hideOverlap: true },
        },
        yAxis: {
          type: 'value',
          min: 0,
          minInterval: 1,
          splitNumber: 4,
          axisLabel: { color: labels, fontSize: 11 },
          splitLine: { lineStyle: { color: gridLine, type: 'dashed' } },
        },
        tooltip: { trigger: 'axis', confine: true },
        series: [
          {
            name: 'Scheduled',
            type: 'line',
            smooth: 0.29,
            data: days.map((item) => item.scheduled),
            symbol: 'circle',
            showSymbol: false,
            lineStyle: { width: 3, color: accent },
            itemStyle: { color: accent },
            areaStyle: { color: tint, opacity: 0.7 },
          },
          {
            name: 'Walk-ins',
            type: 'line',
            smooth: 0.28,
            data: days.map((item) => item.walkIn),
            symbol: 'circle',
            showSymbol: false,
            lineStyle: { width: 2, color: '#9572bc', type: 'dashed' },
            itemStyle: { color: '#9572bc' },
          },
        ],
      });
      cleanup(() => {
        observer.disconnect();
        chart.dispose();
      });
    });
  }
}
