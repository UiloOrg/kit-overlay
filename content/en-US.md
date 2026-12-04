Overlay positioning and close behavior.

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
