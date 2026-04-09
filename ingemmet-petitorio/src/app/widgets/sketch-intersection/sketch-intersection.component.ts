import { Component, Input, OnInit } from '@angular/core';

import MapView from '@arcgis/core/views/MapView';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Sketch from '@arcgis/core/widgets/Sketch';

import { CadastralQueryService } from '../../services/cadastral-query.service';

@Component({
    selector: 'app-sketch-intersection',
    standalone: true,            // ✅ OBLIGATORIO
    template: ''
})
export class SketchIntersectionComponent implements OnInit {

    @Input() view!: MapView;
    @Input() layers!: FeatureLayer[];

    private layer!: GraphicsLayer;

    constructor(
        private cadastralService: CadastralQueryService
    ) { }

    ngOnInit(): void {
        this.layer = new GraphicsLayer();
        this.view.map?.add(this.layer);

        const sketch = new Sketch({
            view: this.view,
            layer: this.layer,
            creationMode: 'single',
            availableCreateTools: ['polygon', 'rectangle']
        });

        this.view.ui.add(sketch, 'top-right');
        sketch.on('create', async (e) => {

            // ✅ Validación estricta (OBLIGATORIA)
            if (
                e.state !== 'complete' ||
                !e.graphic ||
                !e.graphic.geometry
            ) {
                return;
            }

            const geometry = e.graphic.geometry;

            this.layer.removeAll();
            this.layer.add(e.graphic);

            const results =
                await this.cadastralService.intersect(
                    geometry,
                    this.layers
                );

            results
                .flatMap(r => r.features)
                .forEach(f => this.layer.add(f));
        });
        
    }
}