<script lang="ts" generics="Choice extends string | number">
  type Props = {
    label: string
    value: Choice
    choices: Choice[]
    disabled?: boolean
    onchoose: (choice: Choice) => void
  }

  const { label, value, choices, disabled = false, onchoose }: Props = $props()
</script>

<select
  class="flex w-full cursor-pointer [appearance:base-select] items-center rounded-sm border border-line bg-card px-2 py-1 outline-accent hover:bg-line/50 focus-visible:outline-1 disabled:cursor-default disabled:opacity-50 picker:mt-1 picker:[appearance:base-select] picker:rounded-sm picker:border picker:border-line picker:bg-card picker:p-1 picker:shadow-lg picker-icon:text-muted"
  aria-label={label}
  {disabled}
  bind:value={() => value, onchoose}
>
  {#each choices as choice (choice)}
    <option value={choice} class="cursor-pointer rounded-sm px-2 py-1.5 outline-none hover:bg-line focus:bg-line">
      {choice}
    </option>
  {/each}
</select>
