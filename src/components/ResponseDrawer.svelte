<script lang="ts">
  import { slide } from 'svelte/transition'

  import { type Api, apiKey, canHaveBody, fullUrl, shortUrl } from '@/api.ts'
  import { formatJson } from '@/json.ts'
  import type { AppRequest, MyResponse } from '@/store.ts'

  import JsonEditor from './JsonEditor.svelte'
  import Select from './Select.svelte'

  type Props = {
    api: Api
    appRequests: AppRequest[]
    myResponse: MyResponse
    onsave: (api: Api, myResponse: MyResponse) => void
    ondelete: (api: Api) => void
    onclose: () => void
  }

  const { api, appRequests, myResponse, onsave, ondelete, onclose }: Props = $props()

  const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  const statuses = [200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500, 503]
  const delays = [0, 1, 2, 3, 5, 10, 30]

  // What the user has changed so far. Starts over when another response is opened.
  let method = $derived(api.method)
  let typedUrl = $derived(api.url)
  let status = $derived(myResponse.status)
  let delaySeconds = $derived(myResponse.delaySeconds)
  let body = $derived(myResponse.body)

  let editor = $state<JsonEditor>()

  // A new API has no URL until the user types one.
  const isNew = $derived(!api.url)
  const editedApi = $derived({ appAddress: api.appAddress, method, url: fullUrl(api.appAddress, typedUrl) })
  const isInList = $derived(isNew && appRequests.some(request => apiKey(request) === apiKey(editedApi)))

  // Empty while the JSON isn't valid.
  const formatted = $derived(formatJson(body))
  const isBodyValid = $derived(formatted || !canHaveBody(status))
  const canSave = $derived(editedApi.url && !isInList && isBodyValid)

  // The editor uses Escape too, for example to close its search box. Then the drawer stays open.
  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && !event.defaultPrevented) onclose()
  }
</script>

<svelte:window onkeydown={closeOnEscape} />

<aside class="shrink-0 border-l border-line bg-card" transition:slide={{ axis: 'x', duration: 200 }}>
  <div class="flex h-full w-md flex-col">
    <header class="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
      <h2 class="shrink-0 font-medium">{isNew ? 'New API' : 'My response'}</h2>
      {#if !isNew}
        <span class="truncate font-mono text-xs text-muted" title={api.url}>
          {api.method}
          {shortUrl(api)}
        </span>
      {/if}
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

    {#if isNew}
      <div class="shrink-0 border-b border-line px-4 py-2 text-xs">
        <div class="flex gap-2">
          <div class="w-24 shrink-0">
            <Select label="Method" value={method} choices={methods} onchoose={choice => (method = choice)} />
          </div>
          <input
            class="min-w-0 grow rounded-sm border border-line bg-card px-2 py-1 font-mono outline-accent placeholder:text-muted focus-visible:outline-1"
            aria-label="URL"
            placeholder="/orders or http://localhost:8080/orders"
            bind:value={typedUrl}
          />
        </div>
        {#if isInList}
          <p class="mt-2 text-error">Already in the list. Edit it there.</p>
        {/if}
      </div>
    {/if}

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
      {#if !isNew}
        <button
          class="mr-auto cursor-pointer text-xs text-muted outline-accent hover:text-error focus-visible:outline-2"
          onclick={() => ondelete(api)}
        >
          Delete
        </button>
      {/if}
      {#if !isBodyValid}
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
        onclick={() => onsave(editedApi, { status, delaySeconds, body })}
      >
        Save
      </button>
    </footer>
  </div>
</aside>
