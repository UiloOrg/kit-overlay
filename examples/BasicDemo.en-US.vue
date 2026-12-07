<script setup lang="ts">
import { UButton } from '@uilo/kit-button';
import { ref } from 'vue';

import { useAnchorStyle, useDismiss, type Placement } from '@uilo/kit-overlay';

const trigger = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const open = ref(false);
const placement = ref<Placement>('bottom');
const style = useAnchorStyle(trigger, placement, { offset: 8 });

useDismiss({
  active: open,
  onDismiss: () => {
    open.value = false;
  },
  ignore: [trigger, panel],
});
</script>

<template>
  <div class="overlay-demo">
    <span ref="trigger" class="overlay-demo__trigger">
      <UButton variant="secondary" @click="open = !open">Open overlay</UButton>
    </span>
    <div v-if="open" ref="panel" class="overlay-demo__panel" :style="style">
      <strong class="overlay-demo__title">Overlay foundation</strong>
      <p class="overlay-demo__text">
        useAnchorStyle positions the fixed layer; useDismiss closes it on outside click or Esc.
      </p>
      <UButton size="sm" @click="open = false">Close</UButton>
    </div>
  </div>
</template>

<style scoped>
.overlay-demo {
  display: grid;
  justify-items: start;
  gap: var(--uilo-space-3);
}

.overlay-demo__trigger {
  display: inline-flex;
}

.overlay-demo__panel {
  display: grid;
  gap: var(--uilo-space-2);
  width: var(--uilo-size-240);
  padding: var(--uilo-space-3);
  border: var(--uilo-size-1) solid var(--uilo-color-border-subtle);
  border-radius: var(--uilo-radius-md);
  background: var(--uilo-color-bg-surface);
  box-shadow: var(--uilo-shadow-md);
}

.overlay-demo__title {
  color: var(--uilo-color-text-primary);
  font-size: var(--uilo-font-size-14);
}

.overlay-demo__text {
  margin: 0;
  color: var(--uilo-color-text-secondary);
  font-size: var(--uilo-font-size-12);
  line-height: var(--uilo-line-height-normal);
}
</style>
