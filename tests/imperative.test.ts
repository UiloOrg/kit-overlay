import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createImperative, openImperative, type ImperativeHandle } from '../src';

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

let handle: ImperativeHandle<{ label: string }> | null = null;

afterEach(() => {
  handle?.destroy();
  handle = null;
  document.body.innerHTML = '';
});

describe('openImperative', () => {
  it('挂载组件、更新 props 并在关闭后卸载', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    handle = openImperative({
      component: Stub,
      props: { label: '一' },
      container: target,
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
    handle = openImperative({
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
    handle = openImperative({ component: StubWithoutClosed, closeTimeout: 0 });
    await nextTick();
    (document.querySelector('.stub-close') as HTMLButtonElement).click();
    await flush();
    expect(document.querySelector('.stub-close')).toBeNull();
  });

  it('销毁后重复 close 不报错', () => {
    handle = openImperative({ component: Stub });
    handle.destroy();
    expect(() => handle?.close()).not.toThrow();
  });

  it('container 为选择器时使用匹配元素，缺失时回退 body，并暴露根节点', async () => {
    const target = document.createElement('div');
    target.id = 'imperative-selector-target';
    document.body.appendChild(target);

    handle = openImperative({
      component: Stub,
      props: { label: '选择器' },
      container: '#imperative-selector-target',
      closeTimeout: 0,
    });
    await nextTick();
    expect(target.querySelector('.stub-label')?.textContent).toBe('选择器');
    expect(handle.root).toBe(target.firstElementChild);

    handle.destroy();
    expect(handle.root).toBeNull();

    handle = openImperative({
      component: Stub,
      props: { label: '回退' },
      container: '#missing-imperative-selector',
      closeTimeout: 0,
    });
    await nextTick();
    expect(document.body.querySelector('.stub-label')?.textContent).toBe('回退');
  });

  it('dischargeEvent 为 null 时关闭后直接卸载，不等待离场事件', async () => {
    handle = openImperative({ component: Stub, dischargeEvent: null });
    await nextTick();
    expect(document.querySelector('.stub')).not.toBeNull();

    handle.close();
    await nextTick();
    await nextTick();
    expect(document.querySelector('.stub')).toBeNull();
  });
});

describe('createImperative 控制器', () => {
  it('复用实例并在每次 show 时重置 props 与事件', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const controller = createImperative({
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

  it('暴露挂载根节点并在销毁后清空', async () => {
    const controller = createImperative<{ label: string }>({ component: Stub, closeTimeout: 0 });
    expect(controller.root).toBeNull();
    expect(controller.mounted).toBe(false);

    controller.show();
    await nextTick();
    expect(controller.root).toBeInstanceOf(HTMLElement);
    expect(controller.root?.isConnected).toBe(true);
    expect(controller.mounted).toBe(true);
    expect(controller.visible).toBe(true);

    controller.destroy();
    expect(controller.root).toBeNull();
    expect(controller.mounted).toBe(false);
    expect(controller.visible).toBe(false);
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
  it('同时锁定 html，遮罩打开时页面不能滚动', async () => {
    const { useScrollLock } = await import('../src');
    const { effectScope, nextTick, ref } = await import('vue');
    const spacer = document.createElement('div');
    spacer.style.height = '3000px';
    document.body.append(spacer);
    window.scrollTo(0, 0);
    const active = ref(true);
    const scope = effectScope();
    scope.run(() => useScrollLock(active));
    expect(document.documentElement.style.overflow).toBe('hidden');
    active.value = false;
    await nextTick();
    expect(document.documentElement.style.overflow).toBe('');
    scope.stop();
    spacer.remove();
  });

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

  it('组件卸载时释放尚未解除的滚动锁', async () => {
    const { useScrollLock } = await import('../src');
    const Locked = defineComponent({
      setup() {
        useScrollLock(ref(true));
        return () => h('div');
      },
    });
    const wrapper = mount(Locked, { attachTo: document.body });
    try {
      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(document.body.style.overflow).toBe('hidden');
    } finally {
      wrapper.unmount();
    }
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
  });
});
