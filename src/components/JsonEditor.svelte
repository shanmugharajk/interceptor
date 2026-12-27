<script lang="ts">
  import { json } from '@codemirror/lang-json'
  import { basicSetup, EditorView } from 'codemirror'
  import { onMount } from 'svelte'

  import { editorTheme } from './editorTheme.ts'

  let { value = $bindable() }: { value: string } = $props()
  let element: HTMLElement
  let editor: EditorView

  // Replaces the text inside the editor, so undo still works.
  export function setText(text: string) {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } })
    editor.focus()
  }

  onMount(() => {
    editor = new EditorView({
      parent: element,
      doc: value,
      extensions: [
        basicSetup,
        json(),
        editorTheme,
        EditorView.updateListener.of(update => {
          value = update.state.doc.toString()
        }),
      ],
    })
    editor.focus()

    return () => editor.destroy()
  })
</script>

<div class="min-h-0 grow" bind:this={element}></div>
