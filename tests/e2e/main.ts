import { createApp, defineComponent, effectScope, h, nextTick, ref } from 'vue';

import {
  acquireZIndex,
  createImperative,
  getDefaultOverlayContainer,
  getOverlayContainer,
  getOverlayRoot,
  lockBodyScroll,
  openImperative,
  releaseOverlayContainer,
  releaseZIndex,
  resetZIndex,
  resolveOverlayContainer,
  setDefaultOverlayContainer,
  useAnchorLayout,
  useAnchorStyle,
  useDismiss,
  useOverlayContainer,
  useScrollLock,
  useZIndex,
} from '../../src';

import type { AnchorFlip, AnchorPlacement } from '../../src';

const assert = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};

const wait = (ms = 20): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (condition: () => boolean, timeout = 2000): Promise<void> => {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > timeout) throw new Error('waitFor timeout');
    await wait(10);
  }
};

const makeScoped = <T>(factory: () => T): { value: T; stop: () => void } => {
  const scope = effectScope();
  const value = scope.run(factory);
  if (value === undefined) throw new Error('effect scope 未运行');
  return { value, stop: () => scope.stop() };
};

interface LabCase {
  id: string;
  label: string;
  run: () => unknown | Promise<unknown>;
}

interface AnchorLayoutView {
  style: Record<string, string>;
  side: string;
  align: string;
  arrow: string | undefined;
}

interface AnchorApi {
  set: (config: Record<string, unknown>) => Promise<AnchorLayoutView>;
}

const createAnchorHost = (bindApi: (api: AnchorApi) => void) =>
  defineComponent({
    setup() {
      const trigger = ref<HTMLElement | null>(null);
      const hasTrigger = ref(true);
      const left = ref(100);
      const top = ref(100);
      const panelWidth = ref(160);
      const panelHeight = ref(120);
      const placement = ref<AnchorPlacement>('bottom');
      const adaptive = ref<boolean | undefined>(true);
      const flip = ref<AnchorFlip>('overflow');
      const offset = ref<number | undefined>(undefined);
      const padding = ref<number | undefined>(undefined);
      const arrow = ref(false);
      const version = ref(0);
      const layout = useAnchorLayout(trigger, () => placement.value, {
        panelSize: {
          get value() {
            return { width: panelWidth.value, height: panelHeight.value };
          },
        },
        adaptive: () => adaptive.value,
        flip: () => flip.value,
        offset: () => offset.value,
        viewportPadding: () => padding.value,
        arrow: () => arrow.value,
        version,
      });
      bindApi({
        set: async (config) => {
          hasTrigger.value = config.hasTrigger ?? true;
          left.value = (config.triggerLeft as number) ?? (config.left as number) ?? 100;
          top.value = (config.triggerTop as number) ?? (config.top as number) ?? 100;
          panelWidth.value = (config.panelWidth as number) ?? 160;
          panelHeight.value = (config.panelHeight as number) ?? 120;
          placement.value = (config.placement as AnchorPlacement) ?? 'bottom';
          adaptive.value = config.adaptive === undefined ? true : (config.adaptive as boolean);
          flip.value = (config.flip as AnchorFlip) ?? 'overflow';
          offset.value = config.offset as number | undefined;
          padding.value = config.padding as number | undefined;
          arrow.value = Boolean(config.arrow);
          await nextTick();
          if (trigger.value) {
            trigger.value.style.left = `${left.value}px`;
            trigger.value.style.top = `${top.value}px`;
          }
          version.value += 1;
          await nextTick();
          return layout.value;
        },
      });
      return () =>
        h('div', [
          hasTrigger.value
            ? h('button', {
                ref: trigger,
                class: 'ov-trigger',
                style: {
                  position: 'absolute',
                  left: `${left.value}px`,
                  top: `${top.value}px`,
                  width: '80px',
                  height: '20px',
                },
              })
            : null,
          h('div', { class: 'ov-anchor-panel', style: layout.value.style }),
          h('span', { class: 'ov-anchor-side' }, layout.value.side),
        ]);
    },
  });

const createAnchorLab = () => {
  let api!: AnchorApi;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = createApp(
    createAnchorHost((value) => {
      api = value;
    }),
  );
  app.mount(host);
  return { api, app, host };
};

const assertAnchorCenterAndEdges = async (api: AnchorApi): Promise<void> => {
  const bottom = await api.set({ placement: 'bottom', arrow: true });
  assert(bottom.side === 'bottom' && bottom.style.left === '60px', 'anchor center');
  assert(bottom.style.top === '128px' && bottom.arrow === '80px', 'anchor bottom top');
  const bottomStart = await api.set({ placement: 'bottom-start' });
  assert(bottomStart.style.left === '100px', 'anchor start');
  const bottomEnd = await api.set({ placement: 'bottom-end' });
  assert(bottomEnd.style.left === '20px', 'anchor end');
  const topStart = await api.set({ placement: 'top-start', triggerTop: 400, arrow: true });
  assert(
    topStart.style.transform === 'translateY(-100%)' && topStart.style.left === '100px',
    'anchor top start',
  );
  const topEnd = await api.set({ placement: 'top-end', triggerTop: 400 });
  assert(topEnd.style.transform === 'translateY(-100%)', 'anchor top end');
  const topCenter = await api.set({ placement: 'top', triggerTop: 400 });
  assert(topCenter.side === 'top', 'anchor top');
};

const assertAnchorSides = async (api: AnchorApi): Promise<void> => {
  const leftStart = await api.set({ placement: 'left-start', triggerLeft: 200, triggerTop: 100 });
  assert(
    leftStart.style.transform === 'translateX(-100%)' && leftStart.style.left === '192px',
    'anchor left start',
  );
  assert(leftStart.style.top === '100px', 'anchor left top');
  const leftCenter = await api.set({
    placement: 'left',
    triggerLeft: 400,
    triggerTop: 300,
    panelHeight: 80,
  });
  assert(leftCenter.side === 'left', 'anchor left center');
  const leftEnd = await api.set({ placement: 'left-end', triggerTop: 100, panelHeight: 80 });
  assert(leftEnd.style.top === '40px', 'anchor left end');
  const rightStart = await api.set({ placement: 'right-start', triggerTop: 100, panelHeight: 80 });
  assert(rightStart.style.top === '100px', 'anchor right start');
  const rightCenter = await api.set({
    placement: 'right',
    triggerTop: 300,
    panelHeight: 80,
    arrow: true,
  });
  assert(rightCenter.arrow !== undefined, 'anchor right arrow');
  const rightEnd = await api.set({
    placement: 'right-end',
    triggerLeft: 60,
    triggerTop: 100,
    panelWidth: 120,
    panelHeight: 80,
  });
  assert(rightEnd.style.top === '40px', 'anchor right end');
};

const assertAnchorFallback = async (api: AnchorApi): Promise<void> => {
  const fallbackConfigs = [
    ['top', '100px', '92px', 'translateY(-100%)'],
    ['left', '92px', '100px', 'translateX(-100%)'],
    ['right', '188px', '100px', ''],
    ['bottom', '100px', '128px', ''],
  ] as const;
  for (const [placement, leftValue, topValue, transform] of fallbackConfigs) {
    const fallback = await api.set({ placement, panelWidth: 0, panelHeight: 0 });
    assert(
      fallback.style.left === leftValue && fallback.style.top === topValue,
      `fallback ${placement}`,
    );
    assert((fallback.style.transform ?? '') === transform, `fallback transform ${placement}`);
  }
  const empty = await api.set({ hasTrigger: false });
  assert(empty.style.top === '0px' && empty.style.left === '0px', 'empty layout');
  const adaptiveOff = await api.set({ placement: 'top', adaptive: false, triggerTop: 20 });
  assert(
    adaptiveOff.side === 'top' && adaptiveOff.style.transform === 'translateY(-100%)',
    'adaptive false',
  );
};

const assertAnchorFlip = async (api: AnchorApi): Promise<void> => {
  const flipTopStay = await api.set({
    placement: 'top',
    triggerTop: 20,
    panelHeight: window.innerHeight - 20,
  });
  assert(flipTopStay.side === 'top', 'overflow top stay');
  const flipTopToBottom = await api.set({ placement: 'top', triggerTop: 20, panelHeight: 80 });
  assert(flipTopToBottom.side === 'bottom', 'overflow top flip');
  const flipBottomToTop = await api.set({
    placement: 'bottom',
    triggerTop: window.innerHeight - 40,
    panelHeight: 120,
  });
  assert(flipBottomToTop.side === 'top', 'overflow bottom flip');
  const flipBottomStay = await api.set({
    placement: 'bottom',
    triggerTop: 20,
    panelHeight: window.innerHeight - 20,
  });
  assert(flipBottomStay.side === 'bottom', 'overflow bottom stay');
  const flipLeftToRight = await api.set({ placement: 'left', triggerLeft: 10, panelWidth: 80 });
  assert(flipLeftToRight.side === 'right', 'overflow left flip');
  const flipLeftStay = await api.set({
    placement: 'left',
    triggerLeft: 10,
    panelWidth: window.innerWidth,
  });
  assert(flipLeftStay.side === 'left', 'overflow left stay');
  const flipRightToLeft = await api.set({
    placement: 'right',
    triggerLeft: window.innerWidth - 40,
    panelWidth: 80,
  });
  assert(flipRightToLeft.side === 'left', 'overflow right flip');
  const flipRightStay = await api.set({
    placement: 'right',
    triggerLeft: 60,
    panelWidth: window.innerWidth,
  });
  assert(flipRightStay.side === 'right', 'overflow right stay');
};

const assertAnchorSpace = async (api: AnchorApi): Promise<void> => {
  const spaceTop = await api.set({
    placement: 'top',
    flip: 'space',
    triggerTop: 20,
    panelHeight: window.innerHeight - 20,
  });
  assert(spaceTop.side === 'bottom', 'space top');
  const spaceBottom = await api.set({
    placement: 'bottom',
    flip: 'space',
    triggerTop: window.innerHeight - 40,
    panelHeight: 120,
  });
  assert(spaceBottom.side === 'top', 'space bottom');
  const spaceLeft = await api.set({
    placement: 'left',
    flip: 'space',
    triggerLeft: 10,
    panelWidth: 120,
  });
  assert(spaceLeft.side === 'right', 'space left');
  const spaceRight = await api.set({
    placement: 'right',
    flip: 'space',
    triggerLeft: window.innerWidth - 40,
    panelWidth: 120,
  });
  assert(spaceRight.side === 'left', 'space right');
  const spaceStay = await api.set({
    placement: 'bottom',
    flip: 'space',
    triggerTop: 100,
    panelHeight: 120,
  });
  assert(spaceStay.side === 'bottom', 'space stay');
};

const assertAnchorOffset = async (api: AnchorApi): Promise<void> => {
  const customOffset = await api.set({
    placement: 'bottom',
    panelHeight: 0,
    panelWidth: 0,
    offset: 20,
    padding: 4,
  });
  assert(customOffset.style.top === '140px', 'custom offset');
};

interface AnchorStyleApi {
  bump: () => void;
  setTop: (value: number) => void;
}

const createAnchorStyleHost = (bindApi: (api: AnchorStyleApi) => void) =>
  defineComponent({
    setup() {
      const trigger = ref<HTMLElement | null>(null);
      const placement = ref<'bottom'>('bottom');
      const version = ref(0);
      const top = ref(20);
      const style = useAnchorStyle(trigger, placement, { version });
      bindApi({
        bump: () => {
          version.value += 1;
        },
        setTop: (value: number) => {
          top.value = value;
        },
      });
      return () =>
        h('div', [
          h('button', {
            ref: trigger,
            class: 'ov-style-trigger',
            style: {
              position: 'absolute',
              left: '30px',
              top: `${top.value}px`,
              width: '80px',
              height: '20px',
            },
          }),
          h('div', { class: 'ov-style-panel', style: style.value }),
        ]);
    },
  });

const createAnchorStyleLab = () => {
  let styleApi!: AnchorStyleApi;
  const styleHost = document.createElement('div');
  document.body.appendChild(styleHost);
  const app = createApp(
    createAnchorStyleHost((value) => {
      styleApi = value;
    }),
  );
  app.mount(styleHost);
  return { styleApi, styleHost, app };
};

const assertAnchorStyle = async (): Promise<void> => {
  const { styleApi, styleHost, app } = createAnchorStyleLab();
  await nextTick();
  const stylePanel = () => styleHost.querySelector('.ov-style-panel') as HTMLElement;
  const styleTrigger = () => styleHost.querySelector('.ov-style-trigger') as HTMLElement;
  assert(stylePanel().style.top === '48px', 'anchor style initial');
  styleApi.setTop(200);
  await nextTick();
  styleTrigger().style.top = '200px';
  styleApi.bump();
  await nextTick();
  assert(stylePanel().style.top === '228px', `anchor style version ${stylePanel().style.top}`);
  styleApi.setTop(300);
  await nextTick();
  styleTrigger().style.top = '300px';
  window.dispatchEvent(new Event('resize'));
  await nextTick();
  assert(stylePanel().style.top === '328px', 'anchor style resize');
  window.dispatchEvent(new Event('scroll'));
  await nextTick();
  app.unmount();
  styleHost.remove();
};

const runAnchor = async (): Promise<string> => {
  const { api, app, host } = createAnchorLab();
  await assertAnchorCenterAndEdges(api);
  await assertAnchorSides(api);
  await assertAnchorFallback(api);
  await assertAnchorFlip(api);
  await assertAnchorSpace(api);
  await assertAnchorOffset(api);
  await assertAnchorStyle();
  app.unmount();
  host.remove();
  return 'side=bottom style=ok';
};

const createDismissLab = () => {
  const reasons: string[] = [];
  const ignored = ref<HTMLElement | null>(null);
  const active = ref(true);
  const outside = ref(true);
  const escape = ref(true);
  const eventType = ref<'mousedown' | 'pointerdown'>('mousedown');
  const Host = defineComponent({
    setup() {
      useDismiss({
        active,
        onDismiss: (reason) => reasons.push(reason),
        ignore: [ignored],
        outside,
        escape,
        event: eventType,
      });
      return () => h('button', { ref: ignored, class: 'ov-dismiss-ignore' }, 'inside');
    },
  });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = createApp(Host);
  app.mount(host);
  return { reasons, ignored, active, outside, escape, eventType, app, host };
};

type DismissLab = ReturnType<typeof createDismissLab>;

const assertDismissBasic = async (lab: DismissLab): Promise<void> => {
  await nextTick();
  const ignoredEl = (lab.host.querySelector('.ov-dismiss-ignore') as HTMLElement) ?? null;
  document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  ignoredEl?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  assert(lab.reasons.join(',') === 'outside,escape', 'dismiss outside/escape');
};

const assertDismissEventMode = async (lab: DismissLab): Promise<void> => {
  lab.eventType.value = 'pointerdown';
  await nextTick();
  document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  assert(lab.reasons.length === 2, 'dismiss mousedown removed');
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  assert(lab.reasons.join(',') === 'outside,escape,outside', 'dismiss pointerdown');
};

const assertDismissToggles = async (lab: DismissLab): Promise<void> => {
  lab.outside.value = false;
  lab.escape.value = false;
  await nextTick();
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  assert(lab.reasons.length === 3, 'dismiss disabled');
  lab.active.value = false;
  await nextTick();
  lab.outside.value = true;
  lab.escape.value = true;
  await nextTick();
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  assert(lab.reasons.length === 3, 'dismiss inactive');
  lab.active.value = true;
  await nextTick();
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  assert(lab.reasons.length === 4, 'dismiss rebound');
};

const runDismiss = async (): Promise<string> => {
  const lab = createDismissLab();
  await assertDismissBasic(lab);
  await assertDismissEventMode(lab);
  await assertDismissToggles(lab);
  lab.app.unmount();
  lab.host.remove();
  return `reasons=${lab.reasons.slice(0, 2).join(',')}`;
};

const assertZIndexAllocator = (): number => {
  resetZIndex();
  const base = acquireZIndex('base');
  assert(base === 1000, 'z base');
  const second = acquireZIndex('base');
  assert(second === base + 1, 'z increment');
  releaseZIndex('base', base);
  assert(acquireZIndex('base') === base, 'z reuse');
  const floating = acquireZIndex('floating');
  const modal = acquireZIndex('modal');
  const feedback = acquireZIndex('feedback');
  const feedback2 = acquireZIndex('feedback');
  assert(
    floating === 2000 && modal === 3000 && feedback === 4000 && feedback2 === 4001,
    'z layers',
  );
  return base;
};

const assertZIndexTokens = async (): Promise<void> => {
  resetZIndex();
  const html = document.documentElement;
  html.style.setProperty('--uilo-z-modal', '5000');
  html.style.setProperty('--uilo-z-layer-size', '2');
  assert(acquireZIndex('modal') === 5000, 'z token base');
  assert(acquireZIndex('modal') === 5001, 'z token next');
  let exhausted = '';
  try {
    acquireZIndex('modal');
  } catch (error) {
    exhausted = (error as Error).message;
  }
  assert(exhausted.includes('已耗尽'), 'z exhausted');
  html.style.removeProperty('--uilo-z-modal');
  html.style.removeProperty('--uilo-z-layer-size');
  html.style.setProperty('--uilo-z-base', 'not-a-number');
  resetZIndex();
  assert(acquireZIndex('base') === 1000, 'z invalid token fallback');
  html.style.removeProperty('--uilo-z-base');
};

const assertZIndexScope = async (): Promise<void> => {
  resetZIndex();
  const active = ref(true);
  const scoped = makeScoped(() => useZIndex('floating', active));
  await nextTick();
  assert(scoped.value.value === 2000, 'use z value');
  active.value = false;
  await nextTick();
  assert(scoped.value.value === undefined, 'use z release');
  assert(acquireZIndex('floating') === 2000, 'use z released value');
  active.value = true;
  await nextTick();
  assert(scoped.value.value === 2001, 'use z reacquire');
  scoped.stop();
  const modalScope = makeScoped(() => useZIndex('modal'));
  await nextTick();
  assert(modalScope.value.value !== undefined, 'use z default active');
  modalScope.stop();
};

const runZIndex = async (): Promise<string> => {
  const base = assertZIndexAllocator();
  await assertZIndexTokens();
  await assertZIndexScope();
  resetZIndex();
  return `base=${base}`;
};

const Stub = defineComponent({
  props: {
    open: { type: Boolean, default: true },
    label: { type: String, default: () => 'default-label' },
  },
  emits: ['update:open', 'closed'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'ov-stub' }, [
        h('span', { class: 'ov-label' }, props.label),
        h(
          'button',
          {
            class: 'ov-close',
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

const StubNoClosed = defineComponent({
  props: { open: { type: Boolean, default: true } },
  emits: ['update:open'],
  setup(_, { emit }) {
    return () =>
      h(
        'button',
        {
          class: 'ov-close-no-closed',
          onClick: () => emit('update:open', false),
        },
        'close',
      );
  },
});

const StubNoProps = defineComponent({
  render: () => h('div', { class: 'ov-noprops' }, 'noprops'),
});

const assertImperativeBasic = async (target: HTMLElement): Promise<void> => {
  const handle = openImperative({
    component: Stub,
    props: { label: 'one' },
    container: target,
    closeTimeout: 0,
  });
  await nextTick();
  assert(target.querySelector('.ov-label')?.textContent === 'one', 'imperative mount');
  handle.update({ label: 'two' });
  await nextTick();
  assert(target.querySelector('.ov-label')?.textContent === 'two', 'imperative update');
  handle.close();
  await wait(30);
  assert(target.querySelector('.ov-stub') === null, 'imperative close');
  assert(handle.root === null, 'imperative root disposed');
};

const assertImperativeSelector = async (target: HTMLElement): Promise<void> => {
  const updateEvents: boolean[] = [];
  const closeEvents: number[] = [];
  const selectorHandle = openImperative({
    component: Stub,
    props: { label: 'selector' },
    container: '#ov-imperative-target',
    closeTimeout: 0,
    events: {
      'update:open': (value: boolean) => updateEvents.push(value),
      closed: () => closeEvents.push(1),
    },
  });
  await nextTick();
  assert(target.querySelector('.ov-label')?.textContent === 'selector', 'imperative selector');
  assert(selectorHandle.root?.parentElement === target, 'imperative root');
  (target.querySelector('.ov-close') as HTMLButtonElement).click();
  await wait(30);
  assert(updateEvents[0] === false && closeEvents.length === 1, 'imperative events');
  selectorHandle.destroy();
  const missingSelector = openImperative({
    component: Stub,
    props: { label: 'body-fallback' },
    container: '#ov-missing-container-selector',
    closeTimeout: 0,
  });
  await nextTick();
  assert(
    document.querySelector('.ov-label')?.textContent === 'body-fallback',
    'imperative body fallback',
  );
  missingSelector.destroy();
};

const assertImperativeCallbacks = async (): Promise<number> => {
  let callbackCount = 0;
  const callbackHandle = openImperative({
    component: StubNoClosed,
    closeTimeout: 20,
    onClose: () => {
      callbackCount += 1;
    },
  });
  await nextTick();
  (document.querySelector('.ov-close-no-closed') as HTMLButtonElement).click();
  await wait(50);
  assert(callbackCount === 1, 'imperative timeout close');
  callbackHandle.close();
  callbackHandle.destroy();
  const immediateHandle = openImperative({
    component: Stub,
    dischargeEvent: null,
    onClose: () => {
      callbackCount += 1;
    },
  });
  await nextTick();
  immediateHandle.close();
  await nextTick();
  await nextTick();
  assert(callbackCount === 2, `imperative immediate close ${callbackCount}`);
  return callbackCount;
};

const assertImperativeNoProps = async (): Promise<void> => {
  const controller = createImperative({ component: StubNoProps, closeTimeout: 0 });
  controller.show();
  await nextTick();
  assert(controller.mounted && controller.visible, 'imperative no props');
  controller.show({ slots: { default: () => h('span', 'slot') } });
  await nextTick();
  controller.destroy();
  assert(
    controller.root === null && !controller.mounted && !controller.visible,
    'imperative destroy',
  );
};

const assertImperativeRetained = async (): Promise<void> => {
  const firstClosed: number[] = [];
  const secondClosed: number[] = [];
  const controller = createImperative({
    component: Stub,
    destroyOnClose: false,
    closeTimeout: 0,
    props: { label: 'base' },
  });
  assert(
    controller.root === null && !controller.mounted && !controller.visible,
    'controller initial',
  );
  controller.show({ props: { label: 'first' }, events: { closed: () => firstClosed.push(1) } });
  await nextTick();
  assert(document.querySelector('.ov-label')?.textContent === 'first', 'controller first');
  assert(
    controller.root instanceof HTMLElement && controller.mounted && controller.visible,
    'controller mounted',
  );
  controller.update({ label: 'updated' });
  await nextTick();
  assert(document.querySelector('.ov-label')?.textContent === 'updated', 'controller update');
  controller.close();
  await wait(30);
  assert(
    controller.mounted && !controller.visible && firstClosed.length === 0,
    'controller hidden retained',
  );
  controller.close();
  controller.show({ props: { label: 'second' }, events: { closed: () => secondClosed.push(1) } });
  await nextTick();
  (document.querySelector('.ov-close') as HTMLButtonElement).click();
  await wait(30);
  assert(secondClosed.length === 1, 'controller second close');
  controller.destroy();
  assert(controller.root === null && !controller.mounted, 'controller destroyed');
};

const assertImperativeOnCloseOverride = async (): Promise<void> => {
  let optionClose = 0;
  const controller = createImperative({
    component: Stub,
    closeTimeout: 0,
    onClose: () => {
      optionClose += 1;
    },
  });
  controller.show({
    props: { label: 'onclose' },
    onClose: () => {
      optionClose += 10;
    },
  });
  await nextTick();
  controller.close();
  await wait(30);
  assert(optionClose === 10, 'controller onClose override');
  controller.show({ props: { label: 'onclose-default' } });
  await nextTick();
  controller.close();
  await wait(30);
  assert(optionClose === 11, 'controller onClose default');
  controller.destroy();
};

const runImperative = async (): Promise<string> => {
  const target = document.createElement('div');
  target.id = 'ov-imperative-target';
  document.body.appendChild(target);
  await assertImperativeBasic(target);
  await assertImperativeSelector(target);
  const callbackCount = await assertImperativeCallbacks();
  await assertImperativeNoProps();
  await assertImperativeRetained();
  await assertImperativeOnCloseOverride();
  target.remove();
  document.body.querySelectorAll('.ov-stub, .ov-noprops').forEach((node) => node.remove());
  return `imperative=ok callbacks=${callbackCount}`;
};

const assertContainerRootScoped = async (): Promise<HTMLElement> => {
  setDefaultOverlayContainer(null);
  const root = getOverlayRoot() as HTMLElement;
  assert(root?.classList.contains('uilo-overlay-root'), 'overlay root');
  const dialog = getOverlayContainer('dialog') as HTMLElement;
  assert(dialog.className.includes('uilo-overlay-container--dialog'), 'overlay container class');
  assert(
    dialog.parentElement === root && dialog.dataset.uiloOverlay === 'dialog',
    'overlay container parent',
  );
  assert(getOverlayContainer('dialog') === dialog, 'overlay reuse');
  const toast = getOverlayContainer('toast') as HTMLElement;
  assert(toast !== dialog, 'overlay distinct');
  assert(getOverlayRoot() === root, 'overlay root reuse');
  const scoped = makeScoped(() => useOverlayContainer('scoped'));
  const firstScoped = scoped.value.value as HTMLElement;
  assert(firstScoped.isConnected, 'overlay scoped connected');
  const scopedChild = document.createElement('span');
  firstScoped.appendChild(scopedChild);
  await wait(20);
  scopedChild.remove();
  await waitFor(() => !firstScoped.isConnected);
  const secondScoped = scoped.value.value as HTMLElement;
  assert(secondScoped !== firstScoped && secondScoped.isConnected, 'overlay scoped recreated');
  scoped.stop();
  releaseOverlayContainer('scoped');
  return root;
};

const assertContainerResolution = async (directTarget: HTMLElement): Promise<void> => {
  assert(
    resolveOverlayContainer('popover', directTarget) === directTarget,
    'overlay direct element',
  );
  assert(
    resolveOverlayContainer('popover', '#ov-direct-target') === directTarget,
    'overlay direct selector',
  );
  assert(
    resolveOverlayContainer('popover', '#ov-missing-selector').className.includes(
      'uilo-overlay-container--popover',
    ),
    'overlay fallback root',
  );
  const scopedDirect = makeScoped(() => useOverlayContainer('computed-direct', () => directTarget));
  assert(scopedDirect.value.value === directTarget, 'overlay computed direct');
  scopedDirect.stop();
  const stale = getOverlayContainer('stale') as HTMLElement;
  stale.remove();
  const rebuilt = resolveOverlayContainer('stale') as HTMLElement;
  assert(rebuilt !== stale && rebuilt.isConnected, 'overlay stale replaced');
  releaseOverlayContainer('stale');
  const orphan = getOverlayContainer('orphan') as HTMLElement;
  const orphanChild = document.createElement('span');
  orphan.appendChild(orphanChild);
  orphan.remove();
  await wait(30);
};

const assertContainerDefaults = (directTarget: HTMLElement): HTMLElement => {
  const autoRoot = getOverlayRoot() as HTMLElement;
  const moving = getOverlayContainer('moving') as HTMLElement;
  setDefaultOverlayContainer(directTarget);
  assert(getDefaultOverlayContainer() === directTarget, 'overlay default element');
  assert(
    getOverlayRoot() === directTarget && moving.parentElement === directTarget,
    'overlay moved containers',
  );
  setDefaultOverlayContainer(directTarget);
  assert(getOverlayRoot() === directTarget, 'overlay configured reuse');
  setDefaultOverlayContainer('#ov-direct-target');
  assert(getOverlayRoot() === directTarget, 'overlay default selector');
  setDefaultOverlayContainer('#ov-missing-target');
  assert(
    getDefaultOverlayContainer() === '#ov-missing-target',
    'overlay default missing retains value',
  );
  const missingRoot = getOverlayRoot() as HTMLElement;
  assert(missingRoot?.classList.contains('uilo-overlay-root'), 'overlay fallback auto root');
  setDefaultOverlayContainer(null);
  assert(getDefaultOverlayContainer() === null, 'overlay default null');
  setDefaultOverlayContainer(null);
  return autoRoot;
};

const assertContainerCleanup = async (directTarget: HTMLElement): Promise<void> => {
  for (const kind of ['dialog', 'toast', 'moving', 'popover', 'computed-direct', 'orphan']) {
    releaseOverlayContainer(kind);
  }
  const cleanup = getOverlayContainer('cleanup') as HTMLElement;
  const cleanupRoot = cleanup.parentElement as HTMLElement;
  const child = document.createElement('span');
  cleanup.appendChild(child);
  await wait(20);
  child.remove();
  await waitFor(() => !cleanup.isConnected && !cleanupRoot.isConnected);
  releaseOverlayContainer('cleanup');
  releaseOverlayContainer('missing-kind');
  const directRootBefore = document.querySelector('.uilo-overlay-root');
  assert(directRootBefore === null || directRootBefore.isConnected, 'overlay cleanup roots');
  setDefaultOverlayContainer(null);
  directTarget.remove();
  assert(getOverlayRoot(), 'overlay detached root');
};

const runContainer = async (): Promise<string> => {
  const root = await assertContainerRootScoped();
  const directTarget = document.createElement('div');
  directTarget.id = 'ov-direct-target';
  document.body.appendChild(directTarget);
  await assertContainerResolution(directTarget);
  assertContainerDefaults(directTarget);
  await assertContainerCleanup(directTarget);
  return `container=ok root=${Boolean(root)}`;
};

const assertScrollLockStack = (): void => {
  const html = document.documentElement;
  const body = document.body;
  const originalWidth = html.style.width;
  html.style.width = 'calc(100% - 100px)';
  const releaseA = lockBodyScroll();
  assert(html.style.overflow === 'hidden' && body.style.overflow === 'hidden', 'scroll locked');
  const releaseB = lockBodyScroll();
  releaseA();
  assert(body.style.overflow === 'hidden', 'scroll nested');
  releaseB();
  releaseA();
  assert(html.style.overflow === '' && body.style.overflow === '', 'scroll released');
  html.style.width = originalWidth;
};

const assertScrollHook = async (): Promise<void> => {
  const html = document.documentElement;
  const active = ref(true);
  const host = document.createElement('div');
  document.body.appendChild(host);
  const Locked = defineComponent({
    setup() {
      useScrollLock(active);
      return () => h('div', { class: 'ov-locked' });
    },
  });
  const app = createApp(Locked);
  app.mount(host);
  await nextTick();
  assert(html.style.overflow === 'hidden', 'scroll hook locked');
  active.value = false;
  await nextTick();
  assert(html.style.overflow === '', 'scroll hook released');
  active.value = true;
  await nextTick();
  assert(html.style.overflow === 'hidden', 'scroll hook relocked');
  app.unmount();
  host.remove();
  assert(html.style.overflow === '', 'scroll unmount released');
};

const runScroll = async (): Promise<string> => {
  assertScrollLockStack();
  await assertScrollHook();
  const initialRoot = getOverlayRoot();
  if (initialRoot && !initialRoot.contains(document.getElementById('app'))) {
    releaseOverlayContainer('dialog');
  }
  return 'scroll=ok';
};

const cases: LabCase[] = [
  { id: 'anchor', label: '锚点定位', run: runAnchor },
  { id: 'dismiss', label: '点击与 Esc 关闭', run: runDismiss },
  { id: 'zindex', label: '层级管理', run: runZIndex },
  { id: 'imperative', label: '命令式浮层', run: runImperative },
  { id: 'container', label: '挂载容器', run: runContainer },
  { id: 'scroll', label: '滚动锁', run: runScroll },
];

const appRoot = document.getElementById('app') as HTMLElement;
const title = document.createElement('h1');
title.id = 'lab-title';
title.textContent = 'overlay lab';
appRoot.appendChild(title);
const slots = document.createElement('div');
slots.className = 'slots';
const outputs = document.createElement('div');
outputs.className = 'outputs';
appRoot.appendChild(slots);
appRoot.appendChild(outputs);

const writeOutput = (id: string, text: string): void => {
  const element = document.getElementById(`result-${id}`);
  if (!element) throw new Error(`缺少输出节点 result-${id}`);
  element.textContent = text;
  element.dataset.state = 'ready';
};

for (const item of cases) {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = `run-${item.id}`;
  button.textContent = item.label;
  button.addEventListener('click', () => {
    void Promise.resolve()
      .then(() => item.run())
      .then((value) => {
        writeOutput(item.id, typeof value === 'string' ? value : JSON.stringify(value));
        return value;
      })
      .catch((error: unknown) => {
        writeOutput(item.id, `ERROR: ${error instanceof Error ? error.message : String(error)}`);
      });
  });
  slots.appendChild(button);
  const output = document.createElement('pre');
  output.id = `result-${item.id}`;
  output.dataset.state = 'pending';
  outputs.appendChild(output);
}
