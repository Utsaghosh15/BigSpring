export type EventName =
  | 'tenant:selected'
  | 'play:selected'
  | 'query:submitted'
  | 'result:ready'

type Listener = (data?: unknown) => void

type Bus = {
  emit: (event: EventName, data?: unknown) => void
  on: (event: EventName, cb: Listener) => () => void
  off: (event: EventName, cb: Listener) => void
}

function createBus(): Bus {
  const listeners = new Map<EventName, Set<Listener>>()

  const bus: Bus = {
    emit(event: EventName, data?: unknown) {
      listeners.get(event)?.forEach((cb) => {
        try {
          cb(data)
        } catch {
          /* ignore */
        }
      })
    },
    on(event: EventName, cb: Listener) {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event)!.add(cb)
      return () => bus.off(event, cb)
    },
    off(event: EventName, cb: Listener) {
      listeners.get(event)?.delete(cb)
    }
  }

  return bus
}

declare global {
  interface Window {
    __bigspringEventBus?: Bus
  }
}

export const eventBus: Bus =
  typeof window !== 'undefined'
    ? (window.__bigspringEventBus ??= createBus())
    : createBus()
