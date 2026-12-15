import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-icono',
    standalone: true,
    template: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
             aria-hidden="true" focusable="false">
            @switch (nombre) {
                @case ('marca') {
                    <path d="M12 20V11.5" />
                    <path fill="currentColor" d="M12 14.5C6 14.5 4.5 9.5 4.5 6.5 10 6.5 13 9 12 14.5z" />
                    <path fill="currentColor" d="M12 11.5C12 5.5 16 3 20.5 3.5 20.5 9 17.5 12.5 12 11.5z" />
                }
                @case ('tienda') {
                    <path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-5h6v5" />
                }
                @case ('productos') {
                    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
                    <path d="M4 7.5L12 12l8-4.5M12 12v9" />
                }
                @case ('hoja') {
                    <path d="M20 4C11 4 5 10 5 20c9 0 15-7 15-16z" />
                    <path d="M5 20l8-8" />
                }
                @case ('carrito') {
                    <circle cx="9" cy="20" r="1.4" />
                    <circle cx="17" cy="20" r="1.4" />
                    <path d="M3 4h2.5l2 11h10l2-8H7" />
                }
                @case ('servicios') {
                    <path d="M14.5 6.5a3.5 3.5 0 0 0 4.4 4.4l-9.7 9.7a2 2 0 0 1-2.8-2.8l9.7-9.7zM5 5l4 4" />
                }
                @case ('solicitudes') {
                    <rect x="6" y="5" width="12" height="16" rx="2" />
                    <path d="M9 5V4h6v1M9 11h6M9 15h6" />
                }
                @case ('perfil') {
                    <circle cx="10" cy="8" r="3.5" />
                    <path d="M3.5 20c0-3.6 3-6 6.5-6" />
                    <circle cx="18" cy="17" r="2.3" />
                    <path d="M18 13.4v1.2M18 19.4v1.2M14.9 15.2l1 .6M20.1 18.2l1 .6M14.9 18.8l1-.6M20.1 15.8l1-.6" />
                }
                @case ('salir') {
                    <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />
                }
                @case ('ojo') {
                    <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
                    <circle cx="12" cy="12" r="3" />
                }
                @case ('ojocerrado') {
                    <path d="M3 3l18 18M10.6 5.2A10 10 0 0 1 12 5c6.5 0 10.5 7 10.5 7a17 17 0 0 1-3.2 4M6.5 6.8C3.6 8.6 1.5 12 1.5 12S5.5 19 12 19a9.8 9.8 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                }
                @case ('buscar') {
                    <circle cx="11" cy="11" r="7" />
                    <path d="M16.5 16.5L21 21" />
                }
                @case ('planta') {
                    <path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 2.5 6 7 6zM12 14c0-3.2 2.4-5 6-5 0 3.4-2.2 5-6 5z" />
                }
                @case ('accesorio') {
                    <rect x="4" y="6" width="16" height="4" rx="1.5" />
                    <path d="M5.5 10l1.4 10h10.2L18.5 10" />
                }
                @case ('estadisticas') {
                    <path d="M4 20V4M4 20h16M8 15l4-4 3 3 5-6" />
                }
                @case ('nomina') {
                    <rect x="3" y="6" width="18" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.6" />
                    <path d="M6.5 9.5v.01M17.5 14.5v.01" />
                }
                @case ('mazo') {
                    <path d="M13.5 4.5l6 6M10.5 7.5l6 6M12 6l-6 6 3 3 6-6M10.5 13.5L4 20M14 20h7" />
                }
                @case ('iniciar') {
                    <path d="M8 5l11 7-11 7z" />
                }
                @case ('check') {
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                }
                @case ('usuarios') {
                    <circle cx="9" cy="8" r="3.2" />
                    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
                    <circle cx="17" cy="9" r="2.4" />
                    <path d="M16 14.6c2.8 0 5 1.8 5 4.4" />
                }
                @case ('usuario') {
                    <circle cx="12" cy="8" r="3.6" />
                    <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
                }
                @case ('etiqueta') {
                    <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
                    <circle cx="7.5" cy="7.5" r="1.3" />
                }
                @case ('telefono') {
                    <path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z" />
                }
                @case ('candado') {
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                }
                @case ('tarjeta') {
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <circle cx="9" cy="11" r="2" />
                    <path d="M6 16c.6-1.6 1.8-2.3 3-2.3s2.4.7 3 2.3M14.5 10h4M14.5 13.5h3" />
                }
                @case ('ubicacion') {
                    <path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z" />
                    <circle cx="12" cy="10" r="2.5" />
                }
                @case ('dinero') {
                    <path d="M12 3v18M16.5 7.5c-.8-1.2-2.3-2-4.5-2-2.6 0-4 1.2-4 3 0 4.5 9 2 9 6.5 0 1.8-1.6 3-4.5 3-2.3 0-3.9-.9-4.7-2.3" />
                }
                @case ('volver') {
                    <path d="M20 12H4M10 6l-6 6 6 6" />
                }
                @case ('guardar') {
                    <path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
                    <path d="M8 3v5h7V3M8 21v-7h8v7" />
                }
                @case ('imagen') {
                    <rect x="3" y="4" width="18" height="16" rx="2.5" />
                    <circle cx="9" cy="10" r="1.8" />
                    <path d="M4 18l5-5 4 4 3-3 4 4" />
                }
                @case ('escudo') {
                    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
                    <path d="M9 12l2.2 2.2L15.5 10" />
                }
                @case ('reloj') {
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                }
                @case ('calendario') {
                    <rect x="4" y="5" width="16" height="15" rx="2" />
                    <path d="M4 10h16M8 3v4M16 3v4" />
                }
                @case ('editar') {
                    <path d="M4 20h4L19 9l-4-4L4 16z" />
                    <path d="M13.5 6.5l4 4" />
                }
                @case ('papelera') {
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                }
                @case ('mas') {
                    <path d="M12 5v14M5 12h14" />
                }
                @case ('cerrar') {
                    <path d="M6 6l12 12M18 6L6 18" />
                }
            }
        </svg>
    `,
    styles: [`
        :host {
            display: inline-flex;
            flex: none;
            width: 1em;
            height: 1em;
            line-height: 0;
        }

        svg {
            width: 100%;
            height: 100%;
        }
    `]
})
export class IconoComponent {
    @Input() nombre = '';
}