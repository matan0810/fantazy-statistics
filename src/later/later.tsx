import { lazy, Suspense, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { isObject } from '../../shared/parse';
import { freshAddress } from './freshAddress';

interface Module<P> {
  default: ComponentType<P>;
}
// The file asked for again is the one `load` names, so what it exports is the same.
const isModule = <P,>(value: unknown): value is Module<P> =>
  isObject(value) && typeof value.default === 'function';

/**
 * A part of the site downloaded when it is opened. When the network drops on the way, its file is
 * asked for once more at a fresh address. If that fails too, or the file is gone because the page
 * was left open over a release, `Instead` says so, and opening the part again starts over, where
 * `lazy` alone would fail until the page is refreshed.
 */
export function later<P extends object>(
  load: () => Promise<Module<P>>,
  Instead: ComponentType,
): ComponentType<P> {
  let failures = 0;
  let failure: unknown;
  const ask = async (): Promise<Module<P>> => {
    const address = freshAddress(failure, window.location.origin, failures);
    try {
      if (!address) return await load();
      const module: unknown = await import(/* @vite-ignore */ address);
      if (!isModule<P>(module)) throw new Error('Not a part of the site');
      return module;
    } catch (error) {
      failures += 1;
      // A failure that names no file is no news of where to ask.
      if (freshAddress(error, window.location.origin, failures)) failure = error;
      throw error;
    }
  };
  const start = (): LazyExoticComponent<ComponentType<P>> =>
    lazy(() =>
      ask()
        .catch(ask)
        .catch(() => {
          Part = start();
          return { default: () => <Instead /> };
        }),
    );
  let Part = start();

  return function Later(props: P) {
    // The one this visit began with, however the next one will be asked for.
    const [Shown] = useState(() => Part);
    return (
      <Suspense>
        <Shown {...props} />
      </Suspense>
    );
  };
}
