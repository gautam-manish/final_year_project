// The one place where "something changed in the garage" is announced: a job became
// ready, was finished or cancelled, stock arrived, a mechanic's duty changed.
// The scheduler subscribes here, so the other services do not need to know it.
const listeners = [];

export function onGarageChange(listener) {
  listeners.push(listener);
}

// Call this after the change is saved. A failing listener must not undo the request.
export async function announceChange(reason) {
  for (const listener of listeners) {
    try {
      await listener(reason);
    } catch (error) {
      console.error(`After "${reason}":`, error);
    }
  }
}
