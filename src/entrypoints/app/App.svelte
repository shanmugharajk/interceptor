<script lang="ts">
  import { type App, getApps, saveApp } from '@/apps.ts'
  import { clearCache } from '@/cache.ts'
  import { getRequests, type LoggedRequest } from '@/requests.ts'
  import { storage } from '@/storage.ts'

  const methodColors: Record<string, string> = {
    GET: 'text-info',
    POST: 'text-success',
    PUT: 'text-warning',
    PATCH: 'text-warning',
    DELETE: 'text-error',
  }

  let apps = $state.raw<App[]>([])
  let requests = $state.raw<LoggedRequest[]>([])
  let selectedAddress = $state('')

  // Shows the first app until one is picked.
  const selectedApp = $derived(apps.find(app => app.address === selectedAddress) ?? apps[0])
  const appRequests = $derived(requests.filter(request => request.app === selectedApp?.address))

  load()

  // Reloads the list whenever an app or request changes.
  storage.onChange(load)

  async function load() {
    apps = await getApps()
    requests = await getRequests()
  }

  // Clears the cache too, so an app turned back on starts with fresh responses.
  async function toggle(app: App) {
    await saveApp({ ...app, isOn: !app.isOn })
    await clearCache(app.address)
  }
</script>

<div class="flex h-screen">
  <aside class="flex w-60 shrink-0 flex-col border-r border-line bg-card">
    <h1 class="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-4 text-base font-semibold">
      <img src="/icon/128.png" class="size-6" alt="" />
      Interceptor
    </h1>

    <nav class="overflow-y-auto p-2">
      <h2 class="px-2 py-2 text-xs font-medium text-muted">Apps</h2>

      {#each apps as app (app.address)}
        <button
          class="flex w-full cursor-pointer items-center justify-between rounded-sm px-2 py-2 text-muted outline-accent hover:text-text focus-visible:outline-2 aria-current:bg-line/70 aria-current:text-text"
          aria-current={app === selectedApp}
          onclick={() => (selectedAddress = app.address)}
        >
          {app.address.replace('http://', '')}
          <span class={['text-xs', app.isOn ? 'text-success' : 'text-muted']}>{app.isOn ? 'On' : 'Off'}</span>
        </button>
      {/each}
    </nav>
  </aside>

  <main class="flex min-w-0 grow flex-col">
    {#if selectedApp}
      <header class="flex h-14 shrink-0 items-center gap-3 border-b border-line px-6">
        <h2 class="text-base font-medium">{selectedApp.address.replace('http://', '')}</h2>
        <span class="grow text-xs text-muted">{appRequests.length} {appRequests.length === 1 ? 'API' : 'APIs'}</span>

        <label class="flex cursor-pointer items-center gap-3 text-muted">
          {selectedApp.isOn ? 'Answering from cache' : 'Off, all calls go to the server'}
          <input
            type="checkbox"
            role="switch"
            class="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-track outline-offset-2 outline-accent transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-accent checked:before:translate-x-4 focus-visible:outline-2"
            checked={selectedApp.isOn}
            onchange={() => toggle(selectedApp)}
          />
        </label>
      </header>

      <div class="overflow-y-auto">
        <table class="w-full table-fixed text-left">
          <thead class="sticky top-0 bg-card text-xs text-muted">
            <tr>
              <th class="w-24 py-2 pl-6 font-medium">Method</th>
              <th class="w-20 py-2 font-medium">Status</th>
              <th class="py-2 pr-6 font-medium">URL</th>
            </tr>
          </thead>
          <tbody class="font-mono text-xs">
            {#each appRequests as { method, url, status } (method + url)}
              <tr class="border-b border-line hover:bg-card">
                <td class={['py-2.5 pl-6 font-medium', methodColors[method]]}>{method}</td>
                <td class={['py-2.5', status >= 400 ? 'text-error' : 'text-muted']}>{status}</td>
                <td class="truncate py-2.5 pr-6" title={url}>{url.replace(selectedApp.address, '')}</td>
              </tr>
            {/each}
          </tbody>
        </table>

        {#if !appRequests.length}
          <p class="px-6 py-4 text-muted">No calls yet. Use your app and they will show up here.</p>
        {/if}
      </div>
    {:else}
      <p class="p-6 text-muted">Open your app on localhost and it will show up here.</p>
    {/if}
  </main>
</div>
