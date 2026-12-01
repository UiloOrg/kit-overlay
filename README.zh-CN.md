# @uilo/kit-overlay

[English](https://github.com/UiloOrg/kit-overlay/blob/main/README.md) | 简体中文

命令式组件调用与浮层基础能力。

- 文档：[uilo.dev/zh-CN/components/kit-overlay](https://uilo.dev/zh-CN/components/kit-overlay)

## 安装

```bash
pnpm add @uilo/kit-overlay
```

## 使用

```ts
import { openImperative } from '@uilo/kit-overlay';

const handle = openImperative({ component: Dialog, props: { open: true } });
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

- 浮层全部关闭后，空容器与根节点自动移除；再次打开时重新创建并挂载。
- `releaseOverlayContainer(kind)`：手动回收指定类型的容器。
- `setDefaultOverlayContainer(target)`：修改全局默认挂载位置；`null` 恢复默认。
- `resolveOverlayContainer(kind, target?)`：单次指定挂载位置，优先于全局默认。
- `useOverlayContainer(kind, target?)`：响应式挂载目标，容器回收后会重新解析；Teleport 使用。
- `getOverlayContainer(kind, target?)`：直接取容器元素（SSR 返回 `null`）。

## 行为

- `useAnchorStyle(trigger, placement)`：按触发元素计算 fixed 定位。
- `useDismiss({ active, onDismiss, ignore })`：点击外部与 Esc 关闭，SSR 安全。

## 命令式

```ts
import { openImperative } from '@uilo/kit-overlay';

const handle = openImperative({
  component: MyPanel,
  container: '#overlay-root', // 不传时挂到 body
  props: { open: true },
  events: { close: () => handle.close() },
  slots: { default: () => '内容' },
  onClose: () => {},
});

handle.update({ open: true });
handle.close();
```

`events` 的键不带 `on`；`slots` 原样传给组件。浮层容器可用 `resolveOverlayContainer(kind, target)` 取得后传给 `container`。

## 层级管理

四层：`1000` 页面固定、`2000` 非模态浮层、`3000` 模态（遮罩+面板同层）、`4000` 全局反馈；同层按 1 递增。

```ts
import { acquireZIndex, releaseZIndex, useZIndex } from '@uilo/kit-overlay';

const z = acquireZIndex('modal'); // 3000、3001…
releaseZIndex('modal', z);

// 组件内：激活时占用，失活或卸载时释放
const zIndex = useZIndex(
  'modal',
  computed(() => open.value),
);
const toastZ = useZIndex(
  'feedback',
  computed(() => open.value),
);
```

- `acquireZIndex(layer)` / `releaseZIndex(layer, value)`：命令式占用与释放。
- `useZIndex(layer, active?)`：返回只读 `Ref<number | undefined>`，自动跟随 `active`。
- 模态的遮罩与面板必须同层：遮罩在实例内 `0`，面板 `1`；后开实例整体 `+1`。
