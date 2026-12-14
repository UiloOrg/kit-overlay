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

#### `useAnchorLayout`

```ts
useAnchorLayout(trigger: Ref<HTMLElement | null>, placement: MaybeRefOrGetter<AnchorPlacement>, options?: AnchorOptions): ComputedRef<AnchorLayout>
```

计算 Teleport 浮层的 fixed 定位、实际方向与箭头偏移。

| 参数        | 类型                                | 默认值 | 说明 |
| ----------- | ----------------------------------- | ------ | ---- |
| `trigger`   | `Ref<HTMLElement \| null>`          | —      | —    |
| `placement` | `MaybeRefOrGetter<AnchorPlacement>` | —      | —    |
| `options?`  | `AnchorOptions`                     | `{}`   | —    |

**返回值**：`ComputedRef<AnchorLayout>`

#### `useAnchorStyle`

```ts
useAnchorStyle(trigger: Ref<HTMLElement | null>, placement: MaybeRefOrGetter<Placement>, options?: AnchorOptions): ComputedRef<Record<string, string>>
```

计算 Teleport 浮层的 fixed 定位（兼容旧版：未指定对齐时按起始端对齐）。

| 参数        | 类型                          | 默认值 | 说明 |
| ----------- | ----------------------------- | ------ | ---- |
| `trigger`   | `Ref<HTMLElement \| null>`    | —      | —    |
| `placement` | `MaybeRefOrGetter<Placement>` | —      | —    |
| `options?`  | `AnchorOptions`               | `{}`   | —    |

**返回值**：`ComputedRef<Record<string, string>>`

#### `useDismiss`

```ts
useDismiss(options: DismissOptions): void
```

点击外部与 Esc 关闭浮层，SSR 安全。

| 参数      | 类型             | 默认值 | 说明 |
| --------- | ---------------- | ------ | ---- |
| `options` | `DismissOptions` | —      | —    |

**返回值**：`void`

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

#### `createImperative`

```ts
createImperative<P extends object>(options: OpenImperativeOptions<P>): ImperativeController<P>
```

创建可复用的命令式浮层控制器：
实例只挂载一次，`show` 重置默认值并重新绑事件，`close` 等待离场后按配置销毁。

| 参数      | 类型                       | 默认值 | 说明 |
| --------- | -------------------------- | ------ | ---- |
| `options` | `OpenImperativeOptions<P>` | —      | —    |

**返回值**：`ImperativeController<P>`

#### `openImperative`

```ts
openImperative<P extends object>(options: OpenImperativeOptions<P>): ImperativeHandle<P>
```

命令式打开任意组件，默认挂到 body；组件请求关闭后等待 `closed` 离场事件
（默认兜底 350ms）再卸载。浮层容器由调用方通过 `container` 指定。

| 参数      | 类型                       | 默认值 | 说明 |
| --------- | -------------------------- | ------ | ---- |
| `options` | `OpenImperativeOptions<P>` | —      | —    |

**返回值**：`ImperativeHandle<P>`

#### `lockBodyScroll`

```ts
lockBodyScroll(): (() => void)
```

锁定页面滚动；返回释放函数，支持嵌套浮层计数。

**返回值**：`(() => void)`

#### `useScrollLock`

```ts
useScrollLock(active: MaybeRefOrGetter<boolean>): void
```

浮层打开时锁定页面滚动。

| 参数     | 类型                        | 默认值 | 说明 |
| -------- | --------------------------- | ------ | ---- |
| `active` | `MaybeRefOrGetter<boolean>` | —      | —    |

**返回值**：`void`

#### `acquireZIndex`

```ts
acquireZIndex(layer: ZLayer): number
```

在当前层内取一个未占用的 z-index；同层从层起始值开始按 1 递增。

| 参数    | 类型     | 默认值 | 说明 |
| ------- | -------- | ------ | ---- |
| `layer` | `ZLayer` | —      | —    |

**返回值**：`number`

#### `releaseZIndex`

```ts
releaseZIndex(layer: ZLayer, value: number): void
```

释放由 `acquireZIndex` 取得的层级值。

| 参数    | 类型     | 默认值 | 说明 |
| ------- | -------- | ------ | ---- |
| `layer` | `ZLayer` | —      | —    |
| `value` | `number` | —      | —    |

**返回值**：`void`

#### `resetZIndex`

```ts
resetZIndex(): void
```

清空管理器状态，仅用于测试与热重载。

**返回值**：`void`

#### `useZIndex`

```ts
useZIndex(layer: ZLayer, active?: MaybeRefOrGetter<boolean>)
```

组件用层级：激活时占用，失活或卸载时释放。
返回 `undefined` 表示当前无需层级。

| 参数      | 类型                        | 默认值 | 说明 |
| --------- | --------------------------- | ------ | ---- |
| `layer`   | `ZLayer`                    | —      | —    |
| `active?` | `MaybeRefOrGetter<boolean>` | `true` | —    |

**返回值**：`void`

### 变量

| 变量          | 类型      | 值  | 说明                                                  |
| ------------- | --------- | --- | ----------------------------------------------------- |
| `Z_LAYER_MAX` | `unknown` | —   | 各层结束值（含）；实际分配会优先使用运行时 token 值。 |

### 类型定义

#### `AnchorSide`

浮层相对触发元素的方向。

```ts
'top' | 'bottom' | 'left' | 'right';
```

#### `Placement`

旧版方向类型，保留以兼容既有调用。

```ts
AnchorSide;
```

#### `AnchorAlign`

沿主轴的对齐方式。

```ts
'start' | 'center' | 'end';
```

#### `AnchorPlacement`

方向与对齐的组合，如 `top`、`bottom-start`。

```ts
AnchorSide | `${AnchorSide}-${AnchorAlign}`;
```

#### `AnchorFlip`

空间不足时的翻转策略：按是否溢出，或按两侧空间大小。

```ts
'overflow' | 'space';
```

#### `AnchorOptions`

| 字段               | 类型                                     | 默认值 | 说明                                     |
| ------------------ | ---------------------------------------- | ------ | ---------------------------------------- |
| `offset?`          | `MaybeRefOrGetter<number>`               | `—`    | 与触发元素的间距。                       |
| `version?`         | `Ref<number>`                            | `—`    | 打开状态版本号；变化时重新计算坐标。     |
| `panelSize?`       | `Ref<{ width: number; height: number }>` | `—`    | 浮层尺寸；用于视口边缘翻转与偏移。       |
| `adaptive?`        | `MaybeRefOrGetter<boolean>`              | `—`    | 是否允许自动翻转，默认 true。            |
| `viewportPadding?` | `MaybeRefOrGetter<number>`               | `—`    | 与视口边缘的最小间距，默认 8。           |
| `flip?`            | `MaybeRefOrGetter<AnchorFlip>`           | `—`    | 翻转策略，默认 `overflow`。              |
| `arrow?`           | `MaybeRefOrGetter<boolean>`              | `—`    | 是否计算箭头在主轴上相对浮层边缘的偏移。 |

#### `AnchorLayout`

| 字段    | 类型                     | 默认值 | 说明                                     |
| ------- | ------------------------ | ------ | ---------------------------------------- |
| `style` | `Record<string, string>` | `—`    | fixed 定位样式。                         |
| `side`  | `AnchorSide`             | `—`    | 实际使用的方向（可能已翻转）。           |
| `align` | `AnchorAlign`            | `—`    | 实际使用的对齐方式。                     |
| `arrow` | `string \| undefined`    | `—`    | 箭头主轴偏移，未启用箭头时为 undefined。 |

#### `DismissReason`

关闭来源。

```ts
'outside' | 'escape';
```

#### `DismissOptions`

| 字段        | 类型                                             | 默认值 | 说明                                 |
| ----------- | ------------------------------------------------ | ------ | ------------------------------------ |
| `active`    | `MaybeRefOrGetter<boolean>`                      | `—`    | 是否启用。                           |
| `onDismiss` | `(reason: DismissReason) => void`                | `—`    | 关闭回调，附带关闭来源。             |
| `ignore?`   | `Ref<HTMLElement \| null>[]`                     | `—`    | 点击这些元素内部不关闭。             |
| `outside?`  | `MaybeRefOrGetter<boolean>`                      | `—`    | 是否响应外部点击，默认 true。        |
| `escape?`   | `MaybeRefOrGetter<boolean>`                      | `—`    | 是否响应 Esc，默认 true。            |
| `event?`    | `MaybeRefOrGetter<'mousedown' \| 'pointerdown'>` | `—`    | 外部点击监听事件，默认 `mousedown`。 |

#### `OverlayTarget`

浮层挂载目标：元素、选择器或 null（默认 overlay 容器）。

```ts
HTMLElement | string | null | undefined;
```

#### `ImperativeHandle`

命令式组件控制句柄。

| 字段      | 类型                          | 默认值 | 说明                                 |
| --------- | ----------------------------- | ------ | ------------------------------------ |
| `root`    | `HTMLElement \| null`         | `—`    | 挂载根元素。                         |
| `update`  | `(props: Partial<P>) => void` | `—`    | 更新组件 props。                     |
| `close`   | `() => void`                  | `—`    | 请求关闭；离场动画结束后按配置销毁。 |
| `destroy` | `() => void`                  | `—`    | 立即卸载并移除 DOM。                 |

#### `ImperativeContainer`

命令式组件挂载容器；默认挂到 body。

```ts
HTMLElement | string | null | undefined;
```

#### `OpenImperativeOptions`

| 字段              | 类型                                                           | 默认值 | 说明                                                         |
| ----------------- | -------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| `component`       | `Component`                                                    | `—`    | 要渲染的组件。                                               |
| `props?`          | `P \| undefined`                                               | `—`    | 组件 props。                                                 |
| `events?`         | `Record<string, (...args: unknown[]) => void> \| undefined`    | `—`    | 组件事件，键名不带 `on`，如 `{ close: fn }`。                |
| `slots?`          | `Record<string, (...args: unknown[]) => unknown> \| undefined` | `—`    | 组件插槽。                                                   |
| `container?`      | `ImperativeContainer`                                          | `—`    | 挂载容器；默认 body。                                        |
| `onClose?`        | `(() => void) \| undefined`                                    | `—`    | 关闭动画结束后的回调。                                       |
| `dischargeEvent?` | `string \| null \| undefined`                                  | `—`    | 离场事件名；`null` 表示不等待动画，直接卸载。默认 `closed`。 |
| `closeTimeout?`   | `number \| undefined`                                          | `—`    | 离场事件未触发时的兜底毫秒数，默认 350。                     |
| `destroyOnClose?` | `boolean \| undefined`                                         | `—`    | 关闭后是否销毁实例，默认 true；为 false 时保留实例供复用。   |
| `openKey?`        | `string \| undefined`                                          | `—`    | 组件 v-model 的 prop 名，默认 `open`。                       |

#### `ShowImperativeOptions`

| 字段       | 类型                                              | 默认值 | 说明 |
| ---------- | ------------------------------------------------- | ------ | ---- |
| `props?`   | `Partial<P>`                                      | `—`    | —    |
| `events?`  | `Record<string, (...args: unknown[]) => void>`    | `—`    | —    |
| `slots?`   | `Record<string, (...args: unknown[]) => unknown>` | `—`    | —    |
| `onClose?` | `(() => void) \| undefined`                       | `—`    | —    |

#### `ImperativeController`

| 字段      | 类型                                           | 默认值 | 说明                                      |
| --------- | ---------------------------------------------- | ------ | ----------------------------------------- |
| `show`    | `(options?: ShowImperativeOptions<P>) => void` | `—`    | 挂载并打开；已挂载时只更新 props 与事件。 |
| `mounted` | `boolean`                                      | `—`    | 当前是否挂载。                            |
| `visible` | `boolean`                                      | `—`    | 当前是否打开。                            |

#### `ZLayer`

四层层级；同层内按 1 递增，溢出到下一段前需显式处理。

```ts
keyof typeof Z_LAYER_BASE
```
