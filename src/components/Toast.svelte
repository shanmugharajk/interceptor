<script lang="ts">
  import { fly } from 'svelte/transition'

  const { message, isError }: { message: string; isError: boolean } = $props()
</script>

<div role="status" class="pointer-events-none fixed inset-x-0 top-3 flex justify-center">
  {#if message}
    <p
      class="flex max-w-sm items-center gap-2 rounded-sm border border-line bg-card py-2 pr-4 pl-3 shadow-lg"
      transition:fly={{ y: -8, duration: 200 }}
    >
      {#if !isError}
        <svg class="size-4 shrink-0 fill-none stroke-success stroke-[1.5]" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" />
          <path d="m5.5 8.25 1.75 1.75 3.25-3.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      {/if}
      <span class={['truncate', isError && 'text-error']}>{message}</span>
    </p>
  {/if}
</div>
