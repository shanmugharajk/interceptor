<script lang="ts">
  import { slide } from 'svelte/transition'

  import { shortUrl } from '@/api.ts'
  import { formatJson } from '@/json.ts'
  import type { MyResponse } from '@/rules.ts'

  import JsonEditor from './JsonEditor.svelte'

  type Props = {
    response: MyResponse
    onsave: (response: MyResponse) => void
    onclose: () => void
  }

  const { response, onsave, onclose }: Props = $props()

  let draft = $derived(response.body)
  let editor = $state<JsonEditor>()

  // Empty while the JSON isn't valid.
  const formatted = $derived(formatJson(draft))

  // The editor uses Escape too, for example to close its search box. Then the drawer stays open.
  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && !event.defaultPrevented) onclose()
  }
</script>

<svelte:window onkeydown={closeOnEscape} />

<aside class="shrink-0 border-l border-line bg-card" transition:slide={{ axis: 'x', duration: 200 }}>
  <div class="flex h-full w-md flex-col">
    <header class="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
      <h2 class="shrink-0 font-medium">My response</h2>
      <span class="truncate font-mono text-xs text-muted" title={response.url}>
        {response.method}
        {shortUrl(response)}
      </span>
      <button
        class="ml-auto shrink-0 cursor-pointer rounded-sm p-1.5 text-muted outline-accent hover:bg-line/50 hover:text-text focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
        title="Format JSON"
        aria-label="Format JSON"
        disabled={!formatted}
        onclick={() => formatted && editor?.setText(formatted)}
      >
        <svg class="size-4 stroke-current stroke-[1.5]" viewBox="0 0 16 16" stroke-linecap="round" aria-hidden="true">
          <path d="M2 3.5h12M5 6.5h9M5 9.5h9M2 12.5h12" />
        </svg>
      </button>
    </header>

    {#key response}
      <JsonEditor bind:this={editor} bind:value={draft} />
    {/key}

    <footer class="flex shrink-0 items-center justify-end gap-2 border-t border-line p-3">
      {#if !formatted}
        <span class="mr-auto text-xs text-error">This is not valid JSON yet</span>
      {/if}
      <button
        class="cursor-pointer rounded-sm border border-line px-3 py-1.5 outline-accent hover:bg-line/50 focus-visible:outline-2"
        onclick={onclose}
      >
        Cancel
      </button>
      <button
        class="cursor-pointer rounded-sm bg-accent px-3 py-1.5 text-white outline-offset-2 outline-accent focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
        disabled={!formatted}
        onclick={() => onsave({ ...response, body: draft })}
      >
        Save
      </button>
    </footer>
  </div>
</aside>
