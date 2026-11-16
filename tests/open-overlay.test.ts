import { defineComponent, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOverlay, openOverlay, type OverlayHandle } from '../src';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const Stub = defineComponent({
  props: {
    open: { type: Boolean, default: true },
    label: { type: String, default: '' },
  },
  emits: ['update:open', 'close', 'closed'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'stub' }, [
        h('span', { class: 'stub-label' }, props.label),
        h(
          'button',
          {
            class: 'stub-close',
            onClick: () => {
              emit('update:open', false);
              emit('closed');
            },
          },
          'close',
        ),
      ]);
  },
});

let handle: OverlayHandle<{ label: string }> | null = null;

afterEach(() => {
  handle?.destroy();
  handle = null;
  document.body.innerHTML = '';
});

describe('openOverlay', () => {
  it('挂载组件、更新 props 并在关闭后卸载', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    handle = openOverlay({
      component: Stub,
      props: { label: '一' },
      appendTo: target,
      closeTimeout: 0,
    });
    await nextTick();
    expect(target.querySelector('.stub-label')?.textContent).toBe('一');

    handle.update({ label: '二' });
    await nextTick();
    expect(target.querySelector('.stub-label')?.textContent).toBe('二');

    handle.close();
    await flush();
    expect(target.querySelector('.stub')).toBeNull();
  });

  it('组件关闭触发离场事件后卸载，且不递归调用用户处理器', async () => {
    const onUpdateOpen = vi.fn();
    const onClosed = vi.fn();
    handle = openOverlay({
      component: Stub,
      events: { 'update:open': onUpdateOpen, closed: onClosed },
      closeTimeout: 0,
    });
    await nextTick();

    (document.querySelector('.stub-close') as HTMLButtonElement).click();
    await flush();

    expect(onUpdateOpen).toHaveBeenCalledWith(false);
    expect(onClosed).toHaveBeenCalled();
    expect(document.querySelector('.stub')).toBeNull();
  });

  it('未收到离场事件时按兜底时间卸载', async () => {
    const StubWithoutClosed = defineComponent({
      props: { open: { type: Boolean, default: true } },
      emits: ['update:open'],
      setup(_, { emit }) {
        return () =>
          h('button', { class: 'stub-close', onClick: () => emit('update:open', false) }, 'close');
      },
    });
    handle = openOverlay({ component: StubWithoutClosed, closeTimeout: 0 });
    await nextTick();
    (document.querySelector('.stub-close') as HTMLButtonElement).click();
    await flush();
    expect(document.querySelector('.stub-close')).toBeNull();
  });

  it('销毁后重复 close 不报错', () => {
    handle = openOverlay({ component: Stub });
    handle.destroy();
    expect(() => handle?.close()).not.toThrow();
  });
});

describe('createOverlay 控制器', () => {
  it('复用实例并在每次 show 时重置 props 与事件', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const controller = createOverlay({
      component: Stub,
      destroyOnClose: false,
      closeTimeout: 0,
      props: { label: '默认' },
    });

    controller.show({ props: { label: '第一次' }, events: { closed: first } });
    await nextTick();
    expect(document.querySelector('.stub-label')?.textContent).toBe('第一次');

    controller.close();
    await flush();
    expect(controller.mounted).toBe(true);
    expect(controller.visible).toBe(false);

    controller.show({ props: { label: '第二次' }, events: { closed: second } });
    await nextTick();
    expect(document.querySelector('.stub-label')?.textContent).toBe('第二次');
    expect(first).not.toHaveBeenCalled();

    (document.querySelector('.stub-close') as HTMLButtonElement).click();
    await flush();
    expect(second).toHaveBeenCalled();
    controller.destroy();
  });
});

describe('lockBodyScroll', () => {
  it('嵌套锁计数器在最后一个释放时恢复', async () => {
    const { lockBodyScroll } = await import('../src');
    const releaseA = lockBodyScroll();
    expect(document.body.style.overflow).toBe('hidden');
    const releaseB = lockBodyScroll();
    releaseA();
    expect(document.body.style.overflow).toBe('hidden');
    releaseB();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('useScrollLock', () => {
  it('跟随 active ref 加锁与释放', async () => {
    const { useScrollLock } = await import('../src');
    const { effectScope, nextTick, ref } = await import('vue');
    const active = ref(true);
    const scope = effectScope();
    scope.run(() => useScrollLock(active));
    expect(document.body.style.overflow).toBe('hidden');
    active.value = false;
    await nextTick();
    expect(document.body.style.overflow).toBe('');
    scope.stop();
  });
});
