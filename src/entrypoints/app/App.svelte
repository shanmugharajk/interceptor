<script lang="ts">
  import { type App, getApps, saveApp } from '@/apps.ts'
  import { clearCache } from '@/cache.ts'

  let apps = $state.raw<App[]>([])

  loadApps()
  browser.storage.local.onChanged.addListener(loadApps)

  async function loadApps() {
    apps = await getApps()
  }

  // Clears the cache too, so an app turned back on starts with fresh responses.
  async function toggle(app: App) {
    await saveApp({ ...app, isOn: !app.isOn })
    await clearCache(app.address)
  }
</script>

<main class="mx-auto max-w-xl p-6 font-sans">
  <h1 class="flex items-center gap-2 text-2xl font-bold">
    <img src="/icon/128.png" class="size-8" alt="" />
    Interceptor
  </h1>

  <ul class="mt-6 divide-y divide-gray-500/30">
    {#each apps as app (app.address)}
      <li>
        <label class="flex cursor-pointer items-center justify-between py-3">
          {app.address}
          <input type="checkbox" role="switch" class="size-5" checked={app.isOn} onchange={() => toggle(app)} />
        </label>
      </li>
    {:else}
      <li class="py-3">Open your app on localhost and it will show up here.</li>
    {/each}
  </ul>
</main>
