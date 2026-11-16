# @uilo/kit-overlay

浮层定位与关闭行为。

## 安装

```bash
pnpm add @uilo/kit-overlay
```

## 使用

```ts
import { openOverlay } from '@uilo/kit-overlay';

const handle = openOverlay({ component: Dialog, props: { open: true } });
handle.close();
```

## 容器

默认在 `document.body` 下按类型创建容器，同类复用：

```html
<div class="uilo-overlay-root" data-uilo-overlay-root>
  <div class="uilo-overlay-container uilo-overlay-container--dialog" data-uilo-overlay="dialog">
    <div class="u-dialog">…</div>
  </div>
</div>
```

- 浮层全部关闭后，空容器与根节点自动移除。
- `setDefaultOverlayContainer(target)`：修改全局默认挂载位置；`null` 恢复默认。
- `resolveOverlayContainer(kind, target?)`：单次指定挂载位置，优先于全局默认。
- `getOverlayContainer(kind, target?)`：直接取容器元素（SSR 返回 `null`）。

## 行为

- `useAnchorStyle(trigger, placement)`：按触发元素计算 fixed 定位。
- `useDismiss({ active, onDismiss, ignore })`：点击外部与 Esc 关闭，SSR 安全。

## 命令式

```ts
import { openOverlay } from '@uilo/kit-overlay';

const handle = openOverlay({
  component: MyPanel,
  kind: 'popover',
  appendTo: '#overlay-root', // 单次挂载点，优先于全局
  props: { open: true },
  events: { close: () => handle.close() },
  slots: { default: () => '内容' },
  onClose: () => {},
});

handle.update({ open: true });
handle.close();
```

`events` 的键不带 `on`；`slots` 原样传给组件。
