import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type PropType } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';

import { useAnchorLayout, type AnchorFlip, type AnchorPlacement } from '../src';

const Host = defineComponent({
  props: {
    placement: { type: String as PropType<AnchorPlacement>, default: 'bottom' },
    flip: { type: String as PropType<AnchorFlip>, default: 'overflow' },
    panelWidth: { type: Number, default: 160 },
    panelHeight: { type: Number, default: 120 },
    triggerLeft: { type: Number, default: 100 },
    triggerTop: { type: Number, default: 100 },
  },
  setup(props) {
    const triggerEl = ref<HTMLElement | null>(null);
    const panelSize = ref({ width: props.panelWidth, height: props.panelHeight });
    const layout = useAnchorLayout(triggerEl, () => props.placement, {
      panelSize,
      flip: () => props.flip,
      arrow: true,
    });
    return () =>
      h('div', [
        h('button', {
          ref: triggerEl,
          class: 'trigger',
          style: {
            position: 'absolute',
            left: `${props.triggerLeft}px`,
            top: `${props.triggerTop}px`,
            width: '80px',
            height: '20px',
          },
        }),
        h('div', { class: 'panel', style: layout.value.style }),
        h('span', { class: 'arrow' }, layout.value.arrow ?? ''),
        h('span', { class: 'side' }, layout.value.side),
      ]);
  },
});

let wrapper: ReturnType<typeof mount> | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const mountHost = async (props: Record<string, unknown> = {}) => {
  wrapper = mount(Host, { props, attachTo: document.body });
  await nextTick();
  return {
    panel: wrapper.find('.panel').element as HTMLElement,
    arrow: wrapper.find('.arrow').text(),
    side: wrapper.find('.side').text(),
  };
};

describe('useAnchorLayout 对齐', () => {
  it('start 与触发元素左边对齐', async () => {
    const { panel } = await mountHost({ placement: 'bottom-start' });
    expect(panel.style.left).toBe('100px');
    expect(panel.style.top).toBe('128px');
  });

  it('center 以触发元素中心对齐', async () => {
    const { panel } = await mountHost({ placement: 'bottom' });
    expect(panel.style.left).toBe('60px');
  });

  it('end 与触发元素右边对齐', async () => {
    const { panel } = await mountHost({ placement: 'bottom-end' });
    expect(panel.style.left).toBe('20px');
  });

  it('输出箭头在主轴上的偏移', async () => {
    const { arrow } = await mountHost({ placement: 'bottom' });
    expect(arrow).toBe('80px');
  });

  it('水平方向的 center 以触发元素中心对齐并输出箭头', async () => {
    const { panel, arrow } = await mountHost({
      placement: 'right',
      triggerLeft: 100,
      triggerTop: 300,
      panelWidth: 120,
      panelHeight: 80,
    });
    expect(panel.style.left).toBe('188px');
    expect(panel.style.top).toBe('270px');
    expect(arrow).toBe('40px');
  });
});

describe('useAnchorLayout 翻转', () => {
  const nearViewportEdge = () => ({
    placement: 'top',
    triggerLeft: 300,
    triggerTop: 20,
    panelHeight: window.innerHeight - 20,
  });

  it('overflow 策略在两侧都放不下时保持原方向', async () => {
    const { side } = await mountHost({ ...nearViewportEdge(), flip: 'overflow' });
    expect(side).toBe('top');
  });

  it('space 策略在两侧都放不下时翻到空间更大的一侧', async () => {
    const { side } = await mountHost({ ...nearViewportEdge(), flip: 'space' });
    expect(side).toBe('bottom');
  });
});
