<script lang="ts">
  type Props = {
    label: string
    isOn: boolean
    disabled?: boolean
    ontoggle: () => void
  }

  const { label, isOn, disabled = false, ontoggle }: Props = $props()
</script>

<input
  type="checkbox"
  role="switch"
  class="relative block h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-track outline-offset-2 outline-accent transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-accent checked:before:translate-x-4 focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
  aria-label={label}
  {disabled}
  checked={isOn}
  onchange={ontoggle}
/>
