import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';

import { useAnchorStyle } from '../src';

const Host = defineComponent({
  setup() {
    const triggerEl = ref<HTMLElement | null>(null);
    const placement = ref<'bottom'>('bottom');
    const version = ref(0);
    const top = ref(20);
    const style = useAnchorStyle(triggerEl, placement, { version });
    return () =>
      h('div', [
        h('button', {
          ref: triggerEl,
          class: 'trigger',
          style: {
            position: 'absolute',
            left: '30px',
            top: `${top.value}px`,
            width: '80px',
            height: '20px',
          },
        }),
        h('div', { class: 'panel', style: style.value }),
        h(
          'button',
          {
            class: 'bump',
            onClick: () => {
              version.value += 1;
            },
          },
          'bump',
        ),
      ]);
  },
});

let wrapper: ReturnType<typeof mount> | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

describe('useAnchorStyle', () => {
  it('打开版本变化后重新计算坐标', async () => {
    wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    const panel = wrapper.find('.panel').element as HTMLElement;
    expect(panel.style.top).toBe('48px');

    const trigger = wrapper.find('.trigger').element as HTMLElement;
    trigger.style.top = '200px';
    await wrapper.find('.bump').trigger('click');
    await nextTick();
    expect(panel.style.top).toBe('228px');
  });

  it('窗口缩放后跟随触发元素位置', async () => {
    wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    const panel = wrapper.find('.panel').element as HTMLElement;
    expect(panel.style.top).toBe('48px');

    const trigger = wrapper.find('.trigger').element as HTMLElement;
    trigger.style.top = '300px';
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(panel.style.top).toBe('328px');
  });
});

describe('useAnchorStyle adaptive', () => {
  const AdaptiveHost = defineComponent({
    setup() {
      const triggerEl = ref<HTMLElement | null>(null);
      const placement = ref<'bottom'>('bottom');
      const panelSize = ref({ width: 160, height: 120 });
      const adaptive = ref(false);
      const style = useAnchorStyle(triggerEl, placement, { panelSize, adaptive });
      return () =>
        h('div', [
          h('button', {
            ref: triggerEl,
            class: 'adaptive-trigger',
            style: {
              position: 'absolute',
              left: '30px',
              top: '700px',
              width: '80px',
              height: '20px',
            },
          }),
          h('div', { class: 'adaptive-panel', style: style.value }),
        ]);
    },
  });

  it('adaptive=false 时保持指定方向，不自动翻转', async () => {
    wrapper = mount(AdaptiveHost, { attachTo: document.body });
    await nextTick();
    const panel = wrapper.find('.adaptive-panel').element as HTMLElement;
    expect(panel.style.transform).toBe('');
  });
});
