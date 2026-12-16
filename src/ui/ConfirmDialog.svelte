<script lang="ts">
  import Dialog from './Dialog.svelte';
  import Button from './Button.svelte';

  interface Props {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    confirmSound?: 'click' | 'tick' | 'pop' | 'none';
    onConfirm: () => void;
    onCancel: () => void;
  }

  let {
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    confirmSound,
    onConfirm,
    onCancel,
  }: Props = $props();
</script>

<Dialog {open} {title} onClose={onCancel} closeOnBackdrop={!danger}>
  <p class="m-0 text-base leading-relaxed">{message}</p>
  {#snippet footer()}
    <Button variant="secondary" dataSound="tick" onclick={onCancel}>{cancelLabel}</Button>
    <Button variant={danger ? 'danger' : 'ink'} dataSound={confirmSound} onclick={onConfirm}>{confirmLabel}</Button>
  {/snippet}
</Dialog>
