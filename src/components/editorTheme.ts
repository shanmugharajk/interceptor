import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { EditorView } from 'codemirror'

const jsonColors = HighlightStyle.define([
  { tag: tags.propertyName, color: 'var(--color-info)' },
  { tag: tags.string, color: 'var(--color-success)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--color-warning)' },
])

const highlight = { background: 'color-mix(in srgb, var(--color-accent) 30%, transparent)' }

const look = EditorView.theme({
  '&': { height: '100%', fontSize: '12px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)' },
  '.cm-content': { caretColor: 'var(--color-text)' },
  '.cm-cursor': { borderColor: 'var(--color-text)' },
  '.cm-gutters': { background: 'none', border: 'none', color: 'var(--color-muted)' },
  '.cm-activeLine, .cm-activeLineGutter': { background: 'none' },

  '.cm-selectionBackground': highlight,
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': highlight,
  '.cm-selectionMatch, .cm-searchMatch, .cm-searchMatch-selected': highlight,

  // The search box, opened with Cmd+F.
  '.cm-panels': { background: 'var(--color-card)', color: 'var(--color-text)' },
  '.cm-panels-bottom': { borderTop: '1px solid var(--color-line)' },
  '.cm-textfield': { background: 'var(--color-page)', border: '1px solid var(--color-line)' },
  '.cm-button': { background: 'var(--color-line)', border: 'none', borderRadius: '4px' },
  '.cm-panel.cm-search [name=close]': { color: 'var(--color-muted)' },
})

// Makes the editor use the same colours as the rest of the app, in light and dark.
export const editorTheme = [look, syntaxHighlighting(jsonColors)]
