import { Component, input } from '@angular/core';
import { EChartsOption } from 'echarts';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';

@Component({
  selector: 'app-container-grafic',
  standalone: true,
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  templateUrl: './container-grafic.component.html',
  styleUrl: './container-grafic.component.scss',
})
export class ContainerGraficComponent {
  readonly options = input.required<EChartsOption>();
  readonly loading = input(false);
  readonly height = input('24rem');
}
