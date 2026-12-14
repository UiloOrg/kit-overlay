<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/uilo-kit-lockup-dark.svg" />
    <img src="./assets/uilo-kit-lockup.svg" alt="Uilo Kit" width="168" />
  </picture>
</p>

# Overlay base @uilo/kit-overlay

English | [简体中文](https://github.com/UiloOrg/kit-overlay/blob/main/README.zh-CN.md)

> Auto-generated. Edit `content/zh-CN.md` in this package, then run `pnpm docs:gen`.

Overlay positioning and close behavior.

- Category: Functions
- Since: 0.1.3
- Repository: [UiloOrg/kit-overlay](https://github.com/UiloOrg/kit-overlay)
- Documentation: [uiloorg.github.io/kit/components/kit-overlay](https://uiloorg.github.io/kit/components/kit-overlay)

## Install

```bash
pnpm add @uilo/kit-overlay
```

## Examples

```vue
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
```

## Usage

```ts
import { openImperative } from '@uilo/kit-overlay';

const handle = openImperative({ component: Dialog, props: { open: true } });
handle.close();
```

## Containers

Containers are created under `document.body` per kind and reused:

```html
<div class="uilo-overlay-root" data-uilo-overlay-root>
  <div class="uilo-overlay-container uilo-overlay-container--dialog" data-uilo-overlay="dialog">
    <div class="u-dialog">…</div>
  </div>
</div>
```

- Empty containers and the root node are removed after all overlays close, then recreated on the next open.
- `releaseOverlayContainer(kind)` recycles the container for one kind manually.
- `setDefaultOverlayContainer(target)` changes the global default mount point; `null` restores it.
- `resolveOverlayContainer(kind, target?)` sets the mount point for one call, taking precedence over the global default.
- `useOverlayContainer(kind, target?)` returns a reactive mount target that re-resolves after its container is recycled; use it with Teleport.
- `getOverlayContainer(kind, target?)` returns the container element (`null` during SSR).

## Behavior

- `useAnchorStyle(trigger, placement, options)`: computes fixed positioning from the trigger element; start alignment is used when no alignment is specified, matching the legacy behavior.
- `useAnchorLayout(trigger, placement, options)`: returns the position styles, resolved side, alignment, and arrow offset; supports combinations like `top-start`, space-comparison flipping via `flip: 'space'`, and arrow offset calculation.
- `useDismiss({ active, onDismiss, ignore, outside, escape, event })`: closes on outside click and Esc, reporting `outside` / `escape` to the callback; either trigger can be disabled and the listening event is configurable. SSR-safe.

## Imperative API

```ts
import { openImperative } from '@uilo/kit-overlay';

const handle = openImperative({
  component: MyPanel,
  container: '#overlay-root', // mounted to body when omitted
  props: { open: true },
  events: { close: () => handle.close() },
  slots: { default: () => 'Content' },
  onClose: () => {},
});

handle.update({ open: true });
handle.close();
```

`events` keys omit the `on` prefix; `slots` are passed to the component as-is. Use `resolveOverlayContainer(kind, target)` to get an overlay container and pass it as `container`.

## Z-index management

Four layers: `1000` page chrome, `2000` non-modal floating, `3000` modal (mask and panel in the same layer), `4000` global feedback. Values increment by 1 within a layer.

```ts
import { acquireZIndex, releaseZIndex, useZIndex } from '@uilo/kit-overlay';

const z = acquireZIndex('modal'); // 3000, 3001...
releaseZIndex('modal', z);

const zIndex = useZIndex(
  'modal',
  computed(() => open.value),
);
const toastZ = useZIndex(
  'feedback',
  computed(() => open.value),
);
```

- `acquireZIndex(layer)` / `releaseZIndex(layer, value)`: manual acquire and release.
- `useZIndex(layer, active?)`: readonly `Ref<number | undefined>` that follows `active`.
- Mask and panel stay in the same modal layer; the mask is `0` inside the instance and the panel is `1`.

## API

### Functions

#### `useAnchorLayout`

```ts
useAnchorLayout(trigger: Ref<HTMLElement | null>, placement: MaybeRefOrGetter<AnchorPlacement>, options?: AnchorOptions): ComputedRef<AnchorLayout>
```

Compute fixed positioning, resolved side, and arrow offset for a teleported layer.

| Parameter   | Type                                | Default | Description |
| ----------- | ----------------------------------- | ------- | ----------- |
| `trigger`   | `Ref<HTMLElement \| null>`          | —       | —           |
| `placement` | `MaybeRefOrGetter<AnchorPlacement>` | —       | —           |
| `options?`  | `AnchorOptions`                     | `{}`    | —           |

**Returns**：`ComputedRef<AnchorLayout>`

#### `useAnchorStyle`

```ts
useAnchorStyle(trigger: Ref<HTMLElement | null>, placement: MaybeRefOrGetter<Placement>, options?: AnchorOptions): ComputedRef<Record<string, string>>
```

Compute fixed positioning (legacy-compatible: start alignment when unspecified).

| Parameter   | Type                          | Default | Description |
| ----------- | ----------------------------- | ------- | ----------- |
| `trigger`   | `Ref<HTMLElement \| null>`    | —       | —           |
| `placement` | `MaybeRefOrGetter<Placement>` | —       | —           |
| `options?`  | `AnchorOptions`               | `{}`    | —           |

**Returns**：`ComputedRef<Record<string, string>>`

#### `useDismiss`

```ts
useDismiss(options: DismissOptions): void
```

Dismiss on outside click or Escape; SSR safe.

| Parameter | Type             | Default | Description |
| --------- | ---------------- | ------- | ----------- |
| `options` | `DismissOptions` | —       | —           |

**Returns**：`void`

#### `setDefaultOverlayContainer`

```ts
setDefaultOverlayContainer(target: OverlayTarget): void
```

| Parameter | Type            | Default | Description |
| --------- | --------------- | ------- | ----------- |
| `target`  | `OverlayTarget` | —       | —           |

**Returns**：`void`

#### `getDefaultOverlayContainer`

```ts
getDefaultOverlayContainer(): OverlayTarget
```

**Returns**：`OverlayTarget`

#### `resolveOverlayContainer`

```ts
resolveOverlayContainer(kind: string, target?: OverlayTarget): HTMLElement | string
```

| Parameter | Type            | Default | Description |
| --------- | --------------- | ------- | ----------- |
| `kind`    | `string`        | —       | —           |
| `target?` | `OverlayTarget` | —       | —           |

**Returns**：`HTMLElement | string`

#### `useOverlayContainer`

```ts
useOverlayContainer(kind: string, target?: MaybeRefOrGetter<OverlayTarget>): ComputedRef<HTMLElement | string>
```

Reactive overlay target that re-resolves after its container is recycled.

| Parameter | Type                              | Default | Description |
| --------- | --------------------------------- | ------- | ----------- |
| `kind`    | `string`                          | —       | —           |
| `target?` | `MaybeRefOrGetter<OverlayTarget>` | —       | —           |

**Returns**：`ComputedRef<HTMLElement | string>`

#### `getOverlayContainer`

```ts
getOverlayContainer(kind: string, target?: OverlayTarget): HTMLElement | null
```

| Parameter | Type            | Default | Description |
| --------- | --------------- | ------- | ----------- |
| `kind`    | `string`        | —       | —           |
| `target?` | `OverlayTarget` | —       | —           |

**Returns**：`HTMLElement | null`

#### `releaseOverlayContainer`

```ts
releaseOverlayContainer(kind: string): void
```

| Parameter | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| `kind`    | `string` | —       | —           |

**Returns**：`void`

#### `getOverlayRoot`

```ts
getOverlayRoot(): HTMLElement | null
```

**Returns**：`HTMLElement | null`

#### `createImperative`

```ts
createImperative<P extends object>(options: OpenImperativeOptions<P>): ImperativeController<P>
```

| Parameter | Type                       | Default | Description |
| --------- | -------------------------- | ------- | ----------- |
| `options` | `OpenImperativeOptions<P>` | —       | —           |

**Returns**：`ImperativeController<P>`

#### `openImperative`

```ts
openImperative<P extends object>(options: OpenImperativeOptions<P>): ImperativeHandle<P>
```

| Parameter | Type                       | Default | Description |
| --------- | -------------------------- | ------- | ----------- |
| `options` | `OpenImperativeOptions<P>` | —       | —           |

**Returns**：`ImperativeHandle<P>`

#### `lockBodyScroll`

```ts
lockBodyScroll(): (() => void)
```

**Returns**：`(() => void)`

#### `useScrollLock`

```ts
useScrollLock(active: MaybeRefOrGetter<boolean>): void
```

| Parameter | Type                        | Default | Description |
| --------- | --------------------------- | ------- | ----------- |
| `active`  | `MaybeRefOrGetter<boolean>` | —       | —           |

**Returns**：`void`

#### `acquireZIndex`

```ts
acquireZIndex(layer: ZLayer): number
```

| Parameter | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| `layer`   | `ZLayer` | —       | —           |

**Returns**：`number`

#### `releaseZIndex`

```ts
releaseZIndex(layer: ZLayer, value: number): void
```

| Parameter | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| `layer`   | `ZLayer` | —       | —           |
| `value`   | `number` | —       | —           |

**Returns**：`void`

#### `resetZIndex`

```ts
resetZIndex(): void
```

**Returns**：`void`

#### `useZIndex`

```ts
useZIndex(layer: ZLayer, active?: MaybeRefOrGetter<boolean>)
```

| Parameter | Type                        | Default | Description |
| --------- | --------------------------- | ------- | ----------- |
| `layer`   | `ZLayer`                    | —       | —           |
| `active?` | `MaybeRefOrGetter<boolean>` | `true`  | —           |

**Returns**：`void`

### Variables

| Variable      | Type      | Value | Description |
| ------------- | --------- | ----- | ----------- |
| `Z_LAYER_MAX` | `unknown` | —     | —           |

### Type definitions

#### `AnchorSide`

Side of the floating layer relative to its trigger.

```ts
'top' | 'bottom' | 'left' | 'right';
```

#### `Placement`

Legacy side type kept for compatibility.

```ts
AnchorSide;
```

#### `AnchorAlign`

Alignment along the main axis.

```ts
'start' | 'center' | 'end';
```

#### `AnchorPlacement`

Side with optional alignment, e.g. `top`, `bottom-start`.

```ts
AnchorSide | `${AnchorSide}-${AnchorAlign}`;
```

#### `AnchorFlip`

Flip strategy: on overflow, or by comparing available space.

```ts
'overflow' | 'space';
```

#### `AnchorOptions`

| Field              | Type                                     | Default | Description                                                 |
| ------------------ | ---------------------------------------- | ------- | ----------------------------------------------------------- |
| `offset?`          | `MaybeRefOrGetter<number>`               | `—`     | Distance from the trigger.                                  |
| `version?`         | `Ref<number>`                            | `—`     | Open-state version; changing it recomputes the position.    |
| `panelSize?`       | `Ref<{ width: number; height: number }>` | `—`     | Floating layer size used for viewport flipping and offsets. |
| `adaptive?`        | `MaybeRefOrGetter<boolean>`              | `—`     | Whether flipping is allowed; defaults to true.              |
| `viewportPadding?` | `MaybeRefOrGetter<number>`               | `—`     | Minimum distance from the viewport edge; defaults to 8.     |
| `flip?`            | `MaybeRefOrGetter<AnchorFlip>`           | `—`     | Flip strategy; defaults to `overflow`.                      |
| `arrow?`           | `MaybeRefOrGetter<boolean>`              | `—`     | Whether to compute the arrow offset along the main axis.    |

#### `AnchorLayout`

| Field   | Type                     | Default | Description                                             |
| ------- | ------------------------ | ------- | ------------------------------------------------------- |
| `style` | `Record<string, string>` | `—`     | Fixed-position styles.                                  |
| `side`  | `AnchorSide`             | `—`     | The side actually used, possibly flipped.               |
| `align` | `AnchorAlign`            | `—`     | The alignment actually used.                            |
| `arrow` | `string \| undefined`    | `—`     | Arrow offset on the main axis; undefined when disabled. |

#### `DismissReason`

Why the layer was dismissed.

```ts
'outside' | 'escape';
```

#### `DismissOptions`

| Field       | Type                                             | Default | Description                                             |
| ----------- | ------------------------------------------------ | ------- | ------------------------------------------------------- |
| `active`    | `MaybeRefOrGetter<boolean>`                      | `—`     | Whether dismissal is active.                            |
| `onDismiss` | `(reason: DismissReason) => void`                | `—`     | Dismiss callback with the reason.                       |
| `ignore?`   | `Ref<HTMLElement \| null>[]`                     | `—`     | Elements whose contents do not dismiss the layer.       |
| `outside?`  | `MaybeRefOrGetter<boolean>`                      | `—`     | Whether outside clicks dismiss; defaults to true.       |
| `escape?`   | `MaybeRefOrGetter<boolean>`                      | `—`     | Whether Escape dismisses; defaults to true.             |
| `event?`    | `MaybeRefOrGetter<'mousedown' \| 'pointerdown'>` | `—`     | Event used for outside clicks; defaults to `mousedown`. |

#### `OverlayTarget`

Overlay target: element, selector, or null for the default overlay container.

```ts
HTMLElement | string | null | undefined;
```

#### `ImperativeHandle`

| Field     | Type                          | Default | Description |
| --------- | ----------------------------- | ------- | ----------- |
| `root`    | `HTMLElement \| null`         | `—`     | —           |
| `update`  | `(props: Partial<P>) => void` | `—`     | —           |
| `close`   | `() => void`                  | `—`     | —           |
| `destroy` | `() => void`                  | `—`     | —           |

#### `ImperativeContainer`

```ts
HTMLElement | string | null | undefined;
```

#### `OpenImperativeOptions`

| Field             | Type                                                           | Default | Description |
| ----------------- | -------------------------------------------------------------- | ------- | ----------- |
| `component`       | `Component`                                                    | `—`     | —           |
| `props?`          | `P \| undefined`                                               | `—`     | —           |
| `events?`         | `Record<string, (...args: unknown[]) => void> \| undefined`    | `—`     | —           |
| `slots?`          | `Record<string, (...args: unknown[]) => unknown> \| undefined` | `—`     | —           |
| `container?`      | `ImperativeContainer`                                          | `—`     | —           |
| `onClose?`        | `(() => void) \| undefined`                                    | `—`     | —           |
| `dischargeEvent?` | `string \| null \| undefined`                                  | `—`     | —           |
| `closeTimeout?`   | `number \| undefined`                                          | `—`     | —           |
| `destroyOnClose?` | `boolean \| undefined`                                         | `—`     | —           |
| `openKey?`        | `string \| undefined`                                          | `—`     | —           |

#### `ShowImperativeOptions`

| Field      | Type                                              | Default | Description |
| ---------- | ------------------------------------------------- | ------- | ----------- |
| `props?`   | `Partial<P>`                                      | `—`     | —           |
| `events?`  | `Record<string, (...args: unknown[]) => void>`    | `—`     | —           |
| `slots?`   | `Record<string, (...args: unknown[]) => unknown>` | `—`     | —           |
| `onClose?` | `(() => void) \| undefined`                       | `—`     | —           |

#### `ImperativeController`

| Field     | Type                                           | Default | Description |
| --------- | ---------------------------------------------- | ------- | ----------- |
| `show`    | `(options?: ShowImperativeOptions<P>) => void` | `—`     | —           |
| `mounted` | `boolean`                                      | `—`     | —           |
| `visible` | `boolean`                                      | `—`     | —           |

#### `ZLayer`

```ts
keyof typeof Z_LAYER_BASE
```
