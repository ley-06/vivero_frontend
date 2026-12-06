
import { CommonModule } from '@angular/common';
import { Component, OnInit, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';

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
    | 'diseno'
    | 'jardineria'
    | 'mantenimiento';

// =====================================================
// COMPONENTE
// =====================================================

@Component({
    selector: 'app-servicios',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule
    ],
    templateUrl: './servicios.component.html',
    styleUrl: './servicios.component.css'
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
    fechaSeleccionada = '';
    horaSeleccionada = '';

    solicitudEnviando = false;
    mensajeSolicitud = '';
    errorSolicitud = '';

    // =====================================================
    // CALENDARIO
    // =====================================================

    mesCalendario = new Date().getMonth();
    anioCalendario = new Date().getFullYear();

    readonly diasSemana = [
        'Lun',
        'Mar',
        'Mié',
        'Jue',
        'Vie',
        'Sáb',
        'Dom'
    ];
    
    get esMesActual(): boolean {
    const hoy = new Date();

    return (
        this.anioCalendario === hoy.getFullYear() &&
        this.mesCalendario === hoy.getMonth()
    );
}
    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {
        this.cargarDatosDestinatario();
        this.cargarServicios();

        if (this.esCliente) {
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

    // =====================================================
    // FECHA ACTUAL
    // =====================================================

    get fechaHoy(): string {
        const hoy = new Date();

        return [
            hoy.getFullYear(),
            String(hoy.getMonth() + 1).padStart(2, '0'),
            String(hoy.getDate()).padStart(2, '0')
        ].join('-');
    }

    get horaMinima(): string {
        if (this.fechaSeleccionada !== this.fechaHoy) {
            return '00:00';
        }

        const ahora = new Date();

        return (
            `${String(ahora.getHours()).padStart(2, '0')}:` +
            `${String(ahora.getMinutes()).padStart(2, '0')}`
        );
    }

    get nombreMesCalendario(): string {
        const nombre = new Date(
            this.anioCalendario,
            this.mesCalendario,
            1
        ).toLocaleDateString('es', {
            month: 'long',
            year: 'numeric'
        });

        return nombre.charAt(0).toLocaleUpperCase('es') + nombre.slice(1);
    }

    // =====================================================
    // GENERAR DÍAS DEL CALENDARIO
    // =====================================================

    get diasCalendario(): (number | null)[] {
        const primerDia = new Date(
            this.anioCalendario,
            this.mesCalendario,
            1
        ).getDay();

        // La semana comienza el lunes.
        const espaciosIniciales = (primerDia + 6) % 7;

        const cantidadDias = new Date(
            this.anioCalendario,
            this.mesCalendario + 1,
            0
        ).getDate();

        return [
            ...Array(espaciosIniciales).fill(null),
            ...Array.from(
                { length: cantidadDias },
                (_, indice) => indice + 1
            )
        ];
    }

    obtenerFechaDia(dia: number): string {
        return [
            this.anioCalendario,
            String(this.mesCalendario + 1).padStart(2, '0'),
            String(dia).padStart(2, '0')
        ].join('-');
    }

    // =====================================================
    // DISPONIBILIDAD DE LOS DÍAS
    // =====================================================

    esDomingo(dia: number): boolean {
        return new Date(
            this.anioCalendario,
            this.mesCalendario,
            dia
        ).getDay() === 0;
    }

    diaDeshabilitado(dia: number): boolean {
        const fecha = new Date(
            this.anioCalendario,
            this.mesCalendario,
            dia
        );

        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        return fecha < hoy || fecha.getDay() === 0;
    }

    // =====================================================
    // SELECCIONAR FECHA
    // =====================================================

    seleccionarDia(dia: number): void {
        if (this.diaDeshabilitado(dia)) {
            return;
        }

        this.fechaSeleccionada = this.obtenerFechaDia(dia);

        // Si cambia el día, se conserva la hora elegida.
        this.actualizarFechaProgramada();

        this.errorSolicitud = '';
    }

    // =====================================================
    // NAVEGACIÓN DEL CALENDARIO
    // =====================================================

    mesAnterior(): void {
        const anterior = new Date(
            this.anioCalendario,
            this.mesCalendario - 1,
            1
        );

        const hoy = new Date();

        const primerDiaMesActual = new Date(
            hoy.getFullYear(),
            hoy.getMonth(),
            1
        );

        if (anterior < primerDiaMesActual) {
            return;
        }

        this.mesCalendario = anterior.getMonth();
        this.anioCalendario = anterior.getFullYear();
    }

    mesSiguiente(): void {
        const siguiente = new Date(
            this.anioCalendario,
            this.mesCalendario + 1,
            1
        );

        this.mesCalendario = siguiente.getMonth();
        this.anioCalendario = siguiente.getFullYear();
    }

    // =====================================================
    // ACTUALIZAR FECHA Y HORA
    // =====================================================

    actualizarFechaProgramada(): void {
        this.fechaProgramada =
            this.fechaSeleccionada && this.horaSeleccionada
                ? `${this.fechaSeleccionada}T${this.horaSeleccionada}`
                : '';

        this.errorSolicitud = '';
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

        if (!usuario) {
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
        this.fechaSeleccionada = '';
        this.horaSeleccionada = '';

        const hoy = new Date();

        this.mesCalendario = hoy.getMonth();
        this.anioCalendario = hoy.getFullYear();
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

                if (this.esCliente) {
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
        const valor = this.normalizarTipo(tipo);

        switch (valor) {
            case 'diseno':
                return 'Diseño';

            case 'jardineria':
            case 'siembra':
                return 'Jardinería';

            case 'mantenimiento':
            case 'poda':
                return 'Mantenimiento';

            case 'entrega':
                return 'Entrega';

            default:
                return tipo || 'Servicio';
        }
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
        if (!this.esCliente || this.solicitudEnviando) {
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
        if (!this.esCliente) {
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
    // VALIDAR FECHA Y HORA
    // =====================================================

    fechaProgramadaValida(): boolean {
        if (!this.fechaSeleccionada || !this.horaSeleccionada) {
            return false;
        }

        // Comprobar el formato antes de construir la fecha.
        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(this.fechaSeleccionada) ||
            !/^\d{2}:\d{2}$/.test(this.horaSeleccionada)
        ) {
            return false;
        }

        const fecha = new Date(
            `${this.fechaSeleccionada}T${this.horaSeleccionada}:00`
        );

        if (Number.isNaN(fecha.getTime())) {
            return false;
        }

        // Evitar fechas normalizadas por JavaScript.
        const [anio, mes, dia] = this.fechaSeleccionada
            .split('-')
            .map(Number);

        if (
            fecha.getFullYear() !== anio ||
            fecha.getMonth() !== mes - 1 ||
            fecha.getDate() !== dia
        ) {
            return false;
        }

        if (fecha.getDay() === 0) {
            return false;
        }

        return fecha.getTime() > Date.now();
    }

    // =====================================================
    // VALIDAR FORMULARIO
    // =====================================================

    formularioSolicitudValido(): boolean {
        return (
            this.esCliente &&
            this.nombreValido() &&
            this.carnetValido() &&
            this.telefonoValido() &&
            this.direccionServicio.trim().length > 0 &&
            !!this.idServicioEntrega &&
            !!this.municipioSeleccionado &&
            !this.cargandoServiciosEntrega &&
            !this.errorServiciosEntrega &&
            this.fechaProgramadaValida() &&
            this.serviciosSeleccionados.length > 0
        );
    }

    // =====================================================
    // CREAR SOLICITUDES
    // =====================================================

    crearSolicitudes(): void {
        this.mensajeSolicitud = '';
        this.errorSolicitud = '';

        if (!this.esCliente) {
            this.errorSolicitud =
                'Solo los clientes pueden realizar solicitudes.';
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

        if (!this.formularioSolicitudValido()) {
            this.errorSolicitud =
                'Comprueba los datos: el nombre debe contener solo letras y espacios, el carné debe tener 11 dígitos, el teléfono debe tener 8 dígitos y debes seleccionar un lugar, una fecha y una hora válidos. No se permiten solicitudes para los domingos.';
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
                this.fechaProgramada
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
                this.fechaSeleccionada = '';
                this.horaSeleccionada = '';

                this.errorSolicitud = '';
                this.mensajeSolicitud =
                    '¡Tus solicitudes se han enviado correctamente!';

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

        if (this.esCliente) {
            this.cargarServiciosEntrega();
        }
    }
}
