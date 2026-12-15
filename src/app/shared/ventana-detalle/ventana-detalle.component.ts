import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    Output,
    ViewChild
} from '@angular/core';

import { IconoComponent } from '../icono/icono.component';

export interface CampoDetalle {
    etiqueta: string;
    valor: string;
    // Ocupa las dos columnas (textos largos).
    ancho?: boolean;
}

export interface SeccionDetalle {
    titulo: string;
    campos: CampoDetalle[];
}

// Ventana "ver" compartida por las gestiones. Usa <dialog>, que ya resuelve
// el foco y el cierre con Escape. El contenido extra (tablas) se proyecta.
@Component({
    selector: 'app-ventana-detalle',
    standalone: true,
    imports: [IconoComponent],
    templateUrl: './ventana-detalle.component.html',
    styleUrl: './ventana-detalle.component.css'
})
export class VentanaDetalleComponent implements AfterViewInit {

    @Input({ required: true }) titulo = '';
    @Input() subtitulo = '';
    @Input() imagen: string | null = null;
    @Input() icono = '';
    @Input() secciones: SeccionDetalle[] = [];

    @Output() cerrar = new EventEmitter<void>();

    @ViewChild('dialogo', { static: true })
    private dialogo!: ElementRef<HTMLDialogElement>;

    ngAfterViewInit(): void {
        this.dialogo.nativeElement.showModal();
    }

    // Clic fuera de la caja.
    alPulsarFondo(evento: MouseEvent): void {
        if (evento.target === this.dialogo.nativeElement) {
            this.cerrar.emit();
        }
    }

    alCancelar(evento: Event): void {
        evento.preventDefault();
        this.cerrar.emit();
    }
}
