<script lang="ts">
  const { name, description } = browser.runtime.getManifest();
</script>

<main class="p-6 text-center font-sans text-lg">
  <img src="/icon/128.png" class="mx-auto size-12" alt="" />
  <h1 class="mt-2 text-3xl font-bold">{name}</h1>
  <p>{description}</p>
</main>
