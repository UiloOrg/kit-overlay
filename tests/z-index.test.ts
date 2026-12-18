import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  acquireZIndex,
  releaseZIndex,
  resetZIndex,
  useZIndex,
  Z_LAYER_BASE,
  Z_LAYER_MAX,
  Z_LAYER_SIZE,
} from '../src/z-index';

const stubZTokens = (values: Record<string, string> = {}) => {
  vi.stubGlobal('getComputedStyle', () => ({
    getPropertyValue: (name: string) => values[name] ?? '',
  }));
};

describe('z-index manager', () => {
  beforeEach(resetZIndex);
  afterEach(() => vi.unstubAllGlobals());

  it('按层起始值递增，释放后可复用', () => {
    stubZTokens();
    expect(acquireZIndex('base')).toBe(1000);
    expect(acquireZIndex('base')).toBe(1001);
    expect(acquireZIndex('floating')).toBe(2000);
    expect(acquireZIndex('modal')).toBe(3000);
    expect(acquireZIndex('feedback')).toBe(4000);
    expect(acquireZIndex('feedback')).toBe(4001);
    releaseZIndex('base', 1000);
    expect(acquireZIndex('base')).toBe(1000);
  });

  it('优先使用运行时 token 覆盖的基数', () => {
    stubZTokens({ '--uilo-z-modal': '5000' });
    expect(acquireZIndex('modal')).toBe(5000);
    expect(acquireZIndex('modal')).toBe(5001);
  });

  it('优先使用运行时 token 覆盖的层宽', () => {
    stubZTokens({ '--uilo-z-modal': '3000', '--uilo-z-layer-size': '2' });
    expect(acquireZIndex('modal')).toBe(3000);
    expect(acquireZIndex('modal')).toBe(3001);
    expect(() => acquireZIndex('modal')).toThrow('已耗尽');
  });

  it('token 缺失时回退到生成常量', () => {
    stubZTokens();
    expect(Z_LAYER_BASE.modal).toBe(3000);
    expect(Z_LAYER_SIZE).toBe(1000);
    expect(acquireZIndex('modal')).toBe(3000);
  });

  it('不会跨出本层范围', () => {
    stubZTokens();
    for (let value = Z_LAYER_BASE.base; value <= Z_LAYER_MAX.base; value += 1) {
      acquireZIndex('base');
    }
    expect(() => acquireZIndex('base')).toThrow('已耗尽');
  });

  it('useZIndex 在作用域销毁时释放', () => {
    stubZTokens();
    const scope = effectScope();
    const value = scope.run(() => useZIndex('modal'))!;
    expect(value.value).toBe(3000);
    scope.stop();
    expect(acquireZIndex('modal')).toBe(3000);
  });

  it('useZIndex 随 active 切换释放并重新分配层级', async () => {
    stubZTokens();
    const scope = effectScope();
    const active = ref(true);
    const value = scope.run(() => useZIndex('floating', active))!;
    expect(value.value).toBe(2000);

    active.value = false;
    await nextTick();
    expect(value.value).toBeUndefined();
    expect(acquireZIndex('floating')).toBe(2000);

    active.value = true;
    await nextTick();
    expect(value.value).toBe(2001);
    scope.stop();
  });
});
