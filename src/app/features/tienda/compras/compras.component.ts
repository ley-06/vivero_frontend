
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { IconoComponent } from '../../../shared/icono/icono.component';

type EstadoCompra = 'pendiente' | 'confirmada' | 'pagada' | 'cancelada';
type FiltroEstado = 'todos' | EstadoCompra;

interface DetalleCompraItem {
  id_detalle?: number;
  id_producto?: number;
  cantidad: number;
  precio_unitario?: number;
  subtotal?: number;
  producto?: {
    id_producto?: number;
    nombre?: string;
    tipo?: string;
  } | null;
}

interface SolicitudEntrega {
  id_solicitud?: number;
  id_compra?: number;
  fecha_programada?: string | Date | null;
  fecha_entrega?: string | Date | null;
  estado?: string;
  servicio?: {
    id_servicio?: number;
    nombre?: string;
    tipo?: string;
  } | null;
}

interface CompraItem {
  id_compra: number;
  id_usuario: number;
  id_trabajador?: number | null;
  fecha_gestion: string | Date;
  total: number;
  estado: EstadoCompra;
  fecha_pago?: string | Date | null;
  detalles?: DetalleCompraItem[];
  solicitudes?: SolicitudEntrega[];
}

interface ComprasResponse {
  status?: string;
  total?: number;
  compras?: CompraItem[];
  data?: CompraItem[];
}

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconoComponent],
  templateUrl: './compras.component.html',
  styleUrls: ['./compras.component.css']
})
export class ComprasComponent implements OnInit {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;
  private readonly comprasUrl = `${this.apiUrl}/compras`;

  compras: CompraItem[] = [];
  comprasFiltradas: CompraItem[] = [];
  comprasPagina: CompraItem[] = [];

  filtroEstado: FiltroEstado = 'todos';
  textoBusqueda = '';

  cargando = false;
  error = '';

  // =====================================================
  // RESUMEN DE COMPRAS
  // =====================================================

  totalCompras = 0;
  totalConfirmadas = 0;
  totalPendientes = 0;
  totalPagadas = 0;

  // =====================================================
  // PAGINACIÓN
  // =====================================================

  paginaActual = 1;
  porPagina = 7;
  totalPaginas = 1;

  ngOnInit(): void {
    this.cargarCompras();
  }

  // =====================================================
  // CARGA DE COMPRAS
  // =====================================================

  cargarCompras(): void {
    this.cargando = true;
    this.error = '';

    this.http.get<ComprasResponse | CompraItem[]>(this.comprasUrl)
      .subscribe({
        next: (respuesta) => {

          let lista: CompraItem[] = [];

          console.log('COMPRAS RECIBIDAS:', lista);
console.log('PRIMERA COMPRA:', lista[0]);
console.log('DETALLES DE LA PRIMERA COMPRA:', lista[0]?.detalles);
console.log(
  'NOMBRES DE PRODUCTOS:',
  lista[0]?.detalles?.map(d => d.producto?.nombre)
);

          if (Array.isArray(respuesta)) {
            lista = respuesta;
          } else if (respuesta && Array.isArray(respuesta.compras)) {
            lista = respuesta.compras;
          } else if (respuesta && Array.isArray(respuesta.data)) {
            lista = respuesta.data;
          }

          // Ordenar las compras por fecha, de la más reciente
          // a la más antigua.
          this.compras = [...lista].sort((a, b) => {
            const fechaA = new Date(a.fecha_gestion).getTime();
            const fechaB = new Date(b.fecha_gestion).getTime();

            return (
              (Number.isNaN(fechaB) ? 0 : fechaB) -
              (Number.isNaN(fechaA) ? 0 : fechaA)
            );
          });

          this.calcularResumen();

          this.paginaActual = 1;
          this.aplicarFiltros();

          this.cargando = false;
        },

        error: (err: HttpErrorResponse) => {
          console.error('Error al cargar compras:', err);

          this.error =
            err.error?.message ??
            'No fue posible cargar tus compras. Comprueba la conexión con el servidor.';

          this.compras = [];
          this.calcularResumen();

          this.paginaActual = 1;
          this.aplicarFiltros();

          this.cargando = false;
        }
      });
  }

  reintentar(): void {
    this.cargarCompras();
  }

  // =====================================================
  // RESUMEN
  // =====================================================

  calcularResumen(): void {
    this.totalCompras = this.compras.length;

    this.totalConfirmadas = this.compras.filter(
      compra => compra.estado === 'confirmada'
    ).length;

    this.totalPendientes = this.compras.filter(
      compra => compra.estado === 'pendiente'
    ).length;

    this.totalPagadas = this.compras.filter(
      compra => compra.estado === 'pagada'
    ).length;
  }

  // =====================================================
  // NORMALIZACIÓN DE TEXTO
  // =====================================================

  private normalizarTexto(valor: unknown): string {
    return String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  // =====================================================
  // OBTENER NOMBRES DE LOS PRODUCTOS DE UNA COMPRA
  // =====================================================

  private obtenerNombresProductos(compra: CompraItem): string[] {
    if (!Array.isArray(compra.detalles)) {
      return [];
    }

    return compra.detalles
      .map(detalle => detalle.producto?.nombre)
      .filter((nombre): nombre is string =>
        typeof nombre === 'string' && nombre.trim().length > 0
      )
      .map(nombre => this.normalizarTexto(nombre));
  }

  // =====================================================
  // FILTROS Y BÚSQUEDA
  // =====================================================

  seleccionarFiltro(filtro: FiltroEstado): void {
    this.filtroEstado = filtro;
    this.paginaActual = 1;

    this.aplicarFiltros();
  }

  buscar(): void {
    this.paginaActual = 1;

    this.aplicarFiltros();
  }

  aplicarFiltros(): void {

    const busqueda = this.normalizarTexto(this.textoBusqueda);

    this.comprasFiltradas = this.compras.filter(compra => {

      // 1. Comprobar el estado seleccionado.
      const coincideEstado =
        this.filtroEstado === 'todos' ||
        compra.estado === this.filtroEstado;

      if (!coincideEstado) {
        return false;
      }

      // 2. Si el buscador está vacío, mostrar las compras
      // que coincidan con el filtro de estado.
      if (!busqueda) {
        return true;
      }

      // 3. Buscar por número de compra.
      const idCompra = this.normalizarTexto(compra.id_compra);

      // 4. Buscar por estado.
      const estado = this.normalizarTexto(compra.estado);

      // 5. Buscar por los nombres de los productos.
      // Se consultan los detalles recibidos desde el servidor,
      // aunque los nombres no estén visibles en la tabla.
      const nombresProductos = this.obtenerNombresProductos(compra);

      const coincideProducto = nombresProductos.some(nombre =>
        nombre.includes(busqueda)
      );

      // 6. Devolver la compra si coincide con alguno
      // de los criterios de búsqueda.
      return (
        idCompra.includes(busqueda) ||
        estado.includes(busqueda) ||
        coincideProducto
      );
    });

    // Actualizar la cantidad de páginas.
    this.totalPaginas = Math.max(
      1,
      Math.ceil(this.comprasFiltradas.length / this.porPagina)
    );

    // Evitar permanecer en una página inexistente.
    if (this.paginaActual > this.totalPaginas) {
      this.paginaActual = this.totalPaginas;
    }

    this.actualizarPagina();
  }

  // =====================================================
  // PAGINACIÓN
  // =====================================================

  actualizarPagina(): void {
    const inicio = (this.paginaActual - 1) * this.porPagina;
    const fin = inicio + this.porPagina;

    this.comprasPagina = this.comprasFiltradas.slice(inicio, fin);
  }

  paginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
      this.actualizarPagina();
    }
  }

  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.actualizarPagina();
    }
  }

  // =====================================================
  // HELPERS DE LA TABLA
  // =====================================================

  cantidadProductos(compra: CompraItem): number {
    if (!Array.isArray(compra.detalles) || compra.detalles.length === 0) {
      return 0;
    }

    return compra.detalles.reduce(
      (suma, detalle) => suma + (Number(detalle.cantidad) || 0),
      0
    );
  }

  // =====================================================
  // ENTREGAS
  // =====================================================

  tieneEntrega(compra: CompraItem): boolean {
    const solicitudes = compra.solicitudes ?? [];

    return solicitudes.some(solicitud => {
      const tipo = this.normalizarTexto(solicitud.servicio?.tipo);
      const nombre = this.normalizarTexto(solicitud.servicio?.nombre);

      return tipo.includes('entrega') || nombre.includes('entrega');
    }) || (
      solicitudes.length > 0 &&
      !!this.fechaEntrega(compra)
    );
  }

  textoEntrega(compra: CompraItem): string {
    return this.tieneEntrega(compra) ? 'Sí' : 'No';
  }

  fechaEntrega(compra: CompraItem): string | null {
    const solicitudes = compra.solicitudes ?? [];

    for (const solicitud of solicitudes) {
      const fecha =
        solicitud.fecha_programada ||
        solicitud.fecha_entrega;

      if (fecha) {
        return this.formatearFechaCorta(fecha);
      }
    }

    return null;
  }

  // =====================================================
  // FORMATO DE FECHAS
  // =====================================================

  formatearFechaCorta(
    valor: string | Date | null | undefined
  ): string {

    if (!valor) {
      return '—';
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return '—';
    }

    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();

    return `${dia}/${mes}/${anio}`;
  }

  formatearFechaHora(
    valor: string | Date | null | undefined
  ): { fecha: string; hora: string } {

    if (!valor) {
      return { fecha: '—', hora: '' };
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return { fecha: '—', hora: '' };
    }

    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();

    let horas = fecha.getHours();

    const minutos = String(fecha.getMinutes()).padStart(2, '0');
    const ampm = horas >= 12 ? 'pm' : 'am';

    horas = horas % 12;
    horas = horas ? horas : 12;

    const horaStr = `${horas}:${minutos} ${ampm}`;

    return {
      fecha: `${dia}/${mes}/${anio}`,
      hora: horaStr
    };
  }

  // =====================================================
  // ESTADOS
  // =====================================================

  etiquetaEstado(estado: string): string {
    const mapa: Record<string, string> = {
      pendiente: 'Pendiente',
      confirmada: 'Confirmada',
      pagada: 'Pagada',
      cancelada: 'Cancelada'
    };

    return mapa[estado] ?? estado;
  }

  claseEstado(estado: string): string {
    return `estado-badge estado-${estado}`;
  }

  // =====================================================
  // TEXTO DE PAGINACIÓN
  // =====================================================

  get textoRango(): string {

    if (this.comprasFiltradas.length === 0) {
      return 'Mostrando 0 compras';
    }

    const inicio =
      (this.paginaActual - 1) * this.porPagina + 1;

    const fin = Math.min(
      this.paginaActual * this.porPagina,
      this.comprasFiltradas.length
    );

    return `Mostrando ${inicio}–${fin} de ${this.comprasFiltradas.length} compras`;
  }
}
