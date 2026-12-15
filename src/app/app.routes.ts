
import { Routes } from '@angular/router';

import { InicioComponent } from './features/inicio/inicio.component';
import { LoginComponent } from './features/auth/login/login.component';
import { RegistroComponent } from './features/auth/registro/registro.component';
import { PerfilComponent } from './features/perfil/perfil.component';

import {
    adminGuard,
    clienteGuard,
    dependienteGuard,
    especialistaGuard
} from './core/auth/auth.service';

export const routes: Routes = [

    // ==========================================
    // PÁGINA PRINCIPAL
    // ==========================================
    {
        path: '',
        component: InicioComponent,
        pathMatch: 'full'
    },

    // ==========================================
    // AUTENTICACIÓN
    // ==========================================
    {
        path: 'login',
        component: LoginComponent
    },
    {
        path: 'registro',
        component: RegistroComponent
    },

    // ==========================================
    // PERFIL
    // ==========================================
    {
        path: 'perfil',
        component: PerfilComponent
    },

    // ==========================================
    // TIENDA - CLIENTE
    // ==========================================

    // Catálogo de productos
    {
        path: 'tienda',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/productos/productos.component')
                .then(m => m.ProductosComponent)
    },

    // Detalle del producto
    {
        path: 'tienda/producto/:id',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/producto-detalle/producto-detalle.component')
                .then(m => m.ProductoDetalleComponent)
    },

    // Carrito
    {
        path: 'tienda/carrito',
        redirectTo: 'tienda'
    },

    // Checkout
    {
        path: 'tienda/checkout',
        redirectTo: 'tienda'
    },

    // Catálogo de servicios para clientes
    {
        path: 'tienda/servicios',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/servicios/servicios.component')
                .then(m => m.ServiciosComponent)
    },

    // ==========================================
    // COMPRAS - CLIENTE
    // ==========================================

    // Detalle de compra
    {
        path: 'cliente/compras/:id',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/compra-detalle/compra-detalle.component')
                .then(m => m.CompraDetalleComponent)
    },

    // Listado de compras
    {
        path: 'cliente/compras',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/compras/compras.component')
                .then(m => m.ComprasComponent)
    },

    // ==========================================
    // SOLICITUDES - CLIENTE
    // ==========================================
    {
        path: 'cliente/solicitudes',
        canActivate: [clienteGuard],
        loadComponent: () =>
            import('./features/tienda/solicitudes/solicitudes.component')
                .then(m => m.SolicitudesComponent)
    },

    // ==========================================
    // ADMINISTRADOR - PRODUCTOS
    // ==========================================

    // Gestión de productos
    {
        path: 'admin/productos',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/productos/productos-admin/productos-admin.component')
                .then(m => m.ProductosAdminComponent)
    },

    // Registrar producto
    {
        path: 'admin/productos/nuevo',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/productos/formulario-producto/formulario-producto.component')
                .then(m => m.FormularioProductoComponent)
    },

    // Editar producto
    {
        path: 'admin/productos/editar/:id',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/productos/formulario-producto/formulario-producto.component')
                .then(m => m.FormularioProductoComponent)
    },

    // ==========================================
    // ADMINISTRADOR - SERVICIOS
    // ==========================================

    // Gestión de servicios
    {
        path: 'admin/servicios',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/servicios/servicios-admin/servicios-admin.component')
                .then(m => m.ServiciosAdminComponent)
    },

    // Registrar servicio
    {
        path: 'admin/servicios/nuevo',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/servicios/formulario-servicio/formulario-servicio.component')
                .then(m => m.FormularioServicioComponent)
    },

    // Editar servicio
    {
        path: 'admin/servicios/editar/:id',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/servicios/formulario-servicio/formulario-servicio.component')
                .then(m => m.FormularioServicioComponent)
    },

    // ==========================================
    // ADMINISTRADOR - USUARIOS
    // ==========================================

    // Gestión de usuarios
    {
        path: 'admin/usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/usuarios/usuarios-admin/usuarios-admin.component')
                .then(m => m.UsuariosAdminComponent)
    },

    // Registrar usuario
    {
        path: 'admin/usuarios/nuevo',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/usuarios/formulario-usuario/formulario-usuario.component')
                .then(m => m.FormularioUsuarioComponent)
    },

    // Editar usuario
    {
        path: 'admin/usuarios/editar/:id',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/usuarios/formulario-usuario/formulario-usuario.component')
                .then(m => m.FormularioUsuarioComponent)
    },

    {
        path: 'dependiente/compras/nueva',
        canActivate: [dependienteGuard],
        loadComponent: () =>
            import('./features/dependiente/venta/venta.component')
                .then(m => m.VentaMostradorComponent)
    },

    // ==========================================
    // COMPRAS, SOLICITUDES E INFORMES
    // ==========================================
    {
        path: 'admin/compras',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/compras/gestion-compras.component')
                .then(m => m.GestionComprasComponent)
    },
    {
        path: 'admin/solicitudes',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/solicitudes/solicitudes-admin.component')
                .then(m => m.SolicitudesAdminComponent)
    },
    {
        path: 'admin/estadisticas',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/estadisticas/estadisticas.component')
                .then(m => m.EstadisticasComponent)
    },
    {
        path: 'admin/nomina',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./features/admin/nomina/nomina.component')
                .then(m => m.NominaComponent)
    },
    {
        path: 'trabajador/solicitudes',
        canActivate: [especialistaGuard],
        loadComponent: () =>
            import('./features/trabajador/solicitudes/solicitudes-trabajador.component')
                .then(m => m.SolicitudesTrabajadorComponent)
    },
    {
        path: 'trabajador/ingresos',
        canActivate: [especialistaGuard],
        loadComponent: () =>
            import('./features/trabajador/ingresos/ingresos.component')
                .then(m => m.MisIngresosComponent)
    },
    {
        path: 'dependiente/compras',
        canActivate: [dependienteGuard],
        data: { dependiente: true },
        loadComponent: () =>
            import('./features/compras/gestion-compras.component')
                .then(m => m.GestionComprasComponent)
    },
    {
        path: 'dependiente/servicios',
        canActivate: [dependienteGuard],
        loadComponent: () =>
            import('./features/tienda/servicios/servicios.component')
                .then(m => m.ServiciosComponent)
    },

    // ==========================================
    // RUTA NO ENCONTRADA
    // ==========================================
    {
        path: '**',
        redirectTo: ''
    }

];
