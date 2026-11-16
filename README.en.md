# @uilo/kit-overlay

Overlay positioning and close behavior.

## Install

```bash
pnpm add @uilo/kit-overlay
```

## Usage

```ts
import { openOverlay } from '@uilo/kit-overlay';

const handle = openOverlay({ component: Dialog, props: { open: true } });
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

- Empty containers and the root node are removed after all overlays close.
- `setDefaultOverlayContainer(target)` changes the global default mount point; `null` restores it.
- `resolveOverlayContainer(kind, target?)` sets the mount point for one call, taking precedence over the global default.
- `getOverlayContainer(kind, target?)` returns the container element (`null` during SSR).
