<script lang="ts">
  import { fly } from 'svelte/transition'

  import { type App, getApps, saveApp } from '@/apps.ts'
  import { cache } from '@/cache.ts'
  import { getRequests, type LoggedRequest } from '@/requests.ts'
  import { getAnswer, getRules, type Rule, ruleKey, saveRule } from '@/rules.ts'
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
  let rules = $state.raw<Record<string, Rule>>({})
  let selectedAddress = $state('')
  let toast = $state('')
  let toastTimer = 0

  // Shows the first app until one is picked.
  const selectedApp = $derived(apps.find(app => app.address === selectedAddress) ?? apps[0])
  const appRequests = $derived(requests.filter(request => request.appAddress === selectedApp?.address))

  load()

  // Reloads the list whenever an app, request or rule changes.
  storage.onChange(load)

  async function load() {
    apps = await getApps()
    requests = await getRequests()
    rules = await getRules()
  }

  // Removes its cache too, so an app turned back on starts with fresh responses.
  async function toggle(app: App) {
    await saveApp({ ...app, isOn: !app.isOn })
    await cache.removeAll(app.address)
  }

  function getRowAnswer(request: LoggedRequest) {
    return getAnswer(rules[ruleKey(request)], request.method)
  }

  // Removes the cached response too, so choosing the cache again starts with a fresh one.
  async function setRowAnswer({ appAddress, method, url }: LoggedRequest, answer: Rule['answer']) {
    await saveRule({ appAddress, method, url, answer })
    await cache.remove({ appAddress, method, url })
    showToast(`Using the ${answer.toLowerCase()} for ${url.replace(appAddress, '')}`)
  }

  function showToast(message: string) {
    toast = message

    clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => (toast = ''), 2000)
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
          {selectedApp.isOn ? 'On' : 'Off, all calls go to the server'}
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
              <th class="w-36 py-2 pr-6 font-medium">Answer from</th>
            </tr>
          </thead>
          <tbody class="font-mono text-xs">
            {#each appRequests as request (request.method + request.url)}
              <tr class="border-b border-line hover:bg-card">
                <td class={['py-2.5 pl-6 font-medium', methodColors[request.method]]}>{request.method}</td>
                <td class={['py-2.5', request.status >= 400 ? 'text-error' : 'text-muted']}>{request.status}</td>
                <td class="truncate py-2.5 pr-6" title={request.url}>{request.url.replace(selectedApp.address, '')}</td>
                <td class="pr-6 font-sans">
                  <!-- Only GETs can be cached, so only they have a choice. -->
                  {#if request.method === 'GET'}
                    <select
                      class="flex w-24 cursor-pointer [appearance:base-select] items-center rounded-sm border border-line bg-card px-2 py-1 outline-accent hover:bg-line/50 focus-visible:outline-1 disabled:cursor-default disabled:opacity-50 picker:mt-1 picker:[appearance:base-select] picker:rounded-sm picker:border picker:border-line picker:bg-card picker:p-1 picker:shadow-lg picker-icon:text-muted"
                      aria-label="Answer {request.url} from"
                      disabled={!selectedApp.isOn}
                      bind:value={() => getRowAnswer(request), answer => setRowAnswer(request, answer)}
                    >
                      {#each ['Cache', 'Server'] as answer (answer)}
                        <option class="cursor-pointer rounded-sm px-2 py-1.5 outline-none hover:bg-line focus:bg-line">
                          {answer}
                        </option>
                      {/each}
                    </select>
                  {:else}
                    <span class="border border-transparent px-2 text-muted">{getRowAnswer(request)}</span>
                  {/if}
                </td>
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

  <div role="status" class="pointer-events-none fixed inset-x-0 top-3 flex justify-center">
    {#if toast}
      <p
        class="flex max-w-sm items-center gap-2 rounded-sm border border-line bg-card py-2 pr-4 pl-3 shadow-lg"
        transition:fly={{ y: -8, duration: 200 }}
      >
        <svg class="size-4 shrink-0 fill-none stroke-success stroke-[1.5]" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" />
          <path d="m5.5 8.25 1.75 1.75 3.25-3.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="truncate">{toast}</span>
      </p>
    {/if}
  </div>
</div>
