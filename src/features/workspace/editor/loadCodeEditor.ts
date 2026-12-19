import type * as CodeEditorModule from './CodeEditor';

let editorModule: Promise<typeof CodeEditorModule> | undefined;

/**
 * Loads the CodeMirror editor once. Routes call this early so the largest
 * chunk downloads while the rest of the page is still on its way.
 */
export function loadCodeEditor() {
  editorModule ??= import('./CodeEditor');
  return editorModule;
}
