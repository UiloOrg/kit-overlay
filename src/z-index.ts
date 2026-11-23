import {
  getCurrentScope,
  onScopeDispose,
  readonly,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue';

/** 四层层级；同层内按 1 递增，溢出到下一段前需显式处理。 */
export type ZLayer = 'base' | 'floating' | 'modal' | 'feedback';

/** 各层起始值，与 `--uilo-z-*` token 保持一致。 */
export const Z_LAYER_BASE = {
  base: 1000,
  floating: 2000,
  modal: 3000,
  feedback: 4000,
} as const;

/** 各层结束值（含）。 */
export const Z_LAYER_MAX = {
  base: 1999,
  floating: 2999,
  modal: 3999,
  feedback: 4999,
} as const;

const allocated: Record<ZLayer, Set<number>> = {
  base: new Set(),
  floating: new Set(),
  modal: new Set(),
  feedback: new Set(),
};

/** 在当前层内取一个未占用的 z-index；同层从层起始值开始按 1 递增。 */
export const acquireZIndex = (layer: ZLayer): number => {
  const values = allocated[layer];
  let value = Z_LAYER_BASE[layer];
  while (values.has(value) && value <= Z_LAYER_MAX[layer]) value += 1;
  if (value > Z_LAYER_MAX[layer]) {
    throw new Error(`z-index 层 ${layer} 已耗尽：${Z_LAYER_BASE[layer]}-${Z_LAYER_MAX[layer]}`);
  }
  values.add(value);
  return value;
};

/** 释放由 `acquireZIndex` 取得的层级值。 */
export const releaseZIndex = (layer: ZLayer, value: number): void => {
  allocated[layer].delete(value);
};

/** 清空管理器状态，仅用于测试与热重载。 */
export const resetZIndex = (): void => {
  for (const values of Object.values(allocated)) values.clear();
};

/**
 * 组件用层级：激活时占用，失活或卸载时释放。
 * 返回 `undefined` 表示当前无需层级。
 */
export const useZIndex = (layer: ZLayer, active: MaybeRefOrGetter<boolean> = true) => {
  const value = ref<number | undefined>();
  const sync = (on: boolean): void => {
    if (on && value.value === undefined) {
      value.value = acquireZIndex(layer);
    } else if (!on && value.value !== undefined) {
      releaseZIndex(layer, value.value);
      value.value = undefined;
    }
  };
  watch(() => toValue(active), sync, { immediate: true });
  if (getCurrentScope()) {
    onScopeDispose(() => {
      if (value.value !== undefined) releaseZIndex(layer, value.value);
      value.value = undefined;
    });
  }
  return readonly(value);
};
