import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { User } from '@configurator/shared';

/**
 * Zustand basics
 * --------------
 * A Zustand store is a single object holding both state (token, user) and the
 * functions that change it (setSession, clear). `create()` returns a React hook (`useSession`)
 * that also carries a few non-hook methods:
 *
 *   useSession((s) => s.token)   // in a component: subscribe to ONE value. The component
 *                                // re-renders only when that value changes.
 *   useSession.getState()        // anywhere (even outside React): read the current state once,
 *                                // without subscribing. Used by api-client.ts.
 *   useSession.setState({...})   // anywhere: update state directly (we use actions instead).
 *
 * Inside the store, `set(partial)` shallow-merges `partial` into the state and notifies subscribers.
 *
 * TypeScript note: `create<SessionState>()(...)` has an extra `()`. Zustand needs this
 * "curried" form so the type works with middleware like `persist`.
 */

interface SessionState {
  token: string | null;
  user: User | null;
  setSession: (token: string, user: User) => void;
  clear: () => void;
}

/**
 * The signed-in user's session.
 *
 * `persist` middleware: saves the store to storage after every change and restores it on page load.
 *  - name: the storage key ('gpc-session').
 *  - storage: sessionStorage, so the session survives a reload but ends when the tab closes.
 *  - partialize: which fields to save. Functions can't be serialised, so only data is saved.
 */
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      // Actions are plain functions that call set(). Components call them like normal functions.
      setSession: (token, user) => set({ token, user }),
      clear: () => set({ token: null, user: null }),
    }),
    {
      name: 'gpc-session',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, user }) => ({ token, user }),
    },
  ),
);
