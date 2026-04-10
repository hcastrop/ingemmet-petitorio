import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

import Map from "@arcgis/core/Map";
import MapView from "@arcgis/core/views/MapView";

import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";
import Sketch from "@arcgis/core/widgets/Sketch";

import Draw from "@arcgis/core/views/draw/Draw";
import Graphic from "@arcgis/core/Graphic";
import Polygon from "@arcgis/core/geometry/Polygon";

import Point from "@arcgis/core/geometry/Point";
import Polyline from "@arcgis/core/geometry/Polyline";

import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol";
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol";
import Expand from "@arcgis/core/widgets/Expand";

import * as webMercatorUtils from "@arcgis/core/geometry/support/webMercatorUtils";
import SpatialReference from "@arcgis/core/geometry/SpatialReference";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";


import ProjectParameters from "@arcgis/core/rest/support/ProjectParameters";

import * as geometryService from "@arcgis/core/rest/geometryService";
import * as geometryEngine from "@arcgis/core/geometry/geometryEngine";


import TextSymbol from "@arcgis/core/symbols/TextSymbol";



//import type { IconName } from "@arcgis/core/widgets/Icon";

@Component({
  selector: 'app-mapa',
  standalone: true,
  template: `
<div style="display:flex; height:100vh;">
  
  <!-- MAPA -->
  <div #mapView style="flex:1;"></div>

  <!-- TABLA -->
  <div id="tablaResultados" style="width:350px; background:white; overflow:auto;">
    <h3 style="padding:10px;">Resultados</h3>
    <table id="tabla" border="1" style="width:100%; font-size:12px;">
      <thead>
        <tr id="thead"></tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
  </div>

</div>
`,
})
export class MapaComponent implements AfterViewInit {

  @ViewChild('mapView', { static: true }) mapEl!: ElementRef;

  ngAfterViewInit(): void {

    const map = new Map({
      basemap: "streets"
    });

    const graphicsLayer = new GraphicsLayer();
    map.add(graphicsLayer);

    const view = new MapView({
      container: this.mapEl.nativeElement,
      map: map,
      center: [-77.04, -12.05],
      zoom: 10
    });


    const capaCatastro = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CATASTRO_MINERO_WGS84/MapServer/0" // 👈 tu servicio
    });

    const capaDepartamento = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer/0" // 👈 tu servicio
    });

    map.add(capaCatastro);
    map.add(capaDepartamento);



    // // 🎨 Widget de dibujo
    // const sketch = new Sketch({
    //   layer: graphicsLayer,
    //   view: view
    // });

    // view.ui.add(sketch, "top-left");

    // // 🎯 Evento cuando termina dibujo
    // sketch.on("create", (event: any) => {
    //   if (event.state === "complete") {

    //     const geometry = event.graphic.geometry;

    //     console.log("Geometría:", geometry);

    //   }
    // });





    // 🎯 Inicializar Draw
    const draw = new Draw({ view });
    let action: any;
    let tipoActual: "point" | "polyline" | "polygon";

    const div = document.createElement("div");
    div.className = "esri-widget esri-component";

    div.style.padding = "10px";
    div.style.width = "200px";

    div.innerHTML = `
  <div style="display:flex; flex-direction:column; gap:5px;">
    <button id="btnPoint" class="esri-button">📍 Punto</button>
    <button id="btnLine" class="esri-button">📏 Línea</button>
    <button id="btnPolygon" class="esri-button">🔷 Polígono</button>
    <button id="btnClear" class="esri-button esri-button--secondary">🧹 Limpiar</button>
  </div>
`;

    const expandDiv = new Expand({
      view: view,
      content: div,
      expandIcon: "esri-icon-edit" as any,
      expanded: false // inicia cerrado
    });

    view.ui.add(expandDiv, "top-left");



    div.querySelector("#btnPoint")?.addEventListener("click", () => {
      activarDraw("point");
    });

    div.querySelector("#btnLine")?.addEventListener("click", () => {
      activarDraw("polyline");
    });

    div.querySelector("#btnPolygon")?.addEventListener("click", () => {
      activarDraw("polygon");
    });

    div.querySelector("#btnClear")?.addEventListener("click", () => {
      graphicsLayer.removeAll();
    });

    function activarDraw(tipo: "point" | "polyline" | "polygon") {

      tipoActual = tipo; // 🔥 IMPORTANTE

      if (action) {
        action.destroy();
      }

      action = draw.create(tipo) as any;

      action.on("vertex-add", updateGeometry);
      action.on("cursor-update", updateGeometry);
      action.on("draw-complete", updateGeometry);
    }


    async function updateGeometry(evt: any) {

      graphicsLayer.removeAll();

      let geometry: any;

      if (tipoActual === "point") {

        geometry = new Point({
          x: evt.vertices[0][0],
          y: evt.vertices[0][1],
          spatialReference: view.spatialReference
        });

      } else if (tipoActual === "polyline") {

        geometry = new Polyline({
          paths: evt.vertices,
          spatialReference: view.spatialReference
        });

      } else if (tipoActual === "polygon") {

        geometry = new Polygon({
          rings: evt.vertices,
          spatialReference: view.spatialReference
        });
      }

      const graphic = new Graphic({
        geometry,
        symbol: getSymbol(geometry)
      });

      graphicsLayer.add(graphic);

      if (evt.type === "draw-complete") {
        console.log("Geometría final:", geometry);


        const zona = await procesarGeometria(geometry);

        if (!zona) return;

        const geometryUTM = await proyectarUTM(geometry, zona);

        console.log("Geometría en UTM:", geometryUTM);
        // 🔥 INTERSECCIÓN
        intersectarCapa(geometryUTM, zona);
      }
    }


    function getSymbol(geometry: any) {

      if (geometry.type === "point") {
        return new SimpleMarkerSymbol({
          color: "red",
          size: 8
        });
      }

      if (geometry.type === "polyline") {
        return new SimpleLineSymbol({
          color: "blue",
          width: 2
        });
      }

      return new SimpleFillSymbol({
        color: [51, 51, 204, 0.3],
        outline: {
          color: "white",
          width: 1
        }
      });
    }





    async function procesarGeometria(geometry: any): Promise<number | null> {

      // 🌍 Convertir a WGS84
      const geomWGS84 = webMercatorUtils.webMercatorToGeographic(geometry);
      let centro: any;

      if (geomWGS84.type === "point") {

        centro = geomWGS84;

      } else if (geomWGS84.type === "polyline") {

        centro = geomWGS84.extent?.center;

      } else if (geomWGS84.type === "polygon") {

        centro = geomWGS84.centroid;
      }

      if (!centro || centro.longitude == null || centro.latitude == null) {
        console.warn("Centro inválido");
        return null;
      }

      console.log("Lat:", centro.latitude);
      console.log("Lon:", centro.longitude);

      const zona = getZonaUTM(centro.longitude);
      console.log("Zona UTM:", zona);
      return zona;

    }

    function getZonaUTM(longitud: number): number {
      return Math.floor((longitud + 180) / 6) + 1;
    }

    async function intersectarCapa(geometry: any, zona: any) {



      //const geomWGS84 = webMercatorUtils.webMercatorToGeographic(geometry);

      let urlLayer = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona}/WEBGIS_CUADRICULAS_WGS84_${zona}/MapServer/0`;

      const capa = new FeatureLayer({
        url: urlLayer
      });

      // ❌ evita duplicar capas
      if (!map.findLayerById(urlLayer)) {
        capa.id = urlLayer;
        map.add(capa);
      }

      const query = capa.createQuery();

      query.geometry = geometry; // 🔥 AQUÍ EL FIX
      query.spatialRelationship = "intersects";
      query.returnGeometry = true;
      query.outFields = ["*"];

      const result = await capa.queryFeatures(query);

      mostrarResultados(result.features);

      console.log("Features encontrados:", result.features);
      console.log("N° Features encontrados:", result.features.length);


      // 🔥 UNIÓN
      const geometrias = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geometriaUnida = null;

      if (geometrias.length > 1) {
        geometriaUnida = geometryEngine.union(geometrias);
      } else if (geometrias.length === 1) {
        geometriaUnida = geometrias[0];
      }

      // mostrar
      if (geometriaUnida) {
        graphicsLayer.add(new Graphic({
          geometry: geometriaUnida,
          symbol: new SimpleFillSymbol({
            color: [0, 255, 0, 0.3],
            outline: { color: "green", width: 2 }
          })
        }));
      }

      //graphicsLayer.add(graphicUnion);
      console.log("Geometría unificada:", geometriaUnida);

      // 🔥 SIMPLIFICAR
      if (geometriaUnida) {
        const geomSimplificada = geometryEngine.simplify(geometriaUnida);
        console.log("Geometría simplificada:", geomSimplificada);

        const geomSimplificada1 = geometryEngine.generalize(
          geometriaUnida,
          1,   // tolerancia (en metros aprox)
          true // remove degenerate
        );

        console.log("Geometría simplificada 1 :", geomSimplificada1);

        dibujarVertices(geomSimplificada1);
      }





    }




    function mostrarResultados(features: any[]) {

      const thead = document.getElementById("thead")!;
      const tbody = document.getElementById("tbody")!;

      thead.innerHTML = "";
      tbody.innerHTML = "";

      if (features.length === 0) return;

      // 🔹 columnas dinámicas
      const campos = Object.keys(features[0].attributes);

      // HEADER
      campos.forEach(campo => {
        const th = document.createElement("th");
        th.innerText = campo;
        thead.appendChild(th);
      });

      // FILAS
      features.forEach((f, index) => {

        const tr = document.createElement("tr");

        campos.forEach(campo => {
          const td = document.createElement("td");
          td.innerText = f.attributes[campo];
          tr.appendChild(td);
        });

        // 🔥 interacción con mapa
        tr.addEventListener("click", () => {
          view.goTo(f.geometry);

          // resaltar
          graphicsLayer.removeAll();
          graphicsLayer.add(f);
        });

        tbody.appendChild(tr);
      });

    }

    async function proyectarUTM(geometry: any, zona: number) {

      const wkid = 32700 + zona;

      const params = new ProjectParameters({
        geometries: [geometry],
        outSpatialReference: new SpatialReference({ wkid })
      });

      const result = await geometryService.project(
        "https://utility.arcgisonline.com/ArcGIS/rest/services/Geometry/GeometryServer",
        params
      );

      return result[0];
    }




    function dibujarVertices(geometry: any) {

      if (!geometry) return;

      let vertices: any[] = [];

      if (geometry.type === "polygon") {
        vertices = geometry.rings[0]; // 🔥 solo anillo exterior
        // 🔥 eliminar duplicado
        vertices = limpiarVertices(vertices);
        // 🔥 ordenar desde arriba izquierda
        vertices = ordenarVertices(vertices);
      }

      // if (geometry.type === "polyline") {
      //   vertices = geometry.paths[0];
      // }

      let index = 1;

      vertices.forEach((coord: number[]) => {

        const punto = new Point({
          x: coord[0],
          y: coord[1],
          spatialReference: geometry.spatialReference
        });

        // 🔴 punto
        const puntoGraphic = new Graphic({
          geometry: punto,
          symbol: new SimpleMarkerSymbol({
            color: "red",
            style: "cross",
            size: 10
          })
        });

        // 🔢 número
        const textoGraphic = new Graphic({
          geometry: punto,
          symbol: new TextSymbol({
            text: index.toString(),
            color: "black",
            haloColor: "white",
            haloSize: "2px",
            yoffset: 10,
            font: {
              size: 10,
              family: "sans-serif"
            }
          })
        });

        graphicsLayer.add(puntoGraphic);
        graphicsLayer.add(textoGraphic);

        index++;
      });
    }

    function ordenarVertices(vertices: number[][]): number[][] {

      let startIndex = 0;

      vertices.forEach((v, i) => {

        const [x, y] = v;
        const [sx, sy] = vertices[startIndex];

        if (
          y > sy || (y === sy && x < sx)
        ) {
          startIndex = i;
        }
      });

      // 🔄 rotar array
      return [
        ...vertices.slice(startIndex),
        ...vertices.slice(0, startIndex)
      ];
    }

    function limpiarVertices(vertices: number[][]): number[][] {

      if (vertices.length < 2) return vertices;

      const first = vertices[0];
      const last = vertices[vertices.length - 1];

      if (first[0] === last[0] && first[1] === last[1]) {
        return vertices.slice(0, -1); // 🔥 elimina el último
      }

      return vertices;
    }


  }


}