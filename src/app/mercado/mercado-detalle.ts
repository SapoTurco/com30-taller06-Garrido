import { CurrencyPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { MercadoService } from './mercado.service';
import { Producto } from './producto';

type EstadoDetalle =
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'producto'; producto: Producto };

@Component({
  imports: [CurrencyPipe, RouterLink],
  template: `
    <main class="page-shell section-page mercado">
      <a routerLink="/mercado">Volver al mercado</a>
      <h1>Detalle del producto</h1>
      @let vista = estado();
      @switch (vista.tipo) {
        @case ('cargando') { <p role="status">Cargando…</p> }
        @case ('error') { <p role="alert">{{ vista.mensaje }}</p> }
        @case ('producto') {
          <h2>{{ vista.producto.title }}</h2>
          <dl>
            <dt>Precio</dt><dd>{{ vista.producto.price | currency:'USD' }}</dd>
            <dt>Stock</dt><dd>{{ vista.producto.stock }}</dd>
          </dl>
          @if (vista.producto.stock < 10) { <p><strong>Reponer</strong></p> }
        }
      }
    </main>
  `,
})
export class MercadoDetalle {
  readonly id = input.required<string>();
  private readonly mercado = inject(MercadoService);
  protected readonly estado = signal<EstadoDetalle>({ tipo: 'cargando' });

  constructor() {
    toObservable(this.id).pipe(
      switchMap(id => {
        const numero = Number(id);
        const local = this.mercado.productoLocal(numero);
        if (this.mercado.fueEliminado(numero)) {
          return of<EstadoDetalle>({ tipo: 'error', mensaje: 'Este producto se eliminó del listado.' });
        }
        if (local) return of<EstadoDetalle>({ tipo: 'producto', producto: local });
        return this.mercado.porId(numero).pipe(
          map((producto): EstadoDetalle => ({ tipo: 'producto', producto })),
          startWith<EstadoDetalle>({ tipo: 'cargando' }),
          catchError(error => of<EstadoDetalle>({ tipo: 'error', mensaje: this.mercado.mensaje(error) })),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe(estado => this.estado.set(estado));
  }
}
