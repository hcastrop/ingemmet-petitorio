import { Component, Input } from '@angular/core';

import MapView from '@arcgis/core/views/MapView';
import Draw from '@arcgis/core/views/draw/Draw';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';

import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import Polygon from '@arcgis/core/geometry/Polygon';

import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';

type DrawType = 'point' | 'polyline' | 'polygon';

@Component({
  selector: 'app-draw-intersection',
  standalone: true,
  template: `
    <div class="draw-panel">
      <button (click)="startDraw('point')">Punto</button>
      <button (click)="startDraw('polyline')">Línea</button>
      <button (click)="startDraw('polygon')">Polígono</button>
      <button (click)="clear()">Limpiar</button>
    </div>
  `,
  styles: [`
    .draw-panel {
      position: absolute;
      top: 80px;
      left: 15px;
      background: white;
      padding: 8px;
      box-shadow: 0 2px 6px rgba(0,0,0,.3);
      z-index: 10;
    }
    button {
      width: 100%;
      margin-bottom: 6px;
    }
  `]
})
export class DrawIntersectionComponent {

  @Input({ required: true }) view!: MapView;

  private draw!: Draw;
  private layer = new GraphicsLayer({ id: 'draw-layer' });

  async startDraw(type: DrawType): Promise<void> {

    await this.view.when();
    if (!this.view.map) return;

    if (!this.view.map.layers.includes(this.layer)) {
      this.view.map.add(this.layer);
    }

    this.draw = new Draw({ view: this.view });

    if (type === 'point') this.drawPoint();
    if (type === 'polyline') this.drawLine();
    if (type === 'polygon') this.drawPolygon();
  }

  private drawPoint() {
    const action = this.draw.create('point') as any;

    action.on('draw-complete', (e: any) => {
      if (!e.coordinates) return;

      const geometry = new Point({
        x: e.coordinates[0],
        y: e.coordinates[1],
        spatialReference: this.view.spatialReference
      });

      this.drawGraphic(geometry, new SimpleMarkerSymbol({
        color: 'red',
        size: 8
      }));

      this.afterDraw(geometry);
    });
  }

  private drawLine() {
    const action = this.draw.create('polyline') as any;

    action.on('draw-complete', (e: any) => {
      if (!e.vertices || e.vertices.length < 2) return;

      const geometry = new Polyline({
        paths: [e.vertices],
        spatialReference: this.view.spatialReference
      });

      this.drawGraphic(geometry, new SimpleLineSymbol({
        color: '#0078ff',
        width: 2
      }));

      this.afterDraw(geometry);
    });
  }

  private drawPolygon() {
    const action = this.draw.create('polygon') as any;

    action.on('draw-complete', (e: any) => {
      if (!e.vertices || e.vertices.length < 3) return;

      const geometry = new Polygon({
        rings: [e.vertices],
        spatialReference: this.view.spatialReference
      });

      this.drawGraphic(geometry, new SimpleFillSymbol({
        color: [0, 120, 255, 0.25],
        outline: { color: '#0078ff', width: 1 }
      }));

      this.afterDraw(geometry);
    });
  }

  private drawGraphic(geometry: any, symbol: any) {
    this.layer.removeAll();
    this.layer.add(new Graphic({ geometry, symbol }));
  }

  private afterDraw(geometry: any) {
    console.log('Acción al terminar el dibujo:', geometry);
  }

  clear(): void {
    this.layer.removeAll();
  }
}