import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

import Map from "@arcgis/core/Map";
import MapView from "@arcgis/core/views/MapView";

import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";


import MapImageLayer from "@arcgis/core/layers/MapImageLayer";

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

import GroupLayer from "@arcgis/core/layers/GroupLayer";
import ProjectParameters from "@arcgis/core/rest/support/ProjectParameters";

import * as geometryService from "@arcgis/core/rest/geometryService";
import * as geometryEngine from "@arcgis/core/geometry/geometryEngine";


import TextSymbol from "@arcgis/core/symbols/TextSymbol";
import LayerList from "@arcgis/core/widgets/LayerList";

import Extent from "@arcgis/core/geometry/Extent";
import * as XLSX from "xlsx";

import Color from "@arcgis/core/Color";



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
<div>
  <input type="file" id="fileExcel" accept=".xlsx,.xls" />

<select id="cmbHojas">
  <option value="">Seleccione hoja</option>
</select>
</div>

<div class="panel-filtros">
  <select id="cmbDepartamento"></select>
  <select id="cmbProvincia"></select>
  <select id="cmbDistrito"></select>
</div>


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


    let workbookGlobal: any = null;

    const map = new Map({
      basemap: "streets"
    });





    const extentInicial = new Extent({
      xmin: -81.83199119546,
      ymin: -18.824816351589998,
      xmax: -67.96561295011001,
      ymax: 0.204784303349982,
      spatialReference: new SpatialReference({ wkid: 4326 })
    });



    const view = new MapView({
      container: this.mapEl.nativeElement,
      map: map,
      extent: extentInicial

    });



    const capaCatastro = new MapImageLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CATASTRO_MINERO_WGS84/MapServer",
      title: "Catastro Minero"
    });

    const capaDemarcacion = new MapImageLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer",
      title: "Demarcación"
    });


    const capaUTM17 = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_17/WEBGIS_CUADRICULAS_WGS84_17/MapServer/0",
      title: "Zona UTM 17"
    });

    const capaUTM18 = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_18/WEBGIS_CUADRICULAS_WGS84_18/MapServer/0",
      title: "Zona UTM 18"
    });

    const capaUTM19 = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_19/WEBGIS_CUADRICULAS_WGS84_19/MapServer/0",
      title: "Zona UTM 19"
    });

    const grupoUTM = new GroupLayer({
      title: "Cuadrículas UTM",
      visible: true,
      layers: [capaUTM17, capaUTM18, capaUTM19]
    });


    capaCatastro

    map.add(capaCatastro);
    map.add(grupoUTM);
    map.add(capaDemarcacion);
    const graphicsLayer = new GraphicsLayer();
    map.add(graphicsLayer);



    //Capas Para Validar

    //Iniciar Widget LayerList
    const layerList = new LayerList({
      view: view
    });
    const expandLayerList = new Expand({
      view: view,
      content: layerList,
      expanded: false,
      expandIcon: "layers" as any // 🔥 correcto
    });
    view.ui.add(expandLayerList, "top-right");

    const capaCatastro0 = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CATASTRO_MINERO_WGS84/MapServer/0",
      title: "Catastro Minero"
    });


    // 🎯 Inicializar Draw
    const draw = new Draw({ view });
    let action: any;
    let tipoActual: "point" | "polyline" | "polygon";

    const div = document.createElement("div");
    div.className = "esri-widget esri-component";

    div.style.padding = "10px";
    div.style.width = "200px";

    div.innerHTML = `  <div style="display:flex; flex-direction:column; gap:5px;">
    <button id="btnPoint" class="esri-button">📍 Punto</button>
    <button id="btnLine" class="esri-button">📏 Línea</button>
    <button id="btnPolygon" class="esri-button">🔷 Polígono</button>
    <button id="btnClear" class="esri-button esri-button--secondary">🧹 Limpiar</button>  </div>`;

    const expandDiv = new Expand({
      view: view,
      content: div,
      expandIcon: "add-in-edit" as any,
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
      // if (!map.findLayerById(urlLayer)) {
      //   capa.id = urlLayer;
      //   map.add(capa);
      // }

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

        dibujarVertices(geomSimplificada1, true);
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



    async function dibujarVertices(geometry: any, validar: any) {
      console.log("dibujarVertices");
      if (!geometry) return;




      view.goTo({
        target: geometry.extent.expand(1.5)
      });


      let vertices: number[][] = [];





      if (geometry.type === "polygon") {

        vertices = geometry.rings[0];
        if (validar) {
          // 🔥 1. eliminar duplicado
          vertices = limpiarVertices(vertices);

          // 🔥 2. asegurar sentido horario
          vertices = asegurarSentidoHorario(vertices);

          // 🔥 3. ordenar desde NW
          vertices = ordenarVerticesNE(vertices);
        }
      }
      console.log(vertices);
      let index = 1;

      vertices.forEach((coord: number[]) => {

        const punto = new Point({
          x: coord[0],
          y: coord[1],
          spatialReference: geometry.spatialReference
        });

        // 🔴 punto "+"
        const puntoGraphic = new Graphic({
          geometry: punto,
          symbol: new SimpleMarkerSymbol({
            color: new Color([255, 0, 0, 1]),
            outline: new SimpleLineSymbol({
              cap: "round",
              color: new Color([255, 0, 0, 1]),
              join: "round",
              miterLimit: 1,
              style: "solid",
              width: 1
            }),

            size: 10,
            style: "x",
            xoffset: 0,
            yoffset: 0
          })
        });

        // 🔢 número
        const textoGraphic = new Graphic({
          geometry: punto,
          symbol: new TextSymbol({
            text: index.toString(),
            color: "red",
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

      //Validar Geometria
      const errores = await validarPetitorio(geometry, vertices, geometry.spatialReference.wkid);

      if (errores.length > 0) {
        alert(errores.join("\n"));
      } else {
        console.log("✔ Petitorio válido");
      }


    }

    function ordenarVerticesNE(vertices: number[][]): number[][] {

      let startIndex = 0;

      vertices.forEach((v, i) => {

        const [x, y] = v;
        const [sx, sy] = vertices[startIndex];

        // 🔥 NORTE (Y mayor) + ESTE (X mayor)
        if (y > sy || (y === sy && x > sx)) {
          startIndex = i;
        }
      });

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

    function asegurarSentidoHorario(vertices: number[][]): number[][] {

      if (!esHorario(vertices)) {
        return [...vertices].reverse(); // 🔥 invertir
      }

      return vertices;
    }
    function esHorario(vertices: number[][]): boolean {

      let sum = 0;

      for (let i = 0; i < vertices.length; i++) {
        const [x1, y1] = vertices[i];
        const [x2, y2] = vertices[(i + 1) % vertices.length];

        sum += (x2 - x1) * (y2 + y1);
      }

      return sum > 0; // 🔥 true = horario
    }


    // Ubigeo

    const capaUbigeoDepartamento = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer/0", // 🔥 tu capa real
      outFields: ["*"]
    });

    const capaUbigeoProvincia = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer/1", // 🔥 tu capa real
      outFields: ["*"]
    });

    const capaUbigeoDistrito = new FeatureLayer({
      url: "https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer/2", // 🔥 tu capa real
      outFields: ["*"]
    });


    async function cargarDepartamentos() {
      console.log("Departamento");
      const query = capaUbigeoDepartamento.createQuery();
      query.where = "1=1";
      query.outFields = ["CD_DEPA", "NM_DEPA"];
      query.orderByFields = ["NM_DEPA"];
      //query.returnDistinctValues = true;


      const result = await capaUbigeoDepartamento.queryFeatures(query);

      const cmb = document.getElementById("cmbDepartamento") as HTMLSelectElement;

      cmb.innerHTML = "<option value=''>Seleccione</option>";

      result.features.forEach(f => {
        const depNM = f.attributes.NM_DEPA;
        const depCD = f.attributes.CD_DEPA;

        const opt = document.createElement("option");
        opt.value = depCD;
        opt.text = depNM;

        cmb.appendChild(opt);
      });
    }

    document.getElementById("cmbDepartamento")?.addEventListener("change", async (e: any) => {

      const dep = e.target.value;
      console.log(dep)
      UbigeoZoom(capaUbigeoDepartamento, `CD_DEPA = '${dep}'`, 17);

      const query = capaUbigeoProvincia.createQuery();
      query.where = `CD_DEPA = '${dep}'`;
      query.outFields = ["CD_PROV", "NM_PROV"];
      query.orderByFields = ["NM_PROV"];
      //query.returnDistinctValues = true;

      const result = await capaUbigeoProvincia.queryFeatures(query);

      const cmbProv = document.getElementById("cmbProvincia") as HTMLSelectElement;

      cmbProv.innerHTML = "<option value=''>Seleccione</option>";

      result.features.forEach(f => {
        const provCD = f.attributes.CD_PROV;
        const provNM = f.attributes.NM_PROV;

        const opt = document.createElement("option");
        opt.value = provCD;
        opt.text = provNM;

        cmbProv.appendChild(opt);
      });
    });


    document.getElementById("cmbProvincia")?.addEventListener("change", async (e: any) => {

      const dep = (document.getElementById("cmbDepartamento") as HTMLSelectElement).value;
      const prov = e.target.value;
      console.log(dep, prov)

      UbigeoZoom(capaUbigeoProvincia, `CD_DEPA  = '${dep}' AND CD_PROV  = '${prov}'`, 17);


      const query = capaUbigeoDistrito.createQuery();
      query.where = `CD_DEPA  = '${dep}' AND CD_PROV  = '${prov}'`;
      query.outFields = ["CD_DIST", "NM_DIST"];
      query.orderByFields = ["NM_DIST"];
      //query.returnDistinctValues = true;

      const result = await capaUbigeoDistrito.queryFeatures(query);

      const cmbDist = document.getElementById("cmbDistrito") as HTMLSelectElement;

      cmbDist.innerHTML = "<option value=''>Seleccione</option>";

      result.features.forEach(f => {
        const distNM = f.attributes.NM_DIST;
        const distCD = f.attributes.CD_DIST;

        const opt = document.createElement("option");
        opt.value = distCD;
        opt.text = distNM;

        cmbDist.appendChild(opt);
      });
    });

    document.getElementById("cmbDistrito")?.addEventListener("change", async (e: any) => {

      const dep = (document.getElementById("cmbDepartamento") as HTMLSelectElement).value;
      const prov = (document.getElementById("cmbProvincia") as HTMLSelectElement).value;
      const dist = e.target.value;
      console.log(dep, prov, dist)

      let where = `CD_DEPA ='${dep}' AND CD_PROV ='${prov}' AND CD_DIST ='${dist}'`;
      UbigeoZoom(capaUbigeoDistrito, where, 17);

    });


    async function UbigeoZoom(layer: any, where: any, zoom: number) {

      const query = layer.createQuery();
      query.where = where;
      query.returnGeometry = true;
      query.outFields = ["*"];

      const result = await layer.queryFeatures(query);

      if (result.features.length === 0) {
        console.warn("No se encontraron resultados");
        return;
      }

      const feature = result.features[0];
      const geom = feature.geometry;

      if (!geom) return;

      // 🔥 LIMPIAR GRÁFICOS ANTERIORES
      graphicsLayer.removeAll();

      // 🎨 DEFINIR SÍMBOLO SEGÚN TIPO
      let symbol: any;


      symbol = new SimpleFillSymbol({
        color: [255, 0, 0, 0.2],
        outline: { color: "red", width: 2 }
      })

      // 🔴 CREAR GRÁFICO
      const graphic = new Graphic({
        geometry: geom,
        symbol: symbol
      });

      graphicsLayer.add(graphic);

      // 🔍 ZOOM CORRECTO
      if (geom.extent) {
        await view.goTo({
          target: geom.extent.expand(1.5)
        });
      } else {
        await view.goTo({
          target: geom,
          zoom: zoom || 15
        });
      }

    }


    cargarDepartamentos();



    document.getElementById("fileExcel")?.addEventListener("change", (e: any) => {

      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();

      reader.onload = (evt: any) => {

        const data = new Uint8Array(evt.target.result);

        const workbook = XLSX.read(data, { type: "array" });

        workbookGlobal = workbook; // 🔥 guardar

        const cmb = document.getElementById("cmbHojas") as HTMLSelectElement;

        cmb.innerHTML = "<option value=''>Seleccione hoja</option>";

        workbook.SheetNames.forEach((name: string) => {

          const opt = document.createElement("option");
          opt.value = name;
          opt.text = name;

          cmb.appendChild(opt);
        });

      };

      reader.readAsArrayBuffer(file);
    });

    document.getElementById("cmbHojas")?.addEventListener("change", (e: any) => {

      const sheetName = e.target.value;

      if (!sheetName || !workbookGlobal) return;

      const sheet = workbookGlobal.Sheets[sheetName];

      const json = XLSX.utils.sheet_to_json(sheet);

      console.log("Datos hoja:", json);

      //procesarExcel(json);
      crearPoligonoDesdeExcel(json);
    });


    async function crearPoligonoDesdeExcel(data: any[]) {

      console.log("crearPoligonoDesdeExcel")
      graphicsLayer.removeAll();

      // 🔹 1. leer coordenadas UTM
      const verticesUTM = data.map(row => [
        parseFloat(row.X || row.CD_COREST),
        parseFloat(row.Y || row.CD_CORNOR)
      ]).filter(v => !isNaN(v[0]) && !isNaN(v[1]));

      if (verticesUTM.length < 3) {
        alert("Se requieren al menos 3 puntos");
        return;
      }

      // 🔹 2. obtener zona
      const zona = parseInt(data[0].PE_ZONGEO || data[0].Zona);

      if (!zona) {
        alert("No se encontró zona UTM");
        return;
      }

      const wkidUTM = 32700 + zona; // Perú (hemisferio sur)

      // 🔥 3. crear puntos en UTM
      const puntosUTM = verticesUTM.map(v => new Point({
        x: v[0],
        y: v[1],
        spatialReference: { wkid: wkidUTM }
      }));
      // 🔹 8. crear polígono
      const polygon = new Polygon({
        rings: [verticesUTM],
        spatialReference: { wkid: wkidUTM }
      });

      graphicsLayer.removeAll();
      const graphic = new Graphic({
        geometry: polygon,
        symbol: new SimpleFillSymbol({
          color: [0, 255, 0, 0.2],
          outline: { color: "green", width: 2 }
        })
      });

      graphicsLayer.add(graphic);


      dibujarVertices(polygon, false);
      // // 🔥 4. proyectar a WGS84
      // const params = new ProjectParameters({
      //   geometries: puntosUTM,
      //   outSpatialReference: new SpatialReference({ wkid: 4326 })
      // });

      // const puntosWGS84 = await geometryService.project(
      //   "https://utility.arcgisonline.com/ArcGIS/rest/services/Geometry/GeometryServer",
      //   params
      // );

      // // 🔥 5. convertir a array
      // let vertices = puntosWGS84.map(p => [p.x, p.y]);

      // // 🔥 6. limpiar + ordenar
      // vertices = limpiarVertices(vertices);
      // vertices = asegurarSentidoHorario(vertices);
      // vertices = ordenarVerticesNW(vertices);

      // // 🔥 7. cerrar polígono
      // vertices.push(vertices[0]);

      // // 🔹 8. crear polígono
      // const polygon = new Polygon({
      //   rings: [vertices],
      //   spatialReference: { wkid: 4326 }
      // });

      // const polygonWM = webMercatorUtils.geographicToWebMercator(polygon);

      // // 🔴 9. dibujar polígono
      // graphicsLayer.add(new Graphic({
      //   geometry: polygonWM,
      //   symbol: new SimpleFillSymbol({
      //     color: [0, 255, 0, 0.2],
      //     outline: { color: "green", width: 2 }
      //   })
      // }));

      // // 🔢 10. dibujar vértices numerados
      // dibujarVerticesDesdeArray(vertices);

      // // 🔍 11. zoom
      // view.goTo(polygonWM.extent.expand(1.5));
    }





    async function validarPetitorio(polygon: any, vertices: number[][], zona: number) {
      console.log('validarPetitorio');
      console.log(zona);
      const errores: string[] = [];

      //  Validaciones geométricas
      validarGeometria(vertices, errores);

      //  Validaciones espaciales
      //await validarCapas(polygon, errores);

      // Validaciones de área
      let area = await calcularAreaUTM(polygon);
      await validarArea(area, 'territorio', errores);

      //Validar Mar
      validarMar(polygon, errores, zona);

      //Valida Frontera
      validarFrontera(polygon, errores, zona);

      //Valida Traslape
      validarTraslape(polygon, errores, zona);

      //Valida ZonaUrbana
      validarZonaUrbana(polygon, errores, zona);



      //Interseccion con Petitorios
      validarDM(polygon, errores);


      //Valida Area Reservada
      validarAreaReservada(polygon, errores, zona);

      //Vertices Repetidos
      //validarVerticesRepetidos(vertices, errores);


      validarCuadriculaValida(polygon, errores, zona);


      console.log(errores);
      return errores;
    }

    function validarGeometria(vertices: number[][], errores: string[]) {

      // 🔹 1. mínimo puntos
      if (vertices.length < 3) {
        errores.push("Los datos ingresados no pueden formar un polígono");
        return;
      }

      // 🔹 2. validar cuadrícula (90°)
      for (let i = 0; i < vertices.length; i++) {

        const [x1, y1] = vertices[i];
        const [x2, y2] = vertices[(i + 1) % vertices.length]; // 🔥 cierra el polígono

        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);

        // ❌ si ambos cambian → diagonal
        if (dx > 0 && dy > 0) {
          errores.push("042_Las coordenadas ingresadas no forman una cuadrícula");
          return;
        }

        // ❌ si no cambia ninguno → punto repetido consecutivo
        if (dx === 0 && dy === 0) {
          errores.push("052_Las coordenadas no encierran cuadrícula debido a un vértice repetido");
          return;
        }
      }

      // 🔹 3. validar polígono simple (sin cruces)
      const polygon = new Polygon({
        rings: [vertices],
        spatialReference: { wkid: 4326 }
      });

      const simple = geometryEngine.simplify(polygon);

      if (!simple) {
        errores.push("Los datos ingresados no pueden formar un polígono");
      }
    }

    // function validarVerticesRepetidos(vertices: number[][], errores: string[]) {

    //   const set = new Set();

    //   for (let v of vertices) {
    //     const key = `${v[0]}-${v[1]}`;
    //     if (set.has(key)) {
    //       errores.push("052_Las coordenadas no encierran cuadrícula debido a un vértice repetido");
    //       return;
    //     }
    //     set.add(key);
    //   }
    // }




    function validarCuadricula(vertices: number[][], errores: string[]) {

      for (let i = 0; i < vertices.length - 1; i++) {

        const [x1, y1] = vertices[i];
        const [x2, y2] = vertices[i + 1];

        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);

        if (dx !== 0 && dy !== 0) {
          errores.push("042_Las coordenadas ingresadas no forman una cuadrícula");
          return;
        }
      }
    }





    async function validarMar(polygon: any, errores: string[], zona: any) {

      console.log("validarMar");

      let urlLayerMar = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_VALIDACION_DM_WGS84_${zona - 32700}/MapServer/5`;

      const capaMar = new FeatureLayer({
        url: urlLayerMar
      });

      const query = capaMar.createQuery();

      query.geometry = polygon;
      query.spatialRelationship = "intersects";
      query.where = "NOMBRE='MAR' and CODIGO='99'";
      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaMar.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      const interseccion = geometryEngine.intersect(polygon, geomQuery);

      if (!interseccion) return;

      // 3. calcular área (UTM)
      const area = await calcularAreaUTM(interseccion);

      // 4. validar
      if (area > 0) {
        errores.push(`'047_Las coordenadas se encuentra en zona marítima, 100 a 10 000 has`);
        if (area < 100 || area > 10000) {
          errores.push("053_El área está fuera de los límites de zona marítima");
        }
      }
    }


    async function validarFrontera(polygon: any, errores: string[], zona: any) {
      console.log("validarFrontera")

      let urlLayerFrontera = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_VALIDACION_DM_WGS84_${zona - 32700}/MapServer/5`;

      const capaFrontera = new FeatureLayer({
        url: urlLayerFrontera
      });

      const query = capaFrontera.createQuery();

      query.geometry = polygon;
      query.spatialRelationship = "intersects";
      query.where = "not(CODIGO = '99' Or CODIGO = '176')";
      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaFrontera.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      const interseccion = geometryEngine.intersect(polygon, geomQuery);

      if (!interseccion) return;

      // 3. calcular área (UTM)
      const area = await calcularAreaUTM(interseccion);



      // 4. validar
      if (area > 0) {
        errores.push(`'049_Las coordenadas se encuentran en zona de frontera, menores o mayores a 100 has`);
        if (area < 100 || area > 10000) {
          errores.push("056_El área está fuera de los límites de 10 a 100 has - ZONA DE FRONTERA");
        }
      }


    }



    async function validarTraslape(polygon: any, errores: string[], zona: any) {
      console.log("validarTraslape")

      let urlLayerTraslape = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_VALIDACION_DM_WGS84_${zona - 32700}/MapServer/4`;

      const capaTraslape = new FeatureLayer({
        url: urlLayerTraslape
      });

      const query = capaTraslape.createQuery();

      query.geometry = polygon;
      query.spatialRelationship = "intersects";

      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaTraslape.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      const interseccion = geometryEngine.intersect(polygon, geomQuery);

      if (!interseccion) return;

      // 3. calcular área (UTM)
      const area = await calcularAreaUTM(interseccion);



      // 4. validar
      if (area > 0) {
        errores.push(`050_Las coordenadas se encuentran en zona de traslape, menores o mayores a 100 has`);
        if (area < 100 || area > 10000) {
          errores.push("055_El área está fuera de los límites de 10 a 100 has - ZONA DE TRASLAPE");
        }
      }

    }

    async function validarZonaUrbana(polygon: any, errores: string[], zona: any) {
      console.log("ZonaUrbana")


      let urlLayerZonaUrbana = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_VALIDACION_DM_WGS84_${zona - 32700}/MapServer/1`;

      const capaZonaUrbana = new FeatureLayer({
        url: urlLayerZonaUrbana
      });



      const query = capaZonaUrbana.createQuery();

      query.geometry = polygon;
      query.spatialRelationship = "intersects";
      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaZonaUrbana.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      const interseccion = geometryEngine.intersect(polygon, geomQuery);

      if (!interseccion) return;

      // 3. calcular área (UTM)
      const area = await calcularAreaUTM(interseccion);



      // 4. validar
      if (area > 0) {
        errores.push(`051_Las coordenadas se encuentras sobre zona de expansión urbana, 10 a 100 has`);
        if (area < 100 || area > 10000) {
          errores.push("054_El área está fuera de los límites de 10 a 100 has - ZONA DE EXPANSIÓN URBANA");
        }
      }

    }

    async function validarAreaReservada(polygon: any, errores: string[], zona: any) {
      console.log("AreaReservada")


      let urlLayerAreaReservada = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_VALIDACION_DM_WGS84_${zona - 32700}/MapServer/2`;

      const capaAreaReservada = new FeatureLayer({
        url: urlLayerAreaReservada
      });


      //
      const query = capaAreaReservada.createQuery();

      query.geometry = polygon;
      query.spatialRelationship = "intersects";
      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaAreaReservada.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      const interseccion = geometryEngine.intersect(polygon, geomQuery);

      if (!interseccion) return;

      // 3. calcular área (UTM)
      const area = await calcularAreaUTM(interseccion);



      // 4. validar
      if (area > 0) {
        errores.push(`057_Las coordenadas se encuentran sobre zona de área reservada`);

      }


    }

    // async function validarCapa(polygon: any, capa: any, mensaje: string, errores: string[]) {

    //   const result = await capa.queryFeatures({
    //     geometry: polygon,
    //     spatialRelationship: "intersects"
    //   });

    //   if (result.features.length > 0) {
    //     errores.push(mensaje);
    //   }
    // }


    async function calcularAreaUTM(polygon: any) {

      // const geomUTM = await proyectarUTM(polygon, zona);

      return geometryEngine.planarArea(polygon, "hectares");
    }



    async function validarArea(area: number, tipo: string, errores: string[]) {

      if (tipo === "territorio") {
        if (area < 100 || area > 1000) {
          errores.push("048_El área está fuera de los límites de 100 a 1000 has");
        }
      }

      if (tipo === "mar") {
        if (area < 100 || area > 10000) {
          errores.push("053_Límite área mar");
        }
      }
    }



    async function validarDM(polygon: any, errores: string[]) {

      console.log("validarDM")

      let geometryWGS84;

      // 🔥 detectar SR
      const wkid = polygon.spatialReference?.wkid;

      if (wkid === 4326) {
        geometryWGS84 = polygon;
      }
      else if (wkid === 3857) {
        // WebMercator → WGS84
        geometryWGS84 = webMercatorUtils.webMercatorToGeographic(polygon);
      }
      else {
        // 🔥 UTM → WGS84 (usando geometryService)
        const params = new ProjectParameters({
          geometries: [polygon],
          outSpatialReference: new SpatialReference({ wkid: 4326 })
        });

        const resultProj = await geometryService.project(
          "https://utility.arcgisonline.com/ArcGIS/rest/services/Geometry/GeometryServer",
          params
        );

        geometryWGS84 = resultProj[0];
      }

      // 🔥 QUERY CORRECTO
      const result = await capaCatastro0.queryFeatures({
        geometry: geometryWGS84,
        spatialRelationship: "intersects",
        returnGeometry: false
      });

      if (result.features.length > 0) {
        errores.push("058_Las coordenadas se encuentran sobre " + (result.features.length - 1).toString() + " DM existente");
      }
    }

    async function validarCuadriculaValida(polygon: any, errores: string[], zona: any) {
      console.log("validarCuadriculaValida")



      let urlLayerCuadricula = `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/WGS84_${zona - 32700}/WEBGIS_CUADRICULAS_WGS84_${zona - 32700}/MapServer/0`;

      const capaCuadricula = new FeatureLayer({
        url: urlLayerCuadricula
      });

      const distancia = -0.1; // 🔥 metros (ejemplo)

      let polygonBuffer = geometryEngine.buffer(
        polygon,
        distancia,
        "meters"
      );

      if (Array.isArray(polygonBuffer)) {
        polygonBuffer = polygonBuffer[0]; // 🔥 tomar el primero
      }

      if (!polygonBuffer) return;

      //
      const query = capaCuadricula.createQuery();

      query.geometry = polygonBuffer;
      query.spatialRelationship = "intersects";
      query.returnGeometry = true;
      query.outFields = ["OBJECTID"];

      const result = await capaCuadricula.queryFeatures(query);

      if (result.features.length === 0) return;

      // 1. unir geometrías 
      const geoms = result.features
        .map(f => f.geometry)
        .filter(g => g != null);

      let geomQuery = null;

      if (geoms.length === 1) {
        geomQuery = geoms[0];
      } else {
        geomQuery = geometryEngine.union(geoms);
      }

      // 2. intersección
      //const interseccion = geometryEngine.intersect(polygon, geomQuery);

      //if (!interseccion) return;

      // 3. calcular área (UTM)
      const areaCuadricula = await calcularAreaUTM(geomQuery);

      const areaIngresado = await calcularAreaUTM(polygon);

      console.log(areaCuadricula)
      console.log(areaIngresado)

      // 4. validar
      if (areaCuadricula != areaIngresado) {
        errores.push(`No se adapta a la cuadricual permitida`);

      }


    }
































  }





}

