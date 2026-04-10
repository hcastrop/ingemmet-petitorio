import Widget from '@arcgis/core/widgets/Widget';
import { tsx } from '@arcgis/core/widgets/support/widget';

interface DrawWidgetProps {
  onPoint: () => void;
  onLine: () => void;
  onPolygon: () => void;
}

export default class DrawWidget extends Widget {

  private onPoint: () => void;
  private onLine: () => void;
  private onPolygon: () => void;

  constructor(props: DrawWidgetProps) {
    super(props);
    this.onPoint = props.onPoint;
    this.onLine = props.onLine;
    this.onPolygon = props.onPolygon;
  }

  // ✅ ES OBLIGATORIO en ArcGIS JS 5.x
  override render() {

    return tsx(
      'div',
      { class: 'esri-widget esri-widget--panel' },

      // Título
      tsx(
        'div',
        { class: 'esri-widget__heading' },
        'Dibujar'
      ),

      // Botón Punto
      tsx(
        'button',
        { class: 'esri-button', onclick: this.onPoint },
        'Punto'
      ),

      // Botón Línea
      tsx(
        'button',
        { class: 'esri-button', onclick: this.onLine },
        'Línea'
      ),

      // Botón Polígono
      tsx(
        'button',
        { class: 'esri-button', onclick: this.onPolygon },
        'Polígono'
      )
    );
  }
}