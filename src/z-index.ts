import { Z_LAYER_BASE, Z_LAYER_SIZE } from '@uilo/kit-tokens';
import {
  getCurrentScope,
  onScopeDispose,
  readonly,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue';

export { Z_LAYER_BASE, Z_LAYER_SIZE };

/** 四层层级；同层内按 1 递增，溢出到下一段前需显式处理。 */
export type ZLayer = keyof typeof Z_LAYER_BASE;

/** 各层结束值（含）；实际分配会优先使用运行时 token 值。 */
export const Z_LAYER_MAX = {
  base: Z_LAYER_BASE.base + Z_LAYER_SIZE - 1,
  floating: Z_LAYER_BASE.floating + Z_LAYER_SIZE - 1,
  modal: Z_LAYER_BASE.modal + Z_LAYER_SIZE - 1,
  feedback: Z_LAYER_BASE.feedback + Z_LAYER_SIZE - 1,
} as const;

const allocated: Record<ZLayer, Set<number>> = {
  base: new Set(),
  floating: new Set(),
  modal: new Set(),
  feedback: new Set(),
};

/** 读取运行时 token；未加载样式或非浏览器环境返回 undefined，由生成常量兜底。 */
const readCssInteger = (property: string): number | undefined => {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return undefined;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(property);
  const value = Number.parseInt(raw, 10);
  return Number.isInteger(value) ? value : undefined;
};

const resolveLayerBase = (layer: ZLayer): number =>
  readCssInteger(`--uilo-z-${layer}`) ?? Z_LAYER_BASE[layer];

const resolveLayerSize = (): number => readCssInteger('--uilo-z-layer-size') ?? Z_LAYER_SIZE;

/** 在当前层内取一个未占用的 z-index；同层从层起始值开始按 1 递增。 */
export const acquireZIndex = (layer: ZLayer): number => {
  const values = allocated[layer];
  const base = resolveLayerBase(layer);
  const max = base + resolveLayerSize() - 1;
  let value = base;
  while (values.has(value) && value <= max) value += 1;
  if (value > max) {
    throw new Error(`z-index 层 ${layer} 已耗尽：${base}-${max}`);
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
