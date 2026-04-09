
import { Injectable } from '@angular/core';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Geometry from '@arcgis/core/geometry/Geometry';
@Injectable({providedIn:'root'})
export class CadastralQueryService{ async intersect(g:Geometry,layers:FeatureLayer[]){ const res:any[]=[]; for(const layer of layers){ const q=layer.createQuery(); q.geometry=g; q.spatialRelationship='intersects'; q.returnGeometry=true; q.outFields=layer.outFields; const r=await layer.queryFeatures(q); res.push({layerId:layer.id,count:r.features.length,features:r.features}); } return res; }}
