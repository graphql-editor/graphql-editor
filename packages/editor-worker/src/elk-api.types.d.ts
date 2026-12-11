/**
 * Minimal typings for the ELK worker shipped by `@qix/elkjs-patched`.
 *
 * The upstream fork ships no declaration files (`files: ["lib/elk-worker.js"]`),
 * so this ambient module declares just the surface `elk-api.ts` uses.
 *
 * Note: the exported `Worker` is NOT a web worker. It is the GWT-compiled ELK
 * code loaded in-process; requests go through `dispatcher.dispatch(...)` and
 * answers arrive on the `onmessage` callback.
 */
declare module "@qix/elkjs-patched/lib/elk-worker" {
  export interface ElkDispatchMessage {
    data: Record<string, unknown>;
  }

  export class Worker {
    dispatcher: {
      dispatch(message: ElkDispatchMessage): void;
    };
    onmessage: ((event: { data: unknown }) => void) | null;
  }
}
