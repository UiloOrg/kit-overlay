import { effectScope } from 'vue';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  acquireZIndex,
  releaseZIndex,
  resetZIndex,
  useZIndex,
  Z_LAYER_BASE,
  Z_LAYER_MAX,
} from '../src/z-index';

describe('z-index manager', () => {
  beforeEach(resetZIndex);

  it('按层起始值递增，释放后可复用', () => {
    expect(acquireZIndex('base')).toBe(1000);
    expect(acquireZIndex('base')).toBe(1001);
    expect(acquireZIndex('floating')).toBe(2000);
    expect(acquireZIndex('modal')).toBe(3000);
    expect(acquireZIndex('feedback')).toBe(4000);
    expect(acquireZIndex('feedback')).toBe(4001);
    releaseZIndex('base', 1000);
    expect(acquireZIndex('base')).toBe(1000);
  });

  it('不会跨出本层范围', () => {
    for (let value = Z_LAYER_BASE.base; value <= Z_LAYER_MAX.base; value += 1) {
      acquireZIndex('base');
    }
    expect(() => acquireZIndex('base')).toThrow('已耗尽');
  });

  it('useZIndex 在作用域销毁时释放', () => {
    const scope = effectScope();
    const value = scope.run(() => useZIndex('modal'))!;
    expect(value.value).toBe(3000);
    scope.stop();
    expect(acquireZIndex('modal')).toBe(3000);
  });
});
