import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { environment } from '../../../../environments/environment';
import { IconoComponent } from '../../../shared/icono/icono.component';

type EstadoSolicitud =
    | 'pendiente'
    | 'en_proceso'
    | 'completado'
    | 'cancelado'
    | 'incumplida';

type FiltroEstado =
    | 'todos'
    | 'pendiente'
    | 'en_proceso'
    | 'completado'
    | 'incumplida'
    | 'cancelado';

interface SolicitudCliente {
    id_solicitud: number;
    estado: EstadoSolicitud;
    nombre_destinatario: string | null;
    telefono_destinatario: string | null;
    direccion_servicio: string | null;
    fecha_gestion: string;
    fecha_programada: string | null;
    servicio?: {
        nombre?: string | null;
    } | null;
}

interface SolicitudesResponse {
    status?: string;
    total?: number;
    solicitudes?: SolicitudCliente[];
    data?: SolicitudCliente[];
}

@Component({
    selector: 'app-solicitudes',
    standalone: true,
    imports: [IconoComponent],
    templateUrl: './solicitudes.component.html',
    styleUrl: './solicitudes.component.css'
})
export class SolicitudesComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly solicitudesUrl = `${environment.apiUrl}/solicitudes`;

    readonly filtros: { valor: FiltroEstado; texto: string }[] = [
        { valor: 'todos', texto: 'Todos' },
        { valor: 'pendiente', texto: 'Pendiente' },
        { valor: 'en_proceso', texto: 'En proceso' },
        { valor: 'completado', texto: 'Entregado' },
        { valor: 'incumplida', texto: 'Incumplida' },
        { valor: 'cancelado', texto: 'Cancelado' }
    ];

    solicitudes = signal<SolicitudCliente[]>([]);
    cargando = signal(true);
    error = signal('');

    filtro = signal<FiltroEstado>('todos');
    busqueda = signal('');

    // =========================================
    // PAGINACIÓN
    // =========================================

    readonly registrosPorPagina = 8;

    paginaActual = signal(1);

    filtradas = computed<SolicitudCliente[]>(() => {
        const estado = this.filtro();
        const texto = this.normalizar(this.busqueda());

        return this.solicitudes().filter(solicitud => {

            if (estado !== 'todos' && solicitud.estado !== estado) {
                return false;
            }

            if (!texto) {
                return true;
            }

            const contenido = this.normalizar([
                solicitud.nombre_destinatario,
                solicitud.telefono_destinatario,
                solicitud.direccion_servicio,
                solicitud.servicio?.nombre,
                this.etiquetaEstado(solicitud.estado),
                this.formatearFecha(solicitud.fecha_gestion),
                this.formatearFechaProgramada(solicitud.fecha_programada)
            ].filter(Boolean).join(' '));

            return contenido.includes(texto);
        });
    });

    totalPaginas = computed(() => {
        return Math.max(
            1,
            Math.ceil(this.filtradas().length / this.registrosPorPagina)
        );
    });

    paginaSolicitudes = computed(() => {
        const inicio = (this.paginaActual() - 1) * this.registrosPorPagina;

        return this.filtradas().slice(
            inicio,
            inicio + this.registrosPorPagina
        );
    });

    textoRango = computed(() => {
        const total = this.filtradas().length;

        if (total === 0) {
            return 'Mostrando 0 de 0 solicitudes';
        }

        const inicio =
            (this.paginaActual() - 1) * this.registrosPorPagina + 1;

        const fin = Math.min(
            this.paginaActual() * this.registrosPorPagina,
            total
        );

        return `Mostrando ${inicio}-${fin} de ${total} solicitudes`;
    });

    aviso = signal('');
    errorAccion = signal('');
    cancelando = signal(0);

    sePuedeCancelar(solicitud: SolicitudCliente): boolean {
        return solicitud.estado === 'pendiente' || solicitud.estado === 'en_proceso';
    }

    cancelar(solicitud: SolicitudCliente): void {
        const servicio = solicitud.servicio?.nombre ?? 'este servicio';

        if (this.cancelando() || !confirm(`¿Cancelar la solicitud de "${servicio}"? No se puede deshacer.`)) {
            return;
        }

        this.errorAccion.set('');
        this.cancelando.set(solicitud.id_solicitud);

        this.http
            .patch<{ message: string }>(`${this.solicitudesUrl}/${solicitud.id_solicitud}/cancelar`, {})
            .subscribe({
                next: respuesta => {
                    this.cancelando.set(0);
                    this.aviso.set(respuesta.message);
                    setTimeout(() => this.aviso.set(''), 4000);
                    this.solicitudes.update(lista => lista.map(s =>
                        s.id_solicitud === solicitud.id_solicitud ? { ...s, estado: 'cancelado' } : s
                    ));
                },
                error: error => {
                    this.cancelando.set(0);
                    this.errorAccion.set(error.error?.message ?? 'No se pudo cancelar la solicitud.');
                }
            });
    }

    paginaAnterior(): void {
        if (this.paginaActual() > 1) {
            this.paginaActual.update(p => p - 1);
        }
    }

    paginaSiguiente(): void {
        if (this.paginaActual() < this.totalPaginas()) {
            this.paginaActual.update(p => p + 1);
        }
    }

    private reiniciarPaginacion(): void {
        this.paginaActual.set(1);
    }

    // =========================================
    // INICIALIZACIÓN
    // =========================================

    ngOnInit(): void {
        this.cargarSolicitudes();
    }

    // =========================================
    // CARGA DE DATOS
    // =========================================

    cargarSolicitudes(): void {
        this.cargando.set(true);
        this.error.set('');

        this.http.get<SolicitudesResponse | SolicitudCliente[]>(this.solicitudesUrl)
            .subscribe({
                next: respuesta => {
                    let lista: SolicitudCliente[] = [];

                    if (Array.isArray(respuesta)) {
                        lista = respuesta;
                    } else if (Array.isArray(respuesta.solicitudes)) {
                        lista = respuesta.solicitudes;
                    } else if (Array.isArray(respuesta.data)) {
                        lista = respuesta.data;
                    }

                    lista = [...lista].sort((a, b) => {
                        const fechaA = new Date(a.fecha_gestion).getTime() || 0;
                        const fechaB = new Date(b.fecha_gestion).getTime() || 0;

                        return fechaB - fechaA ||
                            b.id_solicitud - a.id_solicitud;
                    });

                    this.solicitudes.set(lista);
                    this.reiniciarPaginacion();
                    this.cargando.set(false);
                },

                error: (error: HttpErrorResponse) => {
                    console.error('Error al cargar las solicitudes:', error);

                    this.error.set(
                        error.error?.message ??
                        'No fue posible cargar tus solicitudes. Comprueba la conexión con el servidor.'
                    );

                    this.cargando.set(false);
                }
            });
    }

    // =========================================
    // FILTROS Y BÚSQUEDA
    // =========================================

    seleccionarFiltro(valor: FiltroEstado): void {
        this.filtro.set(valor);
        this.reiniciarPaginacion();
    }

    buscar(evento: Event): void {
        this.busqueda.set(
            (evento.target as HTMLInputElement).value
        );

        this.reiniciarPaginacion();
    }

    // =========================================
    // ESTADOS
    // =========================================

    etiquetaEstado(estado: EstadoSolicitud): string {
        switch (estado) {
            case 'pendiente': return 'Pendiente';
            case 'en_proceso': return 'En proceso';
            case 'completado': return 'Entregado';
            case 'cancelado': return 'Cancelado';
            case 'incumplida': return 'Incumplida';
            default: return estado;
        }
    }

    // =========================================
    // FECHAS
    // =========================================

    formatearFecha(valor: string | null | undefined): string {
        const fecha = this.aFecha(valor);
        return fecha ? this.dmy(fecha, false) : '';
    }

    formatearFechaProgramada(valor: string | null | undefined): string {
        if (!valor) {
            return '';
        }

        const fecha = this.aFecha(valor);

        if (!fecha) {
            return '';
        }

        const esMedianocheUtc = /T00:00:00(\.0+)?Z$/.test(valor);

        return this.dmy(fecha, esMedianocheUtc);
    }

    formatearHora(valor: string | null | undefined): string {
        const fecha = this.aFecha(valor);

        if (!fecha) {
            return '';
        }

        const horas24 = fecha.getHours();
        const minutos = String(fecha.getMinutes()).padStart(2, '0');
        const sufijo = horas24 >= 12 ? 'pm' : 'am';
        const horas12 = horas24 % 12 || 12;

        return `${String(horas12).padStart(2, '0')}:${minutos} ${sufijo}`;
    }

    private dmy(fecha: Date, utc: boolean): string {
        const dia = utc ? fecha.getUTCDate() : fecha.getDate();
        const mes = (utc ? fecha.getUTCMonth() : fecha.getMonth()) + 1;
        const anio = utc ? fecha.getUTCFullYear() : fecha.getFullYear();

        return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio}`;
    }

    private aFecha(valor: string | null | undefined): Date | null {
        if (!valor) {
            return null;
        }

        const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);

        if (soloFecha) {
            return new Date(
                Number(soloFecha[1]),
                Number(soloFecha[2]) - 1,
                Number(soloFecha[3])
            );
        }

        const fecha = new Date(valor);

        return Number.isNaN(fecha.getTime()) ? null : fecha;
    }

    // =========================================
    // NORMALIZACIÓN
    // =========================================

    private normalizar(texto: string): string {
        return texto
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }
}