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
    adaptive: { type: Boolean, default: true },
  },
  setup(props) {
    const triggerEl = ref<HTMLElement | null>(null);
    const panelSize = ref({ width: props.panelWidth, height: props.panelHeight });
    const layout = useAnchorLayout(triggerEl, () => props.placement, {
      panelSize,
      flip: () => props.flip,
      adaptive: () => props.adaptive,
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

  it('水平方向 start 对齐按触发元素顶部定位', async () => {
    const { panel, side } = await mountHost({
      placement: 'left-start',
      triggerLeft: 200,
      triggerTop: 100,
      panelWidth: 120,
      panelHeight: 80,
    });
    expect(side).toBe('left');
    expect(panel.style.left).toBe('192px');
    expect(panel.style.top).toBe('100px');
    expect(panel.style.transform).toBe('translateX(-100%)');
  });

  it('水平方向 end 对齐按触发元素底部定位', async () => {
    const { panel, side } = await mountHost({
      placement: 'right-end',
      triggerLeft: 60,
      triggerTop: 100,
      panelWidth: 120,
      panelHeight: 80,
    });
    expect(side).toBe('right');
    expect(panel.style.left).toBe('148px');
    expect(panel.style.top).toBe('40px');
  });
});

describe('useAnchorLayout 降级定位', () => {
  it.each([
    ['top', '100px', '92px', 'translateY(-100%)'],
    ['left', '92px', '100px', 'translateX(-100%)'],
    ['right', '188px', '100px', ''],
    ['bottom', '100px', '128px', ''],
  ] as const)(
    '面板尺寸缺失时 %s 使用回退定位',
    async (placement, left, top, transform) => {
      const { panel, side } = await mountHost({
        placement,
        panelWidth: 0,
        panelHeight: 0,
      });
      expect(side).toBe(placement);
      expect(panel.style.left).toBe(left);
      expect(panel.style.top).toBe(top);
      expect(panel.style.transform).toBe(transform);
    },
  );

  it('adaptive=false 时不翻转而保持指定方向', async () => {
    const { panel, arrow, side } = await mountHost({
      placement: 'top',
      adaptive: false,
      triggerTop: 20,
    });
    expect(side).toBe('top');
    expect(panel.style.transform).toBe('translateY(-100%)');
    expect(arrow).toBe('');
  });
});

describe('useAnchorLayout 边缘翻转分支', () => {
  it('bottom 溢出且上方可容纳时翻到 top', async () => {
    const { panel, side } = await mountHost({
      placement: 'bottom',
      triggerTop: window.innerHeight - 40,
      panelWidth: 160,
      panelHeight: 120,
    });
    expect(side).toBe('top');
    expect(panel.style.transform).toBe('translateY(-100%)');
  });

  it('bottom 溢出且上方也放不下时保持 bottom', async () => {
    const { side } = await mountHost({
      placement: 'bottom',
      triggerTop: 20,
      panelWidth: 160,
      panelHeight: window.innerHeight - 20,
    });
    expect(side).toBe('bottom');
  });

  it('right 溢出且左侧可容纳时翻到 left', async () => {
    const { side } = await mountHost({
      placement: 'right',
      triggerLeft: window.innerWidth - 40,
      triggerTop: 100,
      panelWidth: 80,
      panelHeight: 80,
    });
    expect(side).toBe('left');
  });

  it('right 溢出且左侧也放不下时保持 right', async () => {
    const { side } = await mountHost({
      placement: 'right',
      triggerLeft: 60,
      triggerTop: 100,
      panelWidth: window.innerWidth,
      panelHeight: 80,
    });
    expect(side).toBe('right');
  });

  it('left 溢出且右侧可容纳时翻到 right', async () => {
    const { side } = await mountHost({
      placement: 'left',
      triggerLeft: 10,
      triggerTop: 100,
      panelWidth: 80,
      panelHeight: 80,
    });
    expect(side).toBe('right');
  });

  it('left 溢出且右侧也放不下时保持 left', async () => {
    const { side } = await mountHost({
      placement: 'left',
      triggerLeft: 10,
      triggerTop: 100,
      panelWidth: window.innerWidth,
      panelHeight: 80,
    });
    expect(side).toBe('left');
  });
});

describe('useAnchorLayout space 策略各方向', () => {
  it('bottom 空间不足时翻到 top', async () => {
    const { side } = await mountHost({
      placement: 'bottom',
      flip: 'space',
      triggerTop: window.innerHeight - 40,
      panelWidth: 160,
      panelHeight: 120,
    });
    expect(side).toBe('top');
  });

  it('left 空间不足时翻到 right', async () => {
    const { side } = await mountHost({
      placement: 'left',
      flip: 'space',
      triggerLeft: 10,
      triggerTop: 100,
      panelWidth: 160,
      panelHeight: 120,
    });
    expect(side).toBe('right');
  });

  it('right 空间不足时翻到 left', async () => {
    const { side } = await mountHost({
      placement: 'right',
      flip: 'space',
      triggerLeft: window.innerWidth - 40,
      triggerTop: 100,
      panelWidth: 160,
      panelHeight: 120,
    });
    expect(side).toBe('left');
  });

  it('当前侧空间充足时保持原方向', async () => {
    const { side } = await mountHost({
      placement: 'bottom',
      flip: 'space',
      triggerLeft: 100,
      triggerTop: 100,
      panelWidth: 160,
      panelHeight: 120,
    });
    expect(side).toBe('bottom');
  });
});
