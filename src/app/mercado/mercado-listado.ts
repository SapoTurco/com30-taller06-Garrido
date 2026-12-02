import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MercadoService } from './mercado.service';

@Component({
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './mercado-listado.html',
})
export class MercadoListado {
  protected readonly mercado = inject(MercadoService);
  protected readonly listado = this.mercado.listado();
  protected readonly productos = computed(() =>
    this.listado.hasValue() ? this.listado.value().products : [],
  );
  protected readonly reponer = computed(() => this.productos().filter(p => p.stock < 10).length);
}
