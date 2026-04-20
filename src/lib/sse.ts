import { EventEmitter } from "events";

declare global {
  // eslint-disable-next-line no-var
  var _sseEmitter: EventEmitter | undefined;
}

// Singleton across hot-reloads in Next.js dev
export const sseEmitter: EventEmitter =
  globalThis._sseEmitter ?? (globalThis._sseEmitter = new EventEmitter());

sseEmitter.setMaxListeners(200);
