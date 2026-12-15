
import { CommonModule } from '@angular/common';
import { Component, OnInit, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService, esDependiente } from '../../../core/auth/auth.service';
import { errorAgenda } from '../../../shared/agenda/agenda';
import { SelectorAgendaComponent } from '../../../shared/agenda/selector-agenda.component';
import { IconoComponent } from '../../../shared/icono/icono.component';
import {
    DatosCliente,
    DatosClienteComponent,
    clienteVacio,
    errorCliente
} from '../../dependiente/datos-cliente/datos-cliente.component';

// =====================================================
// INTERFACES
// =====================================================

interface Servicio {
    id_servicio: number;
    nombre: string;
    descripcion: string;
    costo: number;
    tipo: string;
    activo: boolean | number | string;
}

interface ServicioEntrega {
    id_servicio: number;
    nombre: string;
    costo: number;
    activo?: boolean | number | string;
    tipo?: string;
}

interface ServiciosResponse {
    status?: string;
    total?: number;
    servicios?: Servicio[];
    data?: Servicio[];
}

interface CrearSolicitudDTO {
    id_servicio: number;
    municipio: string;
    nombre_destinatario: string;
    ci_destinatario: string;
    telefono_destinatario: string;
    direccion_servicio: string;
    fecha_programada: string;
}

type CategoriaServicio =
    | 'todos'
    | 'poda'
    | 'mantenimiento'
    | 'siembra'
    | 'diseno';

// =====================================================
// COMPONENTE
// =====================================================

@Component({
    selector: 'app-servicios',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        IconoComponent,
        SelectorAgendaComponent,
        DatosClienteComponent
    ],
    templateUrl: './servicios.component.html',
    styleUrls: [
        './servicios.component.css',
        '../../../shared/panel-lateral/panel-lateral.css'
    ]
})
export class ServiciosComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private readonly serviciosUrl =
        `${environment.apiUrl}/servicios`;

    private readonly solicitudesUrl =
        `${environment.apiUrl}/solicitudes`;

    private readonly claveSeleccion =
        'floralab_servicios_seleccionados';

    // =====================================================
    // SERVICIOS DEL CATÁLOGO
    // =====================================================

    servicios: Servicio[] = [];
    serviciosFiltrados: Servicio[] = [];
    serviciosSeleccionados: Servicio[] = [];

    categoriaSeleccionada: CategoriaServicio = 'todos';
    textoBusqueda = '';

    cargando = false;
    error = '';

    // =====================================================
    // LUGARES DISPONIBLES
    // =====================================================

    serviciosEntrega: ServicioEntrega[] = [];

    cargandoServiciosEntrega = false;
    errorServiciosEntrega = '';

    // El select conserva el identificador como texto.
    idServicioEntrega = '';

    // =====================================================
    // PANEL LATERAL
    // =====================================================

    carritoAbierto = false;
    mensajeSeleccion = '';

    // =====================================================
    // DATOS DEL FORMULARIO
    // =====================================================

    nombreDestinatario = '';
    ciDestinatario = '';
    telefonoDestinatario = '';
    direccionServicio = '';

    fechaProgramada = '';

    // Solo en mostrador (dependiente).
    cliente: DatosCliente = clienteVacio();

    solicitudEnviando = false;
    mensajeSolicitud = '';
    errorSolicitud = '';

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {
        this.cargarDatosDestinatario();
        this.cargarServicios();

        if (this.puedeSolicitar) {
            this.cargarServiciosEntrega();
        }
    }

    // =====================================================
    // USUARIO Y ROL
    // =====================================================

    get usuarioActual() {
        return this.authService.obtenerUsuario();
    }

    get esCliente(): boolean {
        return this.usuarioActual?.rol === 'cliente';
    }

    get enMostrador(): boolean {
        return esDependiente(this.usuarioActual);
    }

    // El cliente pide para sí; el dependiente, a nombre de un cliente.
    get puedeSolicitar(): boolean {
        return this.esCliente || this.enMostrador;
    }

    proponerDestinatario(c: DatosCliente): void {
        this.nombreDestinatario = this.validarNombre(`${c.nombre} ${c.apellidos}`.trim());
        this.ciDestinatario = this.validarCarnet(c.ci);
        this.telefonoDestinatario = this.validarTelefono(c.telefono);
        this.direccionServicio = c.direccion;
    }

    // =====================================================
    // VALIDACIONES DE DATOS PERSONALES
    // =====================================================

    validarNombre(valor: string): string {
        return (valor ?? '')
            .replace(/[^\p{L}\s]/gu, '')
            .replace(/\s{2,}/g, ' ');
    }

    bloquearCaracteresNombre(event: KeyboardEvent): void {
    // Permitir teclas de control y navegación.
    if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.key === 'Backspace' ||
        event.key === 'Delete' ||
        event.key === 'Tab' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === 'Enter'
    ) {
        return;
    }

    // Permitir únicamente letras Unicode y espacios.
    if (!/^[\p{L}\s]$/u.test(event.key)) {
        event.preventDefault();
    }
}

    validarCarnet(valor: string): string {
        return (valor ?? '')
            .replace(/\D/g, '')
            .slice(0, 11);
    }

    validarTelefono(valor: string): string {
        return (valor ?? '')
            .replace(/\D/g, '')
            .slice(0, 8);
    }

    nombreValido(): boolean {
    return /^[\p{L}]+(?:\s+[\p{L}]+)+$/u.test(
        this.nombreDestinatario.trim()
    );
    }

    carnetValido(): boolean {
        return /^\d{11}$/.test(this.ciDestinatario);
    }

    telefonoValido(): boolean {
        return /^\d{8}$/.test(this.telefonoDestinatario);
    }

    // =====================================================
    // CARGAR DATOS DEL USUARIO
    // =====================================================

    cargarDatosDestinatario(): void {
        const usuario = this.usuarioActual;

        // En mostrador el destinatario sale del cliente elegido.
        if (!usuario || this.enMostrador) {
            return;
        }

        this.nombreDestinatario = this.validarNombre(
            `${usuario.nombre ?? ''} ${usuario.apellidos ?? ''}`.trim()
        );

        this.ciDestinatario = this.validarCarnet(
            usuario.cliente?.ci ?? ''
        );

        this.telefonoDestinatario = this.validarTelefono(
            usuario.telefono ?? ''
        );

        this.direccionServicio =
            usuario.cliente?.direccion ?? '';

        this.fechaProgramada = '';
    }

    // =====================================================
    // INTERPRETAR RESPUESTAS DEL BACKEND
    // =====================================================

    private obtenerLista<T>(
        respuesta: T[] | ServiciosResponse
    ): T[] {
        if (Array.isArray(respuesta)) {
            return respuesta;
        }

        if (Array.isArray(respuesta.servicios)) {
            return respuesta.servicios as unknown as T[];
        }

        if (Array.isArray(respuesta.data)) {
            return respuesta.data as unknown as T[];
        }

        return [];
    }

    private estaActivo(valor: boolean | number | string | undefined): boolean {
        return (
            valor === true ||
            valor === 1 ||
            valor === '1' ||
            valor === 'true'
        );
    }

    // =====================================================
    // CARGAR SERVICIOS DEL CATÁLOGO
    // =====================================================

    cargarServicios(): void {
        this.cargando = true;
        this.error = '';

        this.http.get<ServiciosResponse | Servicio[]>(
            `${this.serviciosUrl}?activo=true`
        ).subscribe({
            next: respuesta => {
                const lista = this.obtenerLista<Servicio>(respuesta);

                this.servicios = lista
                    .filter(servicio => {
                        const tipo = this.normalizarTipo(servicio.tipo);

                        return (
                            this.estaActivo(servicio.activo) &&
                            tipo !== 'entrega'
                        );
                    })
                    .map(servicio => ({
                        ...servicio,
                        id_servicio: Number(servicio.id_servicio),
                        nombre: servicio.nombre ?? '',
                        descripcion: servicio.descripcion ?? '',
                        costo: Number(servicio.costo) || 0,
                        tipo: servicio.tipo ?? ''
                    }))
                    .filter(servicio =>
                        Number.isInteger(servicio.id_servicio) &&
                        servicio.id_servicio > 0
                    )
                    .sort((a, b) =>
                        a.nombre.localeCompare(b.nombre, 'es')
                    );

                if (this.puedeSolicitar) {
                    this.cargarSeleccion();
                    this.sincronizarSeleccion();
                } else {
                    this.serviciosSeleccionados = [];
                }

                this.filtrarServicios();
                this.cargando = false;
            },

            error: (error: HttpErrorResponse) => {
                console.error('Error al cargar servicios:', error);

                this.error =
                    error.error?.message ??
                    'No fue posible cargar los servicios. Comprueba la conexión con el servidor.';

                this.cargando = false;
            }
        });
    }

    // =====================================================
    // CARGAR LUGARES Y SUS COSTOS
    // =====================================================

    cargarServiciosEntrega(): void {
        this.cargandoServiciosEntrega = true;
        this.errorServiciosEntrega = '';

        this.http.get<ServiciosResponse | ServicioEntrega[]>(
            `${this.serviciosUrl}?tipo=entrega&activo=true`
        ).subscribe({
            next: respuesta => {
                const lista = this.obtenerLista<ServicioEntrega>(respuesta);

                this.serviciosEntrega = lista
                    .filter(servicio =>
                        servicio.activo === undefined ||
                        this.estaActivo(servicio.activo)
                    )
                    .map(servicio => ({
                        ...servicio,
                        id_servicio: Number(servicio.id_servicio),
                        nombre: (servicio.nombre ?? '')
                            .replace(/^\s*Entrega\s*[-–—]\s*/i, '')
                            .trim(),
                        costo: Number(servicio.costo) || 0
                    }))
                    .filter(servicio =>
                        Number.isInteger(servicio.id_servicio) &&
                        servicio.id_servicio > 0 &&
                        servicio.nombre.length > 0
                    )
                    .sort((a, b) =>
                        a.nombre.localeCompare(b.nombre, 'es')
                    );

                const lugarDisponible = this.serviciosEntrega.some(
                    servicio =>
                        String(servicio.id_servicio) === this.idServicioEntrega
                );

                if (!lugarDisponible) {
                    this.idServicioEntrega = '';
                }

                if (this.serviciosEntrega.length === 0) {
                    this.errorServiciosEntrega =
                        'No hay lugares disponibles actualmente.';
                }

                this.cargandoServiciosEntrega = false;
            },

            error: (error: HttpErrorResponse) => {
                console.error(
                    'Error al cargar los lugares disponibles:',
                    error
                );

                this.serviciosEntrega = [];
                this.idServicioEntrega = '';

                this.errorServiciosEntrega =
                    error.error?.message ??
                    'No fue posible cargar los lugares disponibles. Inténtalo nuevamente.';

                this.cargandoServiciosEntrega = false;
            }
        });
    }

    // =====================================================
    // LUGAR SELECCIONADO
    // =====================================================

    get servicioEntregaSeleccionado(): ServicioEntrega | undefined {
        return this.serviciosEntrega.find(
            servicio =>
                String(servicio.id_servicio) === this.idServicioEntrega
        );
    }

    get municipioSeleccionado(): string {
        return this.servicioEntregaSeleccionado?.nombre ?? '';
    }

    get costoEntrega(): number {
        return Number(this.servicioEntregaSeleccionado?.costo) || 0;
    }

    // =====================================================
    // FILTROS Y BÚSQUEDA
    // =====================================================

    seleccionarCategoria(categoria: CategoriaServicio): void {
        this.categoriaSeleccionada = categoria;
        this.filtrarServicios();
    }

    buscarServicio(): void {
        this.filtrarServicios();
    }

    filtrarServicios(): void {
        const busqueda = this.textoBusqueda
            .trim()
            .toLocaleLowerCase();

        this.serviciosFiltrados = this.servicios.filter(servicio => {
            const tipo = this.normalizarTipo(servicio.tipo);

            const coincideCategoria =
                this.categoriaSeleccionada === 'todos' ||
                tipo === this.categoriaSeleccionada;

            const nombre = (servicio.nombre ?? '').toLocaleLowerCase();
            const descripcion = (servicio.descripcion ?? '').toLocaleLowerCase();

            const coincideBusqueda =
                !busqueda ||
                nombre.includes(busqueda) ||
                descripcion.includes(busqueda);

            return coincideCategoria && coincideBusqueda;
        });
    }

    // =====================================================
    // NORMALIZACIÓN
    // =====================================================

    normalizarTipo(tipo: string | null | undefined): string {
        return (tipo ?? '')
            .trim()
            .toLocaleLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    obtenerCategoria(tipo: string): string {
        const etiquetas: Record<string, string> = {
            poda: 'Poda',
            mantenimiento: 'Mantenimiento',
            siembra: 'Siembra',
            diseno: 'Diseño',
            entrega: 'Entrega'
        };

        return etiquetas[this.normalizarTipo(tipo)] ?? (tipo || 'Servicio');
    }

    // =====================================================
    // LIMPIAR NOMBRE
    // =====================================================

    limpiarNombre(nombre: string | null | undefined): string {
        if (!nombre) {
            return '';
        }

        return nombre
            .replace(
                /^\s*(?:\[\s*seed\s*\]|seed)\s*(?:[-–—:|]\s*)?/i,
                ''
            )
            .trim();
    }

    // =====================================================
    // ICONOS
    // =====================================================

    obtenerIcono(tipo: string): string {
        const valor = this.normalizarTipo(tipo);

        if (valor.includes('diseno')) {
            return '🎨';
        }

        if (
            valor.includes('jardineria') ||
            valor.includes('siembra')
        ) {
            return '🌿';
        }

        if (
            valor.includes('mantenimiento') ||
            valor.includes('poda')
        ) {
            return '✂️';
        }

        if (valor.includes('entrega')) {
            return '🚚';
        }

        return '🌱';
    }

    // =====================================================
    // FORMATO DE PRECIOS
    // =====================================================

    formatearPrecio(costo: number): string {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(costo) || 0);
    }

    // =====================================================
    // RECUPERAR SELECCIÓN
    // =====================================================

    cargarSeleccion(): void {
        try {
            const guardado = sessionStorage.getItem(this.claveSeleccion);

            if (!guardado) {
                this.serviciosSeleccionados = [];
                return;
            }

            const ids: unknown = JSON.parse(guardado);

            if (!Array.isArray(ids)) {
                this.serviciosSeleccionados = [];
                sessionStorage.removeItem(this.claveSeleccion);
                return;
            }

            const identificadores = new Set<number>(
                ids
                    .map(Number)
                    .filter(id =>
                        Number.isInteger(id) && id > 0
                    )
            );

            this.serviciosSeleccionados = this.servicios.filter(
                servicio =>
                    identificadores.has(servicio.id_servicio)
            );
        } catch (error) {
            console.error(
                'Error al recuperar los servicios seleccionados:',
                error
            );

            this.serviciosSeleccionados = [];
            sessionStorage.removeItem(this.claveSeleccion);
        }
    }

    // =====================================================
    // GUARDAR SELECCIÓN
    // =====================================================

    guardarSeleccion(): void {
        try {
            const ids = this.serviciosSeleccionados.map(
                servicio => servicio.id_servicio
            );

            sessionStorage.setItem(
                this.claveSeleccion,
                JSON.stringify(ids)
            );
        } catch (error) {
            console.error(
                'No se pudo guardar la selección:',
                error
            );
        }
    }

    // =====================================================
    // SINCRONIZAR SELECCIÓN CON EL BACKEND
    // =====================================================

    sincronizarSeleccion(): void {
        const disponibles = new Map(
            this.servicios.map(servicio => [
                servicio.id_servicio,
                servicio
            ])
        );

        this.serviciosSeleccionados =
            this.serviciosSeleccionados
                .filter(servicio =>
                    disponibles.has(servicio.id_servicio)
                )
                .map(servicio =>
                    disponibles.get(servicio.id_servicio)!
                );

        this.guardarSeleccion();
    }

    // =====================================================
    // SELECCIONAR SERVICIO
    // =====================================================

    seleccionarServicio(servicio: Servicio): void {
        if (!this.puedeSolicitar || this.solicitudEnviando) {
            return;
        }

        const indice = this.serviciosSeleccionados.findIndex(
            item => item.id_servicio === servicio.id_servicio
        );

        if (indice >= 0) {
            this.serviciosSeleccionados.splice(indice, 1);
            this.mensajeSeleccion = 'Servicio eliminado de tu selección.';
        } else {
            this.serviciosSeleccionados.push({ ...servicio });
            this.mensajeSeleccion = 'Servicio agregado a tu selección.';
        }

        this.guardarSeleccion();
    }

    estaSeleccionado(id: number): boolean {
        return this.serviciosSeleccionados.some(
            servicio => servicio.id_servicio === id
        );
    }

    // =====================================================
    // RESUMEN DE SELECCIÓN
    // =====================================================

    get cantidadSeleccionada(): number {
        return this.serviciosSeleccionados.length;
    }

    get subtotalServicios(): number {
        return this.serviciosSeleccionados.reduce(
            (total, servicio) =>
                total + (Number(servicio.costo) || 0),
            0
        );
    }

    get totalSeleccionado(): number {
        return this.subtotalServicios + this.costoEntrega;
    }

    // =====================================================
    // PANEL LATERAL
    // =====================================================

    abrirCarrito(): void {
        if (!this.puedeSolicitar) {
            return;
        }

        this.mensajeSeleccion = '';
        this.mensajeSolicitud = '';
        this.errorSolicitud = '';
        this.carritoAbierto = true;
    }

    cerrarCarrito(): void {
        if (this.solicitudEnviando) {
            return;
        }

        this.carritoAbierto = false;
    }

    @HostListener('document:keydown.escape', ['$event'])
      impedirCerrarConEscape(event: KeyboardEvent): void {
      if (this.carritoAbierto) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    // =====================================================
    // QUITAR SERVICIO
    // =====================================================

    quitarServicio(id: number): void {
        if (this.solicitudEnviando) {
            return;
        }

        this.serviciosSeleccionados =
            this.serviciosSeleccionados.filter(
                servicio => servicio.id_servicio !== id
            );

        this.guardarSeleccion();
        this.mensajeSeleccion = 'Servicio eliminado de tu selección.';
    }

    // =====================================================
    // VACIAR SELECCIÓN
    // =====================================================

    vaciarSeleccion(): void {
        if (
            !this.serviciosSeleccionados.length ||
            this.solicitudEnviando
        ) {
            return;
        }

        if (confirm('¿Deseas quitar todos los servicios seleccionados?')) {
            this.serviciosSeleccionados = [];
            this.guardarSeleccion();

            this.mensajeSeleccion = 'Se ha limpiado tu selección.';
            this.errorSolicitud = '';
            this.mensajeSolicitud = '';
        }
    }

    // =====================================================
    // VALIDAR FORMULARIO
    // =====================================================

    private problemaFormulario(): string {
        const cliente = this.enMostrador ? errorCliente(this.cliente) : '';

        if (cliente) {
            return cliente;
        }

        const fecha = errorAgenda(this.fechaProgramada);

        if (fecha) {
            return `Fecha del servicio: ${fecha}`;
        }

        if (!this.municipioSeleccionado) {
            return 'Selecciona un municipio disponible.';
        }

        if (!this.nombreValido()) {
            return 'Escribe el nombre y los apellidos de quien recibe el servicio.';
        }

        if (!this.carnetValido()) {
            return 'El carné de identidad debe tener exactamente 11 dígitos.';
        }

        if (!this.telefonoValido()) {
            return 'El teléfono debe tener exactamente 8 dígitos.';
        }

        if (this.direccionServicio.trim().length < 5) {
            return 'Escribe la dirección donde se realizará el servicio.';
        }

        return '';
    }

    // =====================================================
    // CREAR SOLICITUDES
    // =====================================================

    crearSolicitudes(): void {
        this.mensajeSolicitud = '';
        this.errorSolicitud = '';

        if (!this.puedeSolicitar) {
            this.errorSolicitud =
                'No puedes registrar solicitudes con esta cuenta.';
            return;
        }

        if (this.solicitudEnviando) {
            return;
        }

        if (!this.serviciosSeleccionados.length) {
            this.errorSolicitud =
                'Debes seleccionar al menos un servicio.';
            return;
        }

        const problema = this.problemaFormulario();

        if (problema) {
            this.errorSolicitud = problema;
            return;
        }

        // Se envía el nombre del lugar, no el ID del servicio de entrega.
        const datosBase = {
            municipio: this.municipioSeleccionado.trim(),

            nombre_destinatario:
                this.nombreDestinatario.trim(),

            ci_destinatario:
                this.ciDestinatario.trim(),

            telefono_destinatario:
                this.telefonoDestinatario.trim(),

            direccion_servicio:
                this.direccionServicio.trim(),

            fecha_programada:
                this.fechaProgramada,

            ...(this.enMostrador && {
                ...(this.cliente.id_usuario && { id_usuario: Number(this.cliente.id_usuario) }),
                cliente: {
                    nombre: this.cliente.nombre.trim(),
                    apellidos: this.cliente.apellidos.trim(),
                    ci: this.cliente.ci,
                    telefono: this.cliente.telefono,
                    direccion: this.cliente.direccion.trim()
                }
            })
        };

        const serviciosAEnviar = [...this.serviciosSeleccionados];

        const solicitudes = serviciosAEnviar.map(servicio => {
            const datos: CrearSolicitudDTO = {
                id_servicio: servicio.id_servicio,
                ...datosBase
            };

            return this.http.post(
                this.solicitudesUrl,
                datos
            );
        });

        this.solicitudEnviando = true;

        forkJoin(solicitudes).subscribe({
            next: () => {
                this.solicitudEnviando = false;

                this.serviciosSeleccionados = [];
                this.guardarSeleccion();

                this.idServicioEntrega = '';

                this.fechaProgramada = '';

                this.errorSolicitud = '';
                this.mensajeSolicitud = this.enMostrador
                    ? 'La solicitud se registró correctamente.'
                    : '¡Tus solicitudes se han enviado correctamente!';

                if (this.enMostrador) {
                    this.cliente = clienteVacio();
                    this.proponerDestinatario(this.cliente);
                }

                // Se mantiene abierto el panel para que el cliente
                // pueda ver el mensaje de confirmación.
            },

            error: (error: HttpErrorResponse) => {
                console.error(
                    'Error al crear la solicitud:',
                    error
                );

                this.solicitudEnviando = false;

                this.errorSolicitud =
                    error.error?.message ??
                    error.error?.error ??
                    'No fue posible enviar las solicitudes. Comprueba los datos e inténtalo nuevamente.';
            }
        });
    }

    // =====================================================
    // RECARGAR
    // =====================================================

    reintentarCarga(): void {
        this.cargarServicios();

        if (this.puedeSolicitar) {
            this.cargarServiciosEntrega();
        }
    }
}
