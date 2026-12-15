import { dinero, fechaHora, nombreCompleto } from '../formatos';
import { SeccionDetalle } from '../ventana-detalle/ventana-detalle.component';

export type EstadoSolicitud =
    | 'pendiente'
    | 'en_proceso'
    | 'completado'
    | 'incumplida'
    | 'cancelado';

export interface Solicitud {
    id_solicitud: number;
    estado: EstadoSolicitud;
    fecha_gestion: string;
    fecha_programada: string | null;
    fecha_realizacion: string | null;
    costo_servicio: number;
    costo_lugar: number;
    municipio: string | null;
    nombre_cliente: string | null;
    apellidos_cliente: string | null;
    telefono_cliente: string | null;
    nombre_destinatario: string | null;
    ci_destinatario: string | null;
    telefono_destinatario: string | null;
    direccion_servicio: string | null;
    porcentaje_comision: number | null;
    comision_trabajador: number;
    descuento_incumplimiento: number;
    motivo_incumplimiento: string | null;
    fecha_incumplimiento: string | null;
    fecha_descuento: string | null;
    servicio?: { nombre: string; tipo: string } | null;
    usuario?: { nombre: string; apellidos: string; telefono: string | null } | null;
    trabajador?: {
        id_trabajador: number;
        usuario?: { nombre: string; apellidos: string } | null;
    } | null;
}

export const ESTADOS: { valor: EstadoSolicitud; texto: string; filtro: string }[] = [
    { valor: 'pendiente', texto: 'Pendiente', filtro: 'Pendientes' },
    { valor: 'en_proceso', texto: 'En proceso', filtro: 'En proceso' },
    { valor: 'completado', texto: 'Completada', filtro: 'Completadas' },
    { valor: 'incumplida', texto: 'Incumplida', filtro: 'Incumplidas' },
    { valor: 'cancelado', texto: 'Cancelada', filtro: 'Canceladas' }
];

export const textoEstado = (estado: EstadoSolicitud): string =>
    ESTADOS.find(e => e.valor === estado)?.texto ?? estado;

export const estaAbierta = (s: Solicitud): boolean =>
    s.estado === 'pendiente' || s.estado === 'en_proceso';

export const descuentoPendiente = (s: Solicitud): boolean =>
    s.estado === 'incumplida' && !s.motivo_incumplimiento;

// Lo escrito en la solicitud manda sobre la cuenta; sin cuenta solo hay lo primero.
export const nombreCliente = (s: Solicitud): string =>
    nombreCompleto({ nombre: s.nombre_cliente ?? '', apellidos: s.apellidos_cliente ?? '' }) ||
    nombreCompleto(s.usuario) ||
    s.nombre_destinatario ||
    '—';

export const textoBusqueda = (s: Solicitud): string =>
    [
        nombreCliente(s),
        s.nombre_destinatario,
        s.servicio?.nombre,
        nombreCompleto(s.trabajador?.usuario),
        s.direccion_servicio
    ].join(' ');

// Datos comunes de la ventana "ver".
export const seccionesSolicitud = (s: Solicitud): SeccionDetalle[] => [
    {
        titulo: 'Solicitud',
        campos: [
            { etiqueta: 'Servicio', valor: s.servicio?.nombre ?? '—' },
            { etiqueta: 'Costo', valor: dinero(s.costo_servicio) },
            ...(Number(s.costo_lugar) > 0
                ? [{ etiqueta: 'Costo del lugar', valor: dinero(s.costo_lugar) }]
                : []),
            { etiqueta: 'Estado', valor: textoEstado(s.estado) },
            { etiqueta: 'Fecha de gestión', valor: fechaHora(s.fecha_gestion) },
            { etiqueta: 'Fecha programada', valor: fechaHora(s.fecha_programada) },
            ...(s.fecha_realizacion
                ? [{ etiqueta: 'Realizada', valor: fechaHora(s.fecha_realizacion) }]
                : [])
        ]
    },
    {
        titulo: 'Cliente y destinatario',
        campos: [
            { etiqueta: 'Cliente', valor: nombreCliente(s) },
            { etiqueta: 'Teléfono del cliente', valor: s.telefono_cliente || s.usuario?.telefono || '—' },
            { etiqueta: 'Destinatario', valor: s.nombre_destinatario || '—' },
            { etiqueta: 'CI', valor: s.ci_destinatario || '—' },
            { etiqueta: 'Teléfono', valor: s.telefono_destinatario || '—' },
            { etiqueta: 'Municipio', valor: s.municipio || '—' },
            { etiqueta: 'Dirección', valor: s.direccion_servicio || '—', ancho: true }
        ]
    }
];
