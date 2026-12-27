<script lang="ts">
  import { type Api, pickApi, shortUrl } from '@/api.ts'
  import { type App, getApps, saveApp } from '@/apps.ts'
  import { cache } from '@/cache.ts'
  import ResponseDrawer from '@/components/ResponseDrawer.svelte'
  import Select from '@/components/Select.svelte'
  import Toast from '@/components/Toast.svelte'
  import { formatJson } from '@/json.ts'
  import { getRequests, type LoggedRequest } from '@/requests.ts'
  import {
    type Answer,
    getAnswer,
    getChoices,
    getRules,
    type MyResponse,
    type Rule,
    ruleKey,
    saveRule,
  } from '@/rules.ts'
  import { storage } from '@/storage.ts'

  const methodColors: Record<string, string> = {
    GET: 'text-info',
    POST: 'text-success',
    PUT: 'text-warning',
    PATCH: 'text-warning',
    DELETE: 'text-error',
  }

  const answerNames: Record<Answer, string> = {
    Cache: 'the cache',
    Server: 'the server',
    'My response': 'your response',
  }

  let apps = $state.raw<Record<string, App>>({})
  let requests = $state.raw<LoggedRequest[]>([])
  let rules = $state.raw<Record<string, Rule>>({})
  let selectedAppKey = $state('')
  let drawer = $state.raw<{ api: Api; myResponse: MyResponse }>()
  let toast = $state('')
  let toastTimer = 0

  const selectedApp = $derived(apps[selectedAppKey])
  const appRequests = $derived(requests.filter(request => request.appAddress === selectedApp?.address))

  load()

  // Reloads the list whenever an app, request or rule changes.
  storage.onChange(load)

  async function load() {
    apps = await getApps()
    requests = await getRequests()
    rules = await getRules()

    // Shows the first app until one is picked.
    const [firstAppKey = ''] = Object.keys(apps)
    selectedAppKey ||= firstAppKey
  }

  function selectApp(appKey: string) {
    selectedAppKey = appKey
    drawer = undefined
  }

  // Removes its cache too, so an app turned back on starts with fresh responses.
  async function toggleApp(app: App) {
    await saveApp({ ...app, isOn: !app.isOn })
    await cache.removeAll(app.address)
    drawer = undefined
  }

  // A row being edited shows "My response" already, and goes back if the user cancels.
  function getRowAnswer(api: Api) {
    if (drawer && ruleKey(drawer.api) === ruleKey(api)) return 'My response'
    return getAnswer(rules[ruleKey(api)], api.method)
  }

  async function chooseAnswer(api: Api, answer: Answer) {
    if (answer === 'My response') await editResponse(api)
    else await saveAnswer({ ...pickApi(api), answer, myResponse: rules[ruleKey(api)]?.myResponse })
  }

  // Opens the drawer. Nothing changes until the user saves.
  async function editResponse(api: Api) {
    const myResponse = rules[ruleKey(api)]?.myResponse ?? (await getStartingResponse(api))
    drawer = { api: pickApi(api), myResponse }
  }

  // A new response starts as a copy of the last cached one, so you change only what you need.
  async function getStartingResponse(api: Api) {
    const cached = await cache.readLast(api)
    return { status: 200, delaySeconds: 0, body: formatJson(cached?.body ?? '') ?? '{}' }
  }

  // Removes the cached response too, so choosing the cache again starts with a fresh one.
  async function saveAnswer(rule: Rule) {
    await saveRule(rule)
    await cache.remove(rule)

    drawer = undefined
    showToast(`Using ${answerNames[rule.answer]} for ${shortUrl(rule)}`)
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

      {#each Object.entries(apps) as [appKey, app] (appKey)}
        <button
          class="flex w-full cursor-pointer items-center justify-between rounded-sm px-2 py-2 text-muted outline-accent hover:text-text focus-visible:outline-2 aria-current:bg-line/70 aria-current:text-text"
          aria-current={appKey === selectedAppKey}
          onclick={() => selectApp(appKey)}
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
            onchange={() => toggleApp(selectedApp)}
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
              <th class="w-52 py-2 pr-6 font-medium">Answer from</th>
            </tr>
          </thead>
          <tbody class="font-mono text-xs">
            {#each appRequests as request (request.method + request.url)}
              <tr class="border-b border-line hover:bg-card">
                <td class={['py-2.5 pl-6 font-medium', methodColors[request.method]]}>{request.method}</td>
                <td class={['py-2.5', request.status >= 400 ? 'text-error' : 'text-muted']}>{request.status}</td>
                <td class="truncate py-2.5 pr-6" title={request.url}>{shortUrl(request)}</td>
                <td class="py-2.5 text-muted @max-2xl:hidden">{new Date(request.calledAt).toLocaleTimeString()}</td>
                <td class="pr-6 font-sans">
                  <div class="flex items-center gap-3">
                    <div class="w-32">
                      <Select
                        label="Answer {request.method} {request.url} from"
                        value={getRowAnswer(request)}
                        choices={getChoices(request.method)}
                        disabled={!selectedApp.isOn}
                        onchoose={answer => chooseAnswer(request, answer)}
                      />
                    </div>
                    {#if getRowAnswer(request) === 'My response'}
                      <button
                        class="cursor-pointer text-muted outline-accent hover:text-text focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
                        disabled={!selectedApp.isOn}
                        onclick={() => editResponse(request)}
                      >
                        Edit
                      </button>
                    {/if}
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
      myResponse={drawer.myResponse}
      onclose={() => (drawer = undefined)}
      onsave={saveAnswer}
    />
  {/if}

  <Toast message={toast} />
</div>
