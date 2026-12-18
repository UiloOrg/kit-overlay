<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/uilo-kit-lockup-dark.svg" />
    <img src="./assets/uilo-kit-lockup.svg" alt="Uilo Kit" width="168" />
  </picture>
</p>

# 浮层基座 @uilo/kit-overlay

[English](https://github.com/UiloOrg/kit-overlay/blob/main/README.md) | 简体中文

> 自动生成，请修改包内 `content/zh-CN.md` 后运行 `pnpm docs:gen`。

命令式组件调用与浮层基础能力。

- 分类：函数
- 起始版本：0.1.3
- 仓库：[UiloOrg/kit-overlay](https://github.com/UiloOrg/kit-overlay)
- 文档：[uiloorg.github.io/kit/zh-CN/components/kit-overlay](https://uiloorg.github.io/kit/zh-CN/components/kit-overlay)

## 安装

```bash
pnpm add @uilo/kit-overlay
```

## 示例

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
      <UButton variant="secondary" @click="open = !open">打开浮层</UButton>
    </span>
    <div v-if="open" ref="panel" class="overlay-demo__panel" :style="style">
      <strong class="overlay-demo__title">浮层基座</strong>
      <p class="overlay-demo__text">
        由 useAnchorStyle 计算 fixed 定位，useDismiss 处理外部点击与 Esc 关闭。
      </p>
      <UButton size="sm" @click="open = false">关闭</UButton>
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

- `useAnchorStyle(trigger, placement, options)`：按触发元素计算 fixed 定位；未指定对齐时按起始端对齐，保持旧版行为。
- `useAnchorLayout(trigger, placement, options)`：返回定位样式、实际方向、对齐方式与箭头偏移；支持 `top-start` 等组合、`flip: 'space'` 按空间比较翻转，以及 `arrow` 偏移计算。
- `useDismiss({ active, onDismiss, ignore, outside, escape, event })`：点击外部与 Esc 关闭，回调附带 `outside` / `escape` 原因；可分别关闭两种触发并切换监听事件，SSR 安全。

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

## API

### 函数

#### `setDefaultOverlayContainer`

```ts
setDefaultOverlayContainer(target: OverlayTarget): void
```

修改全局默认挂载点：

- 传元素 / 选择器：用户自行把这个元素放进文档流，浮层容器直接挂到它下面；
- 传 null：恢复 body 下的自动根节点。

| 参数     | 类型            | 默认值 | 说明 |
| -------- | --------------- | ------ | ---- |
| `target` | `OverlayTarget` | —      | —    |

**返回值**：`void`

#### `getDefaultOverlayContainer`

```ts
getDefaultOverlayContainer(): OverlayTarget
```

读取全局默认挂载点。

**返回值**：`OverlayTarget`

#### `resolveOverlayContainer`

```ts
resolveOverlayContainer(kind: string, target?: OverlayTarget): HTMLElement | string
```

解析挂载位置：单次 target 优先，其次全局挂载点下的类型容器。
自动模式 DOM：`<div class="uilo-overlay-root"><div class="uilo-overlay-container uilo-overlay-container--dialog" data-uilo-overlay="dialog"><div class="u-dialog">…</div></div></div>`。
SSR 下返回 'body'，由 Teleport 自行处理。

| 参数      | 类型            | 默认值 | 说明 |
| --------- | --------------- | ------ | ---- |
| `kind`    | `string`        | —      | —    |
| `target?` | `OverlayTarget` | —      | —    |

**返回值**：`HTMLElement | string`

#### `useOverlayContainer`

```ts
useOverlayContainer(kind: string, target?: MaybeRefOrGetter<OverlayTarget>): ComputedRef<HTMLElement | string>
```

响应式挂载目标：容器被回收后重新解析，保证 Teleport 始终指向已挂载的容器。

| 参数      | 类型                              | 默认值 | 说明 |
| --------- | --------------------------------- | ------ | ---- |
| `kind`    | `string`                          | —      | —    |
| `target?` | `MaybeRefOrGetter<OverlayTarget>` | —      | —    |

**返回值**：`ComputedRef<HTMLElement | string>`

#### `getOverlayContainer`

```ts
getOverlayContainer(kind: string, target?: OverlayTarget): HTMLElement | null
```

获取指定类型的 overlay 容器（懒创建）；SSR 下返回 null。

| 参数      | 类型            | 默认值 | 说明 |
| --------- | --------------- | ------ | ---- |
| `kind`    | `string`        | —      | —    |
| `target?` | `OverlayTarget` | —      | —    |

**返回值**：`HTMLElement | null`

#### `releaseOverlayContainer`

```ts
releaseOverlayContainer(kind: string): void
```

手动释放指定类型的容器；自动根为空时一并移除。

| 参数   | 类型     | 默认值 | 说明 |
| ------ | -------- | ------ | ---- |
| `kind` | `string` | —      | —    |

**返回值**：`void`

#### `getOverlayRoot`

```ts
getOverlayRoot(): HTMLElement | null
```

获取当前挂载根（自动根或用户提供的元素）；SSR 下返回 null。

**返回值**：`HTMLElement | null`

### 类型定义

#### `OverlayTarget`

浮层挂载目标：元素、选择器或 null（默认 overlay 容器）。

```ts
HTMLElement | string | null | undefined;
```
