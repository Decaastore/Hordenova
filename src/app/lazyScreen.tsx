import { lazy, type ComponentType } from "react";
import { markUpdateAvailable } from "./updateWatch";

function Placeholder() {
  return <div className="screen-loading" aria-busy="true" />;
}

/**
 * React.lazy for a screen, except that a file that can't be loaded (it
 * belonged to an older version, since replaced) shows the "game updated"
 * notice and an empty screen instead of crashing the whole game.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyScreen<C extends ComponentType<any>>(load: () => Promise<{ default: C }>) {
  return lazy(() =>
    load().catch(() => {
      markUpdateAvailable();
      return { default: Placeholder as unknown as C };
    }),
  );
}
