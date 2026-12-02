# Overlay base @uilo/kit-overlay

English | [简体中文](https://github.com/UiloOrg/kit-overlay/blob/main/README.zh-CN.md)

> Auto-generated. Edit `content/zh-CN.md` in this package, then run `pnpm docs:gen`.

Overlay positioning and close behavior.

- Category：Foundations
- Since：0.1.1
- Repository：[UiloOrg/kit-overlay](https://github.com/UiloOrg/kit-overlay)
- Documentation：[uilo.dev/components/kit-overlay](https://uilo.dev/components/kit-overlay)

## Install

```bash
pnpm add @uilo/kit-overlay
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

- `useAnchorStyle(trigger, placement)`: computes fixed positioning from the trigger element.
- `useDismiss({ active, onDismiss, ignore })`: closes on outside click and Esc; SSR-safe.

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

#### `useAnchorStyle`

```ts
useAnchorStyle(trigger: Ref<HTMLElement | null>, placement: Ref<Placement>, options?: AnchorOptions): ComputedRef<Record<string, string>>
```

| Parameter   | Type                       | Default | Description |
| ----------- | -------------------------- | ------- | ----------- |
| `trigger`   | `Ref<HTMLElement \| null>` | —       | —           |
| `placement` | `Ref<Placement>`           | —       | —           |
| `options?`  | `AnchorOptions`            | `{}`    | —           |

**Returns**：`ComputedRef<Record<string, string>>`

#### `useDismiss`

```ts
useDismiss({ active, onDismiss, ignore = [] }: DismissOptions): void
```

| Parameter                            | Type             | Default | Description |
| ------------------------------------ | ---------------- | ------- | ----------- |
| `{ active, onDismiss, ignore = [] }` | `DismissOptions` | —       | —           |

**Returns**：`void`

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

| Variable       | Type      | Value | Description |
| -------------- | --------- | ----- | ----------- |
| `Z_LAYER_BASE` | `unknown` | —     | —           |
| `Z_LAYER_MAX`  | `unknown` | —     | —           |

### Type definitions

#### `OverlayTarget`

Overlay target: element, selector, or null for the default overlay container.

```ts
HTMLElement | string | null | undefined;
```

#### `Placement`

```ts
'top' | 'bottom' | 'left' | 'right';
```

#### `AnchorOptions`

| Field              | Type                                     | Default | Description |
| ------------------ | ---------------------------------------- | ------- | ----------- |
| `offset?`          | `number`                                 | `—`     | —           |
| `version?`         | `Ref<number>`                            | `—`     | —           |
| `panelSize?`       | `Ref<{ width: number; height: number }>` | `—`     | —           |
| `adaptive?`        | `MaybeRefOrGetter<boolean>`              | `—`     | —           |
| `viewportPadding?` | `number`                                 | `—`     | —           |

#### `DismissOptions`

| Field       | Type                         | Default | Description |
| ----------- | ---------------------------- | ------- | ----------- |
| `active`    | `Ref<boolean>`               | `—`     | —           |
| `onDismiss` | `() => void`                 | `—`     | —           |
| `ignore?`   | `Ref<HTMLElement \| null>[]` | `—`     | —           |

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
'base' | 'floating' | 'modal' | 'feedback';
```
