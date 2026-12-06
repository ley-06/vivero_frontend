
import {
  Component,
  AfterViewInit,
  OnDestroy,
  HostListener
} from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.scss'
})
export class InicioComponent implements AfterViewInit, OnDestroy {

  nombreVivero = 'FloraLab';

  productos = [
    {
      titulo: 'Plantas',
      texto: 'Interior, exterior, suculentas, aromáticas y ejemplares singulares, seleccionados uno a uno.',
      img: 'planta'
    },
    {
      titulo: 'Accesorios',
      texto: 'Macetas de cerámica, barro y piedra, y pequeños detalles para la tierra: honguitos, estacas y piedras decorativas.',
      img: 'accesorio'
    }
  ];

  servicios = [
    {
      n: '01',
      titulo: 'Jardinería',
      texto: 'Plantación, poda y puesta a punto de jardines, terrazas y balcones con criterio botánico.'
    },
    {
      n: '02',
      titulo: 'Diseño',
      texto: 'Proyectos de paisajismo a medida: composición, paleta vegetal y armonía con tu espacio.'
    },
    {
      n: '03',
      titulo: 'Mantenimiento',
      texto: 'Cuidado periódico para que cada planta se mantenga sana, viva y espléndida durante todo el año.'
    }
  ];

  valores = [
    {
      titulo: 'Aire más puro',
      texto: 'Las plantas renuevan el ambiente y aportan frescura a tu hogar.'
    },
    {
      titulo: 'Calma y enfoque',
      texto: 'Rodearte de verde reduce el estrés y favorece la concentración.'
    },
    {
      titulo: 'Rituales diarios',
      texto: 'Cuidar una planta crea pausas conscientes en tu rutina.'
    },
    {
      titulo: 'Espacios con alma',
      texto: 'Lo natural da carácter y calidez a cada rincón.'
    }
  ];

  private observer?: IntersectionObserver;

  barraDesplazada = false;

  @HostListener('window:scroll')
  alDesplazarse(): void {
    this.barraDesplazada = window.scrollY > 40;
  }

  ngAfterViewInit(): void {

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.rev').forEach(elemento => {
        elemento.classList.add('in');
      });
      return;
    }

    this.observer = new IntersectionObserver((elementos) => {

      elementos.forEach(elemento => {

        if (elemento.isIntersecting) {
          elemento.target.classList.add('in');
          this.observer?.unobserve(elemento.target);
        }

      });

    }, {
      threshold: 0.12
    });

    document.querySelectorAll('.rev').forEach(elemento => {
      this.observer?.observe(elemento);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
