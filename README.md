# NgRx-Style Component Store

Local state for Angular components with RxJS. No NgRx dependency.

```bash
npm install ngrx-style-component-store
```

Requires Angular 22 and RxJS `^7.8.1`.

## Create a store

In `profile.store.ts`, pass the initial profile to `super()`. Use `select()` to watch the full name
and age. Use `updater()` to add a year.

```ts
import { Injectable } from '@angular/core';
import { ComponentStore } from 'ngrx-style-component-store';

interface Profile {
  name: string;
  sureName: string;
  age: number;
  isMarried: boolean;
}

@Injectable()
export class ProfileStore extends ComponentStore<Profile> {
  constructor() {
    super({ name: 'Alex', sureName: 'Smith', age: 30, isMarried: false });
  }

  readonly fullName$ = this.select(({ name, sureName }) => `${name} ${sureName}`);
  readonly age$ = this.select(state => state.age);

  readonly incrementAge = this.updater(state => ({ ...state, age: state.age + 1 }));
}
```

## Use it in a component

Add `ProfileStore` to `providers` so each `ProfileComponent` gets its own store.

```ts
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ProfileStore } from './profile.store';

@Component({
  selector: 'app-profile',
  imports: [AsyncPipe],
  providers: [ProfileStore],
  template: `
    <p>{{ store.fullName$ | async }}, {{ store.age$ | async }}</p>
    <button (click)="store.incrementAge()">Add a year</button>
  `,
})
export class ProfileComponent {
  readonly store = inject(ProfileStore);
}
```

Click **Add a year** and `Alex Smith, 30` becomes `Alex Smith, 31`.

## Read, edit and undo

Use `get()` to read the current profile. `patchState()` changes just the fields you pass in.
`setState()` replaces the whole profile.

```ts
// Inside a ProfileComponent method
const original = this.store.get();

this.store.patchState({ isMarried: true });
console.log(this.store.get().isMarried); // true

this.store.setState(original);
console.log(this.store.get().isMarried); // false
```

## Run an effect

Use `effect()` to wait until the user stops typing before updating the name. Import `debounceTime`
and `tap` from `rxjs` and add this field to `ProfileStore`.

```ts
readonly updateName = this.effect<string>(names$ =>
  names$.pipe(
    debounceTime(300),
    tap(name => this.patchState({ name })),
  ),
);
```

Add this input to the component's template.

```html
<label>First name <input #name (input)="store.updateName(name.value)" /></label>
```

Type `Sam` and pause for 300 ms. The full name changes to `Sam Smith`. Angular cleans up the effect
when the component is destroyed.

---

Run the tests with `npm test`.
