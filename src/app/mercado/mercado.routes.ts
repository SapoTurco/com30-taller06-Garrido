import { Routes } from '@angular/router';
import { MercadoListado } from './mercado-listado';

import { MercadoDetalle } from './mercado-detalle';
export const mercadoRoutes: Routes = [
  { path: '', component: MercadoListado, title: 'Mercado' },
  { path: ':id', component: MercadoDetalle, title: 'Detalle del producto' },
];
