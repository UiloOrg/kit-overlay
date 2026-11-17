import {
  createApp,
  h,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type Component,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

import { resolveOverlayContainer, type OverlayTarget } from './index';

/** 命令式浮层控制句柄。 */
export interface OverlayHandle<P extends object> {
  /** 更新组件 props。 */
  update: (props: Partial<P>) => void;
  /** 请求关闭；离场动画结束后按配置销毁。 */
  close: () => void;
  /** 立即卸载并移除 DOM。 */
  destroy: () => void;
}

export interface OpenOverlayOptions<P extends object> {
  /** 要渲染的组件。 */
  component: Component;
  /** 组件 props。 */
  props?: P | undefined;
  /** 组件事件，键名不带 `on`，如 `{ close: fn }`。 */
  events?: Record<string, (...args: unknown[]) => void> | undefined;
  /** 组件插槽。 */
  slots?: Record<string, (...args: unknown[]) => unknown> | undefined;
  /** 容器类型，决定 `uilo-overlay-container--<kind>`。 */
  kind?: string;
  /** 单次挂载点；默认使用全局挂载点。 */
  appendTo?: OverlayTarget | undefined;
  /** 关闭动画结束后的回调。 */
  onClose?: (() => void) | undefined;
  /** 离场事件名；`null` 表示不等待动画，直接卸载。默认 `closed`。 */
  dischargeEvent?: string | null | undefined;
  /** 离场事件未触发时的兜底毫秒数，默认 350。 */
  closeTimeout?: number | undefined;
  /** 关闭后是否销毁实例，默认 true；为 false 时保留实例供复用。 */
  destroyOnClose?: boolean | undefined;
  /** 组件 v-model 的 prop 名，默认 `open`。 */
  openKey?: string | undefined;
}

export interface ShowOverlayOptions<P extends object> {
  props?: Partial<P>;
  events?: Record<string, (...args: unknown[]) => void>;
  slots?: Record<string, (...args: unknown[]) => unknown>;
  onClose?: (() => void) | undefined;
}

export interface OverlayController<P extends object> extends OverlayHandle<P> {
  /** 挂载并打开；已挂载时只更新 props 与事件。 */
  show: (options?: ShowOverlayOptions<P>) => void;
  /** 当前是否挂载。 */
  readonly mounted: boolean;
  /** 当前是否打开。 */
  readonly visible: boolean;
}

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

/** 读取对象式 props 的默认值，供复用实例时重置。 */
const componentDefaults = (component: Component): Record<string, unknown> => {
  const props = (component as { props?: unknown }).props;
  if (!props || Array.isArray(props) || typeof props !== 'object') return {};
  const defaults: Record<string, unknown> = {};
  for (const [key, definition] of Object.entries(props as Record<string, unknown>)) {
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) continue;
    if (!Object.prototype.hasOwnProperty.call(definition, 'default')) continue;
    const value = (definition as { default?: unknown }).default;
    defaults[key] = typeof value === 'function' ? (value as () => unknown)() : value;
  }
  return defaults;
};

type OverlayEvents = Record<string, (...args: unknown[]) => void>;

const createEventsBuilder =
  (openKey: string, dischargeEvent: string | null, close: () => void, finishClose: () => void) =>
  (events?: OverlayEvents): Record<string, unknown> => {
    const mapped = Object.fromEntries(
      Object.entries(events ?? {}).map(([key, handler]) => [`on${capitalize(key)}`, handler]),
    );
    const userUpdateOpen = events?.['update:open'];
    const userDischarge = dischargeEvent ? events?.[dischargeEvent] : undefined;
    const built: Record<string, unknown> = {
      ...mapped,
      [`onUpdate:${openKey}`]: (open: boolean) => {
        userUpdateOpen?.(open);
        if (!open) close();
      },
    };
    if (dischargeEvent) {
      built[`on${capitalize(dischargeEvent)}`] = (...args: unknown[]) => {
        userDischarge?.(...args);
        finishClose();
      };
    }
    return built;
  };

const createStateBuilder =
  (
    defaults: Record<string, unknown>,
    baseProps: Record<string, unknown> | undefined,
    openKey: string,
    buildEvents: (events?: OverlayEvents) => Record<string, unknown>,
  ) =>
  (props: unknown, events?: OverlayEvents): Record<string, unknown> => ({
    ...defaults,
    ...baseProps,
    ...(props as Record<string, unknown> | undefined),
    ...buildEvents(events),
    [openKey]: true,
  });

const mountOverlay = <P extends object>(
  options: OpenOverlayOptions<P>,
  state: Ref<Record<string, unknown>>,
  slots: Ref<Record<string, (...args: unknown[]) => unknown> | undefined>,
): { host: HTMLElement; app: ReturnType<typeof createApp> } => {
  const target = resolveOverlayContainer(options.kind ?? 'overlay', options.appendTo);
  const host = document.createElement('div');
  (typeof target === 'string' ? document.body : target).appendChild(host);
  const app = createApp({ render: () => h(options.component, state.value, slots.value) });
  app.mount(host);
  return { host, app };
};

interface OverlayLifecycleOptions {
  destroyOnClose: boolean;
  dischargeEvent: string | null;
  closeTimeout: number;
  mounted: () => boolean;
  unmount: () => void;
  open: (value: boolean) => void;
}

/**
 * 浮层生命周期：`show` 置为打开，`close` 触发离场，`finishClose` 收尾，
 * `destroy` 立即卸载；离场事件与兜底计时都在此收口。
 */
const createOverlayLifecycle = (options: OverlayLifecycleOptions) => {
  let visible = false;
  let closing = false;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let onClose: (() => void) | undefined;

  const clearTimer = (): void => {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = null;
  };

  const finishClose = (): void => {
    if (!closing) return;
    closing = false;
    clearTimer();
    visible = false;
    if (options.destroyOnClose) options.unmount();
    const callback = onClose;
    onClose = undefined;
    callback?.();
  };

  const close = (): void => {
    if (!options.mounted() || !visible || closing) return;
    closing = true;
    options.open(false);
    if (!options.dischargeEvent) {
      void nextTick(finishClose);
      return;
    }
    closeTimer = setTimeout(finishClose, options.closeTimeout);
  };

  const show = (): void => {
    visible = true;
    closing = false;
  };

  const destroy = (): void => {
    clearTimer();
    visible = false;
    closing = false;
    options.unmount();
  };

  return {
    close,
    finishClose,
    show,
    destroy,
    setOnClose: (callback: (() => void) | undefined): void => {
      onClose = callback;
    },
    get visible() {
      return visible;
    },
  };
};

/**
 * 创建可复用的命令式浮层控制器：
 * 实例只挂载一次，`show` 重置默认值并重新绑事件，`close` 等待离场后按配置销毁。
 */
export const createOverlay = <P extends object>(
  options: OpenOverlayOptions<P>,
): OverlayController<P> => {
  const openKey = options.openKey ?? 'open';
  const dischargeEvent = options.dischargeEvent === undefined ? 'closed' : options.dischargeEvent;
  const state = shallowRef<Record<string, unknown>>({});
  const slots = shallowRef<Record<string, (...args: unknown[]) => unknown> | undefined>(
    options.slots,
  );
  let host: HTMLElement | null = null;
  let app: ReturnType<typeof createApp> | null = null;

  const unmount = (): void => {
    app?.unmount();
    app = null;
    host?.remove();
    host = null;
    state.value = {};
  };

  const lifecycle = createOverlayLifecycle({
    destroyOnClose: options.destroyOnClose ?? true,
    dischargeEvent,
    closeTimeout: options.closeTimeout ?? 350,
    mounted: () => Boolean(app),
    unmount,
    open: (value) => {
      state.value = { ...state.value, [openKey]: value };
    },
  });
  const buildEvents = createEventsBuilder(
    openKey,
    dischargeEvent,
    lifecycle.close,
    lifecycle.finishClose,
  );
  const buildState = createStateBuilder(
    componentDefaults(options.component),
    options.props as Record<string, unknown> | undefined,
    openKey,
    buildEvents,
  );

  const show = (showOptions: ShowOverlayOptions<P> = {}): void => {
    if (typeof document === 'undefined') return;
    lifecycle.setOnClose(showOptions.onClose ?? options.onClose);
    slots.value = showOptions.slots ?? options.slots;
    state.value = buildState(showOptions.props, showOptions.events ?? options.events);
    if (!host || !app) {
      const mounted = mountOverlay(options, state, slots);
      host = mounted.host;
      app = mounted.app;
    }
    lifecycle.show();
  };

  const update = (next: Partial<P>): void => {
    state.value = { ...state.value, ...(next as Record<string, unknown>) };
  };

  return {
    show,
    update,
    close: lifecycle.close,
    destroy: lifecycle.destroy,
    get mounted() {
      return Boolean(app);
    },
    get visible() {
      return lifecycle.visible;
    },
  };
};

/**
 * 命令式打开浮层，挂到 `uilo-overlay-container--<kind>` 或单次 `appendTo`。
 * 组件请求关闭后等待 `closed` 离场事件（默认兜底 350ms）再卸载。
 */
export const openOverlay = <P extends object>(options: OpenOverlayOptions<P>): OverlayHandle<P> => {
  if (typeof document === 'undefined') {
    return { update: () => undefined, close: () => undefined, destroy: () => undefined };
  }
  const controller = createOverlay(options);
  controller.show({ onClose: options.onClose });
  return {
    update: controller.update,
    close: controller.close,
    destroy: controller.destroy,
  };
};

let scrollLockCount = 0;
let scrollSnapshot: { overflow: string; paddingRight: string } | null = null;

/** 锁定 body 滚动；返回释放函数，支持嵌套浮层计数。 */
export const lockBodyScroll = (): (() => void) => {
  if (typeof document === 'undefined') return () => undefined;
  if (scrollLockCount === 0) {
    const body = document.body;
    scrollSnapshot = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const gap = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (gap > 0) body.style.paddingRight = `${gap}px`;
  }
  scrollLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0 && scrollSnapshot) {
      document.body.style.overflow = scrollSnapshot.overflow;
      document.body.style.paddingRight = scrollSnapshot.paddingRight;
      scrollSnapshot = null;
    }
  };
};

/** 浮层打开时锁定页面滚动。 */
export const useScrollLock = (active: MaybeRefOrGetter<boolean>): void => {
  let release: (() => void) | null = null;
  watch(
    () => toValue(active),
    (locked) => {
      if (locked) release = lockBodyScroll();
      else {
        release?.();
        release = null;
      }
    },
    { immediate: true },
  );
  onBeforeUnmount(() => {
    release?.();
    release = null;
  });
};
