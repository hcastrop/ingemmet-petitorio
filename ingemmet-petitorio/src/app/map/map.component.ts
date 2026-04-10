import { Component, OnInit } from '@angular/core';

import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import Extent from '@arcgis/core/geometry/Extent';

import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';

import LayerList from '@arcgis/core/widgets/LayerList';
import Expand from '@arcgis/core/widgets/Expand';

import Draw from '@arcgis/core/views/draw/Draw';
import Graphic from '@arcgis/core/Graphic';

import Geometry from '@arcgis/core/geometry/Geometry';
import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import Polygon from '@arcgis/core/geometry/Polygon';

import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';

import * as webMercatorUtils from '@arcgis/core/geometry/support/webMercatorUtils';
import { execute as centroidExecute } from '@arcgis/core/geometry/operators/centroidOperator';

import DrawWidget from './draw-widget';

@Component({
  selector: 'app-map',
  standalone: true,
  template: `<div id="viewDiv"></div>`,
  styles: ['#viewDiv { height: 100vh; width: 100%; }']
})
export class MapComponent implements OnInit {

  view!: MapView;
  draw!: Draw;

  layers: FeatureLayer[] = [];

  drawLayer!: GraphicsLayer;
  resultLayer!: GraphicsLayer;

  async ngOnInit(): Promise<void> {

    // =====================================================
    // CAPAS
    // =====================================================
    const catastro = new FeatureLayer({
      url: 'https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CATASTRO_MINERO_WGS84/MapServer/0',
      outFields: ['*']
    });

    const departamento = new FeatureLayer({
      url: 'https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer/0',
      outFields: ['*']
    });

    this.layers = [catastro, departamento];

    // =====================================================
    // MAPA
    // =====================================================
    const map = new Map({
      basemap: 'topo-vector',
      layers: this.layers
    });

    this.view = new MapView({
      container: 'viewDiv',
      map,
      extent: new Extent({
        xmin: -81.83,
        ymin: -18.82,
        xmax: -67.96,
        ymax: 0.20,
        spatialReference: { wkid: 4326 }
      })
    });

    await this.view.when();

    // =====================================================
    // UI | LayerList
    // =====================================================
    this.view.ui.add(
      new Expand({
        view: this.view,
        content: new LayerList({ view: this.view })
      }),
      'top-left'
    );

    // =====================================================
    // DRAW + CAPAS GRÁFICAS
    // =====================================================
    this.drawLayer = new GraphicsLayer({ title: 'Dibujo' });
    this.resultLayer = new GraphicsLayer({ title: 'Resultados' });

    if (!this.view.map) {
      throw new Error('MapView.map es null');
    }

    this.view.map.add(this.drawLayer);
    this.view.map.add(this.resultLayer);

    this.draw = new Draw({ view: this.view });

    // =====================================================
    // WIDGET DRAW
    // =====================================================
    const drawWidget = new DrawWidget({
      onPoint: () => this.drawPoint(),
      onLine: () => this.drawLine(),
      onPolygon: () => this.drawPolygon()
    });

    this.view.ui.add(
      new Expand({
        view: this.view,
        content: drawWidget,
        expanded: true
      }),
      'top-right'
    );
  }

  // =====================================================
  // DRAW ACTIONS
  // =====================================================
  drawPoint(): void {

    this.drawLayer.removeAll();
    this.resultLayer.removeAll();

    const action = this.draw.create('point');

    (action as any).on('draw-complete', (e: any) => {

      const point = new Point({
        x: e.coordinates[0],
        y: e.coordinates[1],
        spatialReference: this.view.spatialReference
      });

      this.drawLayer.add(new Graphic({
        geometry: point,
        symbol: new SimpleMarkerSymbol({ color: 'red', size: 8 })
      }));

      this.afterDraw(point);
    });
  }

  drawLine(): void {

    this.drawLayer.removeAll();
    this.resultLayer.removeAll();

    const action = this.draw.create('polyline');

    (action as any).on('draw-complete', (e: any) => {

      const line = new Polyline({
        paths: [e.vertices],
        spatialReference: this.view.spatialReference
      });

      this.drawLayer.add(new Graphic({
        geometry: line,
        symbol: new SimpleLineSymbol({ color: 'blue', width: 2 })
      }));

      this.afterDraw(line);
    });
  }

  drawPolygon(): void {

    this.drawLayer.removeAll();
    this.resultLayer.removeAll();

    const action = this.draw.create('polygon');

    (action as any).on('draw-complete', (e: any) => {

      const polygon = new Polygon({
        rings: [e.vertices],
        spatialReference: this.view.spatialReference
      });

      this.drawLayer.add(new Graphic({
        geometry: polygon,
        symbol: new SimpleFillSymbol({
          color: [0, 0, 255, 0.25],
          outline: { color: 'blue', width: 1 }
        })
      }));

      this.afterDraw(polygon);
    });
  }

  // =====================================================
  // POST DIBUJO
  // =====================================================
  private async afterDraw(geometry: Geometry): Promise<void> {

    const gWgs84 = this.toWGS84(geometry);
    const refPoint = this.getReferencePoint(gWgs84);

    const utm = this.getUTMZone(refPoint);
    console.log(`Zona UTM: ${utm.zone}${utm.hemisphere}`);

    const results = await this.intersectLayers(gWgs84);
    this.highlightResults(results);
  }

  // =====================================================
  // INTERSECCIÓN
  // =====================================================
  private async intersectLayers(geometry: Geometry): Promise<Graphic[]> {

    const intersected: Graphic[] = [];

    for (const layer of this.layers) {
      const query = layer.createQuery();
      query.geometry = geometry;
      query.spatialRelationship = 'intersects';
      query.returnGeometry = true;
      query.outFields = ['*'];

      const response = await layer.queryFeatures(query);
      intersected.push(...response.features);
    }

    return intersected;
  }

  private highlightResults(graphics: Graphic[]): void {
    graphics.forEach(g => {
      g.symbol = new SimpleFillSymbol({
        color: [255, 0, 0, 0.25],
        outline: { color: 'red', width: 1 }
      });
      this.resultLayer.add(g);
    });
  }

  // =====================================================
  // UTILIDADES GEO
  // =====================================================
  private toWGS84(geometry: Geometry): Geometry {

    if (geometry.spatialReference?.wkid === 4326) return geometry;

    if (geometry instanceof Point) {
      return webMercatorUtils.webMercatorToGeographic(geometry) as Point;
    }
    if (geometry instanceof Polyline) {
      return webMercatorUtils.webMercatorToGeographic(geometry) as Polyline;
    }
    if (geometry instanceof Polygon) {
      return webMercatorUtils.webMercatorToGeographic(geometry) as Polygon;
    }

    throw new Error('Tipo no soportado');
  }

  private getReferencePoint(geometry: Geometry): Point {

    if (geometry instanceof Point) {
      return geometry;
    }

    if (geometry instanceof Polyline || geometry instanceof Polygon) {
      return centroidExecute(geometry);
    }

    throw new Error(`Tipo de geometría no soportado: ${geometry.type}`);
  }

  private getUTMZone(point: Point): { zone: number; hemisphere: 'N' | 'S' } {

    if (point.longitude == null || point.latitude == null) {
      throw new Error('Sin coordenadas WGS84');
    }

    return {
      zone: Math.floor((point.longitude + 180) / 6) + 1,
      hemisphere: point.latitude >= 0 ? 'N' : 'S'
    };
  }
}
