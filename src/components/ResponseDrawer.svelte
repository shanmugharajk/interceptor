<script lang="ts">
  import { slide } from 'svelte/transition'

  import { canHaveBody, shortUrl } from '@/api.ts'
  import { formatJson } from '@/json.ts'
  import type { AppRequest, MyResponse } from '@/store.ts'

  import JsonEditor from './JsonEditor.svelte'
  import Select from './Select.svelte'

  type Props = {
    request: AppRequest
    myResponse: MyResponse
    onsave: (request: AppRequest, myResponse: MyResponse) => void
    onremove: (request: AppRequest) => void
    onclose: () => void
  }

  const { request, myResponse, onsave, onremove, onclose }: Props = $props()

  const statuses = [200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500, 503]
  const delays = [0, 1, 2, 3, 5, 10, 30]

  // What the user has changed so far. Starts over when another response is opened.
  let status = $derived(myResponse.status)
  let delaySeconds = $derived(myResponse.delaySeconds)
  let body = $derived(myResponse.body)

  let editor = $state<JsonEditor>()

  // Empty while the JSON isn't valid.
  const formatted = $derived(formatJson(body))
  const canSave = $derived(formatted || !canHaveBody(status))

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
      <span class="truncate font-mono text-xs text-muted" title={request.url}>
        {request.method}
        {shortUrl(request)}
      </span>
      <button
        class="ml-auto shrink-0 cursor-pointer rounded-sm p-1.5 text-muted outline-accent hover:bg-line/50 hover:text-text focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
        title="Format JSON"
        aria-label="Format JSON"
        disabled={!formatted || !editor}
        onclick={() => formatted && editor?.setText(formatted)}
      >
        <svg class="size-4 stroke-current stroke-[1.5]" viewBox="0 0 16 16" stroke-linecap="round" aria-hidden="true">
          <path d="M2 3.5h12M5 6.5h9M5 9.5h9M2 12.5h12" />
        </svg>
      </button>
    </header>

    <div class="flex shrink-0 items-center gap-2 border-b border-line px-4 py-2 text-xs text-muted">
      Status
      <div class="w-20 text-text">
        <Select label="Status" value={status} choices={statuses} onchoose={choice => (status = choice)} />
      </div>

      <span class="ml-4">Delay</span>
      <div class="w-16 text-text">
        <Select
          label="Delay in seconds"
          value={delaySeconds}
          choices={delays}
          onchoose={choice => (delaySeconds = choice)}
        />
      </div>
      seconds
    </div>

    {#if canHaveBody(status)}
      {#key myResponse}
        <JsonEditor bind:this={editor} bind:value={body} />
      {/key}
    {:else}
      <p class="grow p-4 text-muted">A {status} response has no body.</p>
    {/if}

    <footer class="flex shrink-0 items-center justify-end gap-2 border-t border-line p-3">
      {#if request.isEdited}
        <button
          class="mr-auto cursor-pointer text-xs text-muted outline-accent hover:text-error focus-visible:outline-2"
          onclick={() => onremove(request)}
        >
          Remove my response
        </button>
      {/if}
      {#if !canSave}
        <span class="text-xs text-error">Not valid JSON</span>
      {/if}
      <button
        class="cursor-pointer rounded-sm border border-line px-3 py-1.5 outline-accent hover:bg-line/50 focus-visible:outline-2"
        onclick={onclose}
      >
        Cancel
      </button>
      <button
        class="cursor-pointer rounded-sm bg-accent px-3 py-1.5 text-white outline-offset-2 outline-accent focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
        disabled={!canSave}
        onclick={() => onsave(request, { status, delaySeconds, body })}
      >
        Save
      </button>
    </footer>
  </div>
</aside>
