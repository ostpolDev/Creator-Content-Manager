import type { Emitter, EventType } from 'mitt';

declare global {
  interface Window {
    $emitter: Emitter<Record<EventType, unknown>>;
  }
}

export {};