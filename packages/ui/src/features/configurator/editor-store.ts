import { create } from 'zustand';
import {
  emptyDocument,
  findDoor,
  findPartition,
  type DesignDocument,
  type Result,
} from '@configurator/shared';

/**
 * Configurator editor store (Zustand)
 * -----------------------------------
 * Holds the design being edited plus editor UI state (active tool, selection, undo history).
 *
 * Why Zustand here and not TanStack Query? TanStack Query caches SERVER data. This is
 * the user's local working copy, which changes many times a second and is only sent to the
 * server on Save. That is client state, which is what Zustand is for.
 *
 * How components use it (see session-store.ts for the basics):
 *   const doc = useEditor((s) => s.doc);  // subscribe; re-renders only when `doc` changes
 *   useEditor.getState().undo();          // read/call without subscribing (event handlers)
 *
 * Selector rule (Zustand v5): a selector must return an existing value from the store
 * (e.g. s.doc) or a primitive (e.g. s.past.length > 0). Returning a NEW object or array each
 * time, like `(s) => ({ a: s.a, b: s.b })`, makes the component re-render forever.
 * Use one useEditor call per value, or the `useShallow` helper from 'zustand/react/shallow'.
 */

export type Tool = 'select' | 'partition' | 'door';
export type Selection = { kind: 'partition' | 'door'; id: string } | null;

const HISTORY_LIMIT = 100;

interface EditorState {
  designId: string | null;
  /** Working copy. Replaced (never mutated) on every edit, so reference equality = "unchanged". */
  doc: DesignDocument;
  /** Last document persisted to the server; `doc !== savedDoc` means unsaved changes. */
  savedDoc: DesignDocument;
  /** Undo stack: previous documents, oldest first. */
  past: DesignDocument[];
  /** Redo stack: documents that were undone, next first. */
  future: DesignDocument[];
  tool: Tool;
  selection: Selection;
  /** One-off message for the snackbar (e.g. "door doesn't fit"). */
  notice: string | null;

  load: (designId: string, doc: DesignDocument) => void;
  reset: () => void;
  setTool: (tool: Tool) => void;
  select: (selection: Selection) => void;
  commit: (next: DesignDocument) => void;
  undo: () => void;
  redo: () => void;
  markSaved: (doc: DesignDocument) => void;
  notify: (message: string) => void;
  clearNotice: () => void;
}

const EMPTY = emptyDocument();

/** State before any design is loaded. `reset()` returns the store to this. */
const initialState = {
  designId: null,
  doc: EMPTY,
  savedDoc: EMPTY, // same reference as doc, so a fresh editor is "not dirty"
  past: [],
  future: [],
  tool: 'select' as Tool,
  selection: null,
  notice: null,
} satisfies Partial<EditorState>;

/** Clears the selection if the selected item no longer exists (e.g. after undo or delete). */
function keepSelection(doc: DesignDocument, selection: Selection): Selection {
  if (!selection) return null;
  const exists = selection.kind === 'partition' ? findPartition(doc, selection.id) : findDoor(doc, selection.id);
  return exists ? selection : null;
}

/**
 * `create<EditorState>()((set, get) => ({ ... }))`
 *  - set(partial): merge `partial` into state and notify subscribers.
 *  - get(): read the current state inside an action, e.g. the current doc before committing.
 */
export const useEditor = create<EditorState>()((set, get) => ({
  ...initialState,

  /** Start editing a design fetched from the server. Clears history and selection. */
  load: (designId, doc) => set({ ...initialState, designId, doc, savedDoc: doc }),

  /** Clear everything, e.g. when leaving the configurator page. */
  reset: () => set(initialState),

  setTool: (tool) => set({ tool }),
  select: (selection) => set({ selection }),

  /**
   * Apply an edit: the new doc becomes current, the old one goes onto the undo stack,
   * and the redo stack is cleared (a new edit forks history). Call once per user gesture.
   */
  commit: (next) => {
    const { doc, past, selection } = get();
    if (next === doc) return; // nothing changed
    set({
      doc: next,
      past: [...past, doc].slice(-HISTORY_LIMIT),
      future: [],
      selection: keepSelection(next, selection),
    });
  },

  /** Step back: move the current doc to the redo stack and restore the last undo entry. */
  undo: () => {
    const { doc, past, future, selection } = get();
    const previous = past.at(-1);
    if (!previous) return;
    set({
      doc: previous,
      past: past.slice(0, -1),
      future: [doc, ...future],
      selection: keepSelection(previous, selection),
    });
  },

  /** Step forward: the reverse of undo. */
  redo: () => {
    const { doc, past, future, selection } = get();
    const [next, ...rest] = future;
    if (!next) return;
    set({ doc: next, past: [...past, doc], future: rest, selection: keepSelection(next, selection) });
  },

  /** Record `doc` as what the server now has. The editor counts as clean while doc === savedDoc. */
  markSaved: (doc) => set({ savedDoc: doc }),
  notify: (message) => set({ notice: message }),
  clearNotice: () => set({ notice: null }),
}));

/**
 * A reusable selector. Use as `useEditor(selectIsDirty)` in components (returns a boolean,
 * so it's safe), or `selectIsDirty(useEditor.getState())` in event handlers.
 */
export const selectIsDirty = (s: EditorState): boolean => s.doc !== s.savedDoc;

/**
 * Commit a successful domain operation, or show its error to the user.
 * Uses getState() because it's called from event handlers, not during render.
 * Returns true if the edit was applied.
 */
export function commitResult(result: Result<DesignDocument>): boolean {
  const editor = useEditor.getState();
  if (result.ok) {
    editor.commit(result.value);
    return true;
  }
  editor.notify(result.error);
  return false;
}
