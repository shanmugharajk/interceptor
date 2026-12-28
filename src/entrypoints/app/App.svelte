<script lang="ts">
  import { type Api, shortUrl } from '@/api.ts'
  import ResponseDrawer from '@/components/ResponseDrawer.svelte'
  import Select from '@/components/Select.svelte'
  import Switch from '@/components/Switch.svelte'
  import Toast from '@/components/Toast.svelte'
  import { type App, type AppRequest, type MyResponse, store } from '@/store.ts'

  const methodColors: Record<string, string> = {
    GET: 'text-info',
    POST: 'text-success',
    PUT: 'text-warning',
    PATCH: 'text-warning',
    DELETE: 'text-error',
  }

  const cacheMinuteChoices = [1, 3, 5, 15, 30, 60]

  let apps = $state.raw<Record<string, App>>({})
  let allRequests = $state.raw<AppRequest[]>([])
  let cacheMinutes = $state<number>()
  let selectedAppKey = $state('')
  let drawer = $state.raw<{ api: Api; myResponse: MyResponse }>()
  let toast = $state('')
  let isToastError = $state(false)
  let toastTimer = 0

  const selectedApp = $derived(apps[selectedAppKey])
  const appRequests = $derived(allRequests.filter(request => request.appAddress === selectedApp?.address))
  const unchangedRequests = $derived(
    appRequests.filter(request => selectedApp && !store.isChangedByUser(request, selectedApp)),
  )

  load()

  store.onChange(load)

  async function load() {
    apps = await store.getApps()
    allRequests = await store.getRequests()
    cacheMinutes = await store.getCacheMinutes()

    // Shows the first app until one is picked.
    const [firstAppKey = ''] = Object.keys(apps)
    selectedAppKey ||= firstAppKey
  }

  // An app that is off can still have requests that the user turned on.
  function getStatusText(app: App) {
    if (app.isOn) return 'On'

    const noOfRequestsOn = allRequests.filter(request => request.appAddress === app.address && request.isOn).length
    return noOfRequestsOn ? `${noOfRequestsOn} on` : 'Off'
  }

  function selectApp(appKey: string) {
    selectedAppKey = appKey
    closeDrawer()
  }

  async function setCacheMinutes(minutes: number) {
    await store.setCacheMinutes(minutes)
    showToast(`Responses are now cached for ${minutes} min`)
  }

  async function toggleRequest(request: AppRequest) {
    await store.toggleRequest(request)
    closeDrawer()
    showToast(`Turned ${request.isOn ? 'off' : 'on'} ${shortUrl(request)}`)
  }

  // Shows the API's response to edit. Nothing changes until the user saves.
  async function openDrawer(api: Api) {
    drawer = { api, myResponse: await store.getMyResponse(api) }
  }

  // Same drawer, but the user also picks the method and types the URL.
  function openNewApiDrawer(app: App) {
    const newApi = { appAddress: app.address, method: 'GET', url: '' }
    openDrawer(newApi)
  }

  function closeDrawer() {
    drawer = undefined
  }

  async function saveMyResponse(api: Api, myResponse: MyResponse) {
    if (!api.url) {
      showToast('Start the URL with / or http://', true)
      return
    }

    await store.saveMyResponse(api, myResponse)
    closeDrawer()
    showToast(`Saved your response for ${shortUrl(api)}`)
  }

  async function deleteRequest(api: Api) {
    await store.deleteRequests([api])
    closeDrawer()
    showToast(`Deleted ${shortUrl(api)}`)
  }

  // Requests the user changed stay in the list.
  async function clearCache() {
    const removedCount = unchangedRequests.length

    await store.deleteRequests(unchangedRequests)
    closeDrawer()
    showToast(`Cache cleared, ${removedCount} removed from the list`)
  }

  function showToast(message: string, isError = false) {
    toast = message
    isToastError = isError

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

    <nav class="grow overflow-y-auto p-2">
      <h2 class="px-2 py-2 text-xs font-medium text-muted">Apps</h2>

      {#each Object.entries(apps) as [appKey, app] (appKey)}
        <button
          class="flex w-full cursor-pointer items-center justify-between rounded-sm px-2 py-2 text-muted outline-accent hover:text-text focus-visible:outline-2 aria-current:bg-line/70 aria-current:text-text"
          aria-current={appKey === selectedAppKey}
          onclick={() => selectApp(appKey)}
        >
          {app.address.replace('http://', '')}
          <span class={['text-xs', getStatusText(app) === 'Off' ? 'text-muted' : 'text-success']}>
            {getStatusText(app)}
          </span>
        </button>
      {/each}
    </nav>

    {#if cacheMinutes}
      <div class="flex shrink-0 items-center gap-2 border-t border-line px-4 py-3 text-muted">
        Cache for
        <div class="w-16 text-text">
          <Select
            label="Cache time in minutes"
            value={cacheMinutes}
            choices={cacheMinuteChoices}
            onchoose={setCacheMinutes}
          />
        </div>
        min
      </div>
    {/if}
  </aside>

  <main class="flex min-w-0 grow flex-col">
    {#if selectedApp}
      <header class="flex h-14 shrink-0 items-center gap-3 border-b border-line px-6">
        <h2 class="text-base font-medium">{selectedApp.address.replace('http://', '')}</h2>
        <span class="grow text-xs text-muted">{appRequests.length} {appRequests.length === 1 ? 'API' : 'APIs'}</span>

        <button
          class="cursor-pointer rounded-sm border border-line px-3 py-1.5 outline-accent hover:bg-line/50 focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-50"
          disabled={!unchangedRequests.length}
          onclick={clearCache}
        >
          Clear cache
        </button>

        <button
          class="cursor-pointer rounded-sm border border-line px-3 py-1.5 outline-accent hover:bg-line/50 focus-visible:outline-2"
          onclick={() => openNewApiDrawer(selectedApp)}
        >
          New API
        </button>

        <label class="flex cursor-pointer items-center gap-3 text-muted">
          {getStatusText(selectedApp)}
          <Switch
            label="Answer calls of {selectedApp.address}"
            isOn={selectedApp.isOn}
            ontoggle={() => store.toggleApp(selectedApp)}
          />
        </label>
      </header>

      <div class="@container overflow-y-auto">
        <table class="w-full table-fixed text-left">
          <thead class="sticky top-0 bg-card text-xs text-muted">
            <tr>
              <th class="w-24 py-2 pl-6 font-medium">Method</th>
              <th class="w-20 py-2 font-medium">Status</th>
              <th class="py-2 pr-6 font-medium">URL</th>
              <th class="w-28 py-2 font-medium @max-2xl:hidden">Last called</th>
              <th class="w-32 py-2 pr-6 font-medium">Intercept</th>
            </tr>
          </thead>
          <tbody class="font-mono text-xs">
            {#each appRequests as request (request.method + request.url)}
              <tr class="border-b border-line hover:bg-card">
                <td class={['py-2.5 pl-6 font-medium', methodColors[request.method]]}>{request.method}</td>
                <td class={['py-2.5', request.status >= 400 ? 'text-error' : 'text-muted']}>{request.status || '–'}</td>
                <td class="py-2.5 pr-6">
                  <div class="flex items-center gap-2">
                    <span class="truncate" title={request.url}>{shortUrl(request)}</span>
                    {#if request.isEdited}
                      <span class="shrink-0 font-sans text-accent">Edited</span>
                    {/if}
                  </div>
                </td>
                <td class="py-2.5 text-muted @max-2xl:hidden">
                  {request.calledAt ? new Date(request.calledAt).toLocaleTimeString() : '–'}
                </td>
                <td class="pr-6 font-sans">
                  <div class="flex items-center gap-3">
                    <Switch
                      label="Intercept {request.method} {request.url}"
                      isOn={request.isOn}
                      disabled={!store.canTurnOn(request)}
                      ontoggle={() => toggleRequest(request)}
                    />
                    <button
                      class="cursor-pointer text-muted outline-accent hover:text-text focus-visible:outline-2"
                      onclick={() => openDrawer(request)}
                    >
                      Edit
                    </button>
                  </div>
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

  {#if drawer}
    <ResponseDrawer
      api={drawer.api}
      {appRequests}
      myResponse={drawer.myResponse}
      onsave={saveMyResponse}
      ondelete={deleteRequest}
      onclose={closeDrawer}
    />
  {/if}

  <Toast message={toast} isError={isToastError} />
</div>
