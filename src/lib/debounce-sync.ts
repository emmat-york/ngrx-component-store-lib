import { asapScheduler, debounceTime, MonoTypeOperatorFunction } from 'rxjs';

export function debounceSync<T>(): MonoTypeOperatorFunction<T> {
  return debounceTime(0, asapScheduler);
}
