<script lang="ts">
  import { type App, getApps, saveApp } from '@/apps.ts'
  import { clearCache } from '@/cache.ts'
  import { getRequests, type LoggedRequest } from '@/requests.ts'

  let apps = $state.raw<App[]>([])
  let requests = $state.raw<LoggedRequest[]>([])

  load()

  // Reloads the list whenever an app or request changes.
  browser.storage.local.onChanged.addListener(load)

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

<main class="mx-auto max-w-3xl px-6 py-10">
  <h1 class="flex items-center gap-2.5 text-lg font-semibold">
    <img src="/icon/128.png" class="size-7" alt="" />
    Interceptor
  </h1>

  {#each apps as app (app.address)}
    <section class="mt-6 overflow-hidden rounded-xl border border-line bg-card">
      <label class="flex cursor-pointer items-center justify-between px-4 py-3 font-medium">
        {app.address}
        <input
          type="checkbox"
          role="switch"
          class="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-track outline-offset-2 outline-accent transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-accent checked:before:translate-x-4 focus-visible:outline-2"
          checked={app.isOn}
          onchange={() => toggle(app)}
        />
      </label>

      {#if app.isOn}
        <ul class="divide-y divide-line border-t border-line font-mono text-xs">
          {#each requests.filter(request => request.app === app.address) as { method, url, status } (method + url)}
            <li class="flex gap-4 px-4 py-2.5">
              <span class="w-14 shrink-0 text-muted">{method}</span>
              <span class="grow truncate" title={url}>{url.replace(app.address, '')}</span>
              <span class={status >= 400 ? 'text-error' : 'text-muted'}>{status}</span>
            </li>
          {:else}
            <li class="px-4 py-3 font-sans text-muted">No calls yet. Use your app and they will show up here.</li>
          {/each}
        </ul>
      {/if}
    </section>
  {:else}
    <p class="mt-6 text-muted">Open your app on localhost and it will show up here.</p>
  {/each}
</main>
