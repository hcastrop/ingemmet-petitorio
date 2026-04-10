import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MapaComponent } from './mapa/mapa.component';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MapaComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'ingemmet-petitorio-v2';
}
