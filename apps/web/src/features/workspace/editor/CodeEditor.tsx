import { indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { editorTheme } from './editorTheme';

export interface CodeEditorHandle {
  /** Replaces the whole document as one edit, so Ctrl+Z brings the old code back. */
  replaceCode: (code: string) => void;
  focus: () => void;
}

interface CodeEditorProps {
  /** Read once, when the editor is created. */
  initialCode: string;
  onChange: (code: string) => void;
  label: string;
  /** Id of an element that explains how to use the editor. */
  describedBy?: string;
  ref?: Ref<CodeEditorHandle>;
}

export function CodeEditor({
  initialCode,
  onChange,
  label,
  describedBy,
  ref,
}: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [doc] = useState(initialCode);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          javascript({ jsx: true, typescript: true }),
          editorTheme,
          EditorState.tabSize.of(2),
          // An explicit tabindex lets audits see that the scrolling area is reachable.
          EditorView.contentAttributes.of({
            'aria-label': label,
            tabindex: '0',
            ...(describedBy ? { 'aria-describedby': describedBy } : {}),
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [doc, label, describedBy]);

  useImperativeHandle(ref, () => ({
    replaceCode: (code) => {
      const editor = view.current;
      if (!editor) return;
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: code },
        selection: { anchor: 0 },
        scrollIntoView: true,
      });
    },
    focus: () => view.current?.focus(),
  }));

  return <div ref={host} className="h-full min-h-0 overflow-hidden" />;
}
