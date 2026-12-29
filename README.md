# ngrx-style-component-store

Manage local state in Angular with typed RxJS selectors, immutable updates and effects. Each
component can own its own store. The package uses Angular and RxJS as peer dependencies and runs
independently of NgRx.

## Install

Use Angular `^22.0.0` and RxJS `^7.8.1` in the consuming application.

```sh
npm install ngrx-style-component-store
```

## Give each component its own store

Provide the store on the component. Each counter starts at zero, and Angular tears down its
subscriptions when the component is destroyed.

```ts
import { AsyncPipe } from '@angular/common';
import { Component, inject, Injectable } from '@angular/core';
import { ComponentStore } from 'ngrx-style-component-store';

@Injectable()
export class CounterStore extends ComponentStore<{ count: number }> {
  constructor() {
    super({ count: 0 });
  }

  readonly count$ = this.select(state => state.count);
  readonly add = this.updater<number>((state, amount) => ({
    ...state,
    count: state.count + amount,
  }));
}

@Component({
  selector: 'app-counter',
  standalone: true,
  imports: [AsyncPipe],
  providers: [CounterStore],
  template: `
    <button (click)="store.add(-1)">−</button>
    <output>{{ store.count$ | async }}</output>
    <button (click)="store.add(1)">+</button>
  `,
})
export class CounterComponent {
  readonly store = inject(CounterStore);
}
```

You can also provide `ComponentStore` directly alongside
`{ provide: INITIAL_STATE_INJECTION_TOKEN, useValue: { count: 0 } }`. Import both symbols from
`ngrx-style-component-store` and use `inject(ComponentStore<{ count: number }>)` in the component.
The store uses Angular's injection context to manage its lifetime.

## Read and update state

Use a plain object for state. Treat snapshots and nested values as read-only.

| Method                                 | Behavior                                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `get()` or `get(state => state.count)` | Read the current state or a derived value synchronously.                                                                                        |
| `setState(next)`                       | Replace the entire state. Accepts an object or a function of the current state.                                                                 |
| `patchState(partial)`                  | Shallow-merge an object or the result of a function. Nested objects are replaced.                                                               |
| `updater(fn)`                          | Create a reusable function that applies `fn(state, payload)`. Return the next state from `fn`. The payload is optional if `fn` only uses state. |

Each store processes updates synchronously. If a subscriber writes back to the same store, the store
finishes notifying all subscribers before applying queued updates in order. A write to another idle
store takes effect immediately.

## Select values

`select` returns an observable. In a store subclass, use a projection, a view model or a combination
of observables.

```ts
readonly count$ = this.select(state => state.count);
readonly double$ = this.select(this.count$, count => count * 2);
readonly vm$ = this.select({ count: this.count$, double: this.double$ }, { debounce: true });
```

Combined selectors wait for each input to emit. All three forms accept a final `SelectConfig<T>`
argument, where `T` is the output type.

- `debounce: true` coalesces synchronous changes before projection. For a live store, this defers
  the initial value and emits the latest value in a microtask. The default is `false`.
- `equal(previous, current)` suppresses an emission when it returns `true`. The default is `===`.

With three or more inputs, TypeScript may need help inferring the comparator parameters. For
example, pass a config typed as `SelectConfig<number>` for a numeric projection.

## Run effects

Each `effect` creates one shared subscription. Its trigger accepts a value or an observable. For
example, add this field to `CounterStore` and import `switchMap`, `tap` and `timer` from `rxjs`.

```ts
readonly resetAfter = this.effect<number>(delays$ =>
  delays$.pipe(
    switchMap(ms => timer(ms)),
    tap(() => this.patchState({ count: 0 })),
  ),
);
```

Calling `store.resetAfter(1000)` twice restarts the timer. Unsubscribing from the returned
`Subscription` stops forwarding values from that call's input. The shared effect stays active.

When the shared effect completes (for example, through `take(1)`) or errors, it unsubscribes from
all active inputs. Later triggers return a closed `Subscription` without starting new inputs.

For HTTP requests, handle recoverable errors with `catchError` inside the request observable passed
to `switchMap` to keep the shared effect active.

## Develop the library

Use Node.js 24.15 or later in the 24.x line and npm to match CI. The Angular 22 build uses
TypeScript 6.0 and `ng-packagr` directly. Jasmine runs the tests in Node with a real Angular
injector.

```sh
npm ci
npm test
npm run build
npm run pack:lib
```

- `npm run prettier:check` checks formatting without changing files. Run `npm run prettier` to apply
  fixes.
- `npm test` type-checks the source and specs, then runs the full Jasmine suite.
- `npm run build` creates the partial Ivy package in `dist/`. Use `npm run watch` during
  development.
- `npm run pack:lib` builds and packs `dist/` into a local `.tgz` archive in the project root. To
  try it in an Angular app, run `npm install /path/to/ngrx-style-component-store-1.0.0.tgz` from
  that app.

Edit the exported API in `src/public-api.ts`. Only the compiled package in `dist/` is intended for
distribution. The source manifest blocks accidental publication from the project root. CI runs tests
and creates a local archive. It has no publish step.
