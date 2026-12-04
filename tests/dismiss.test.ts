import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';

import { useDismiss, type DismissOptions, type DismissReason } from '../src';

const Host = defineComponent({
  props: {
    outside: { type: Boolean, default: true },
    escape: { type: Boolean, default: true },
    event: { type: String, default: 'mousedown' },
  },
  setup(props) {
    const active = ref(true);
    const ignored = ref<HTMLElement | null>(null);
    const reasonLog = ref<DismissReason[]>([]);
    const options: DismissOptions = {
      active,
      onDismiss: (reason) => reasonLog.value.push(reason),
      ignore: [ignored],
      outside: () => props.outside,
      escape: () => props.escape,
      event: () => props.event as 'mousedown' | 'pointerdown',
    };
    useDismiss(options);
    return () =>
      h('div', [
        h('button', { ref: ignored, class: 'inside' }, 'inside'),
        h('span', { class: 'reasons' }, reasonLog.value.join(',')),
      ]);
  },
});

let wrapper: ReturnType<typeof mount> | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const reasons = (): string => wrapper!.find('.reasons').text();

const mountHost = async (props: Record<string, unknown> = {}) => {
  wrapper = mount(Host, { props, attachTo: document.body });
  await nextTick();
};

describe('useDismiss', () => {
  it('外部点击与 Esc 分别给出原因', async () => {
    await mountHost();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await nextTick();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(reasons()).toBe('outside,escape');
  });

  it('ignore 内点击不关闭', async () => {
    await mountHost();
    wrapper!.find('.inside').element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await nextTick();
    expect(reasons()).toBe('');
  });

  it('outside 关闭后不再响应点击', async () => {
    await mountHost({ outside: false });
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await nextTick();
    expect(reasons()).toBe('');
  });

  it('escape 关闭后不再响应 Esc', async () => {
    await mountHost({ escape: false });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(reasons()).toBe('');
  });

  it('可切换为 pointerdown 并只在 pointerdown 触发', async () => {
    await mountHost({ event: 'pointerdown' });
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await nextTick();
    expect(reasons()).toBe('');
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await nextTick();
    expect(reasons()).toBe('outside');
  });
});
