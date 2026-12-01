import { beforeEach, describe, expect, it } from 'vitest';
import { effectScope } from 'vue';

import {
  getDefaultOverlayContainer,
  getOverlayContainer,
  getOverlayRoot,
  releaseOverlayContainer,
  resolveOverlayContainer,
  setDefaultOverlayContainer,
  useOverlayContainer,
} from '../src';

beforeEach(() => {
  setDefaultOverlayContainer(null);
  document.body.innerHTML = '';
});

describe('overlay 容器', () => {
  it('body 下只创建一个固定的 overlay 根节点', () => {
    getOverlayContainer('dialog');
    getOverlayContainer('toast');
    const roots = document.body.querySelectorAll('.uilo-overlay-root');
    expect(roots).toHaveLength(1);
    expect(roots[0]?.parentElement).toBe(document.body);
  });

  it('类型容器挂在根节点内部', () => {
    const container = getOverlayContainer('dialog');
    expect(container?.className).toBe('uilo-overlay-container uilo-overlay-container--dialog');
    expect(container?.parentElement).toBe(getOverlayRoot());
    expect(container?.dataset.uiloOverlay).toBe('dialog');
  });

  it('同一类型复用容器，不同类型分开', () => {
    expect(getOverlayContainer('dialog')).toBe(getOverlayContainer('dialog'));
    expect(getOverlayContainer('dialog')).not.toBe(getOverlayContainer('toast'));
    expect(getOverlayRoot()?.querySelectorAll('.uilo-overlay-container')).toHaveLength(2);
  });

  it('修改全局默认位置时根节点整体移动', () => {
    const target = document.createElement('div');
    target.id = 'app-root';
    document.body.appendChild(target);
    getOverlayContainer('dialog');
    setDefaultOverlayContainer('#app-root');
    expect(getDefaultOverlayContainer()).toBe('#app-root');
    expect(getOverlayRoot()).toBe(target);
  });

  it('单次挂载位置直接使用目标元素', () => {
    const target = document.createElement('div');
    document.body.appendChild(target);
    expect(resolveOverlayContainer('popover', target)).toBe(target);
  });

  it('浮层清空后自动移除容器与根节点', async () => {
    const container = getOverlayContainer('dialog') as HTMLElement;
    const child = document.createElement('div');
    container.appendChild(child);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(container.isConnected).toBe(true);

    child.remove();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(container.isConnected).toBe(false);
    expect(document.querySelector('.uilo-overlay-root')).toBeNull();
  });

  it('容器回收后 useOverlayContainer 重新解析出已挂载的新容器', async () => {
    const scope = effectScope();
    const to = scope.run(() => useOverlayContainer('dialog'))!;
    const first = to.value as HTMLElement;
    expect(first.isConnected).toBe(true);

    const child = document.createElement('div');
    first.appendChild(child);
    await new Promise((resolve) => setTimeout(resolve, 20));
    child.remove();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(first.isConnected).toBe(false);

    const second = to.value as HTMLElement;
    expect(second).not.toBe(first);
    expect(second.isConnected).toBe(true);
    scope.stop();
  });

  it('显式释放后再次使用会重新创建根与容器', () => {
    const first = getOverlayContainer('dialog') as HTMLElement;
    releaseOverlayContainer('dialog');
    expect(first.isConnected).toBe(false);
    expect(document.querySelector('.uilo-overlay-root')).toBeNull();

    const second = getOverlayContainer('dialog') as HTMLElement;
    expect(second).not.toBe(first);
    expect(second.parentElement).toBe(getOverlayRoot());
  });

  it('目标不存在时回退到根节点下的类型容器', () => {
    setDefaultOverlayContainer('#missing');
    const container = getOverlayContainer('tooltip');
    expect(container?.parentElement).toBe(getOverlayRoot());
    expect(container?.className).toContain('uilo-overlay-container--tooltip');
  });
});
