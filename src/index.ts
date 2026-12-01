export * from './runtime';
import {
  computed,
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

/**
 * 浮层挂载目标：元素、选择器或 null（默认 overlay 容器）。
 * @en Overlay target: element, selector, or null for the default overlay container.
 */
export type OverlayTarget = HTMLElement | string | null | undefined;

const OVERLAY_ROOT_CLASS = 'uilo-overlay-root';
const OVERLAY_CONTAINER_CLASS = 'uilo-overlay-container';
const containers = new Map<string, HTMLElement>();
const usedContainers = new WeakSet<HTMLElement>();
/**
 * 容器回收代数：容器被移除时递增，让依赖它的 Teleport 目标重新解析，
 * 否则组件会继续把内容渲染进已脱离文档的旧容器。
 */
const containerEpoch = ref(0);
let autoRoot: HTMLElement | null = null;
let defaultTarget: OverlayTarget = null;
let observer: MutationObserver | null = null;
let observedRoot: HTMLElement | null = null;

const resolveTarget = (target: OverlayTarget): HTMLElement | null => {
  if (!target) return null;
  const element = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  return element ?? null;
};

const recycleContainer = (kind: string, container: HTMLElement): void => {
  containers.delete(kind);
  container.remove();
  containerEpoch.value += 1;
};

/** 清理空容器；自动创建的根节点空了也一并移除，用户提供的根保留。 */
const watchRoot = (node: HTMLElement, auto: boolean): void => {
  observer?.disconnect();
  observedRoot = node;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const cleanup = (): void => {
    timer = null;
    if (!node.isConnected) return;
    for (const [kind, container] of containers) {
      if (!container.isConnected) {
        recycleContainer(kind, container);
        continue;
      }
      // 只清理曾经挂过内容的容器；刚创建、Teleport 尚未插入的空容器不能删。
      if (usedContainers.has(container) && container.childElementCount === 0) {
        recycleContainer(kind, container);
      }
    }
    if (auto && node.childElementCount === 0) {
      node.remove();
      if (autoRoot === node) autoRoot = null;
      observer?.disconnect();
      observer = null;
      observedRoot = null;
    }
  };
  observer = new MutationObserver(() => {
    for (const container of containers.values()) {
      if (container.childElementCount > 0) usedContainers.add(container);
    }
    // Teleport 在渲染后异步插入内容，延迟一拍再清理，避免误删刚创建的空容器。
    if (timer) clearTimeout(timer);
    timer = setTimeout(cleanup, 0);
  });
  observer.observe(node, { childList: true, subtree: true });
};

/** 解析挂载根：用户配置的元素优先，否则使用 body 下自动创建的 overlay 根节点。 */
const getRoot = (): HTMLElement => {
  const configured = resolveTarget(defaultTarget);
  if (configured) {
    if (observedRoot !== configured) watchRoot(configured, false);
    return configured;
  }
  if (autoRoot?.isConnected) {
    if (observedRoot !== autoRoot) watchRoot(autoRoot, true);
    return autoRoot;
  }
  autoRoot = document.createElement('div');
  autoRoot.className = OVERLAY_ROOT_CLASS;
  autoRoot.dataset.uiloOverlayRoot = '';
  document.body.appendChild(autoRoot);
  watchRoot(autoRoot, true);
  return autoRoot;
};

/**
 * 修改全局默认挂载点：
 * - 传元素 / 选择器：用户自行把这个元素放进文档流，浮层容器直接挂到它下面；
 * - 传 null：恢复 body 下的自动根节点。
 */
export const setDefaultOverlayContainer = (target: OverlayTarget): void => {
  defaultTarget = target ?? null;
  const configured = resolveTarget(defaultTarget);
  if (configured) {
    for (const container of containers.values()) {
      if (container.isConnected) configured.appendChild(container);
    }
    if (autoRoot?.isConnected) autoRoot.remove();
    autoRoot = null;
    watchRoot(configured, false);
    return;
  }
  if (!autoRoot || !autoRoot.isConnected) {
    autoRoot = document.createElement('div');
    autoRoot.className = OVERLAY_ROOT_CLASS;
    autoRoot.dataset.uiloOverlayRoot = '';
    document.body.appendChild(autoRoot);
  }
  for (const container of containers.values()) {
    if (container.isConnected) autoRoot.appendChild(container);
  }
  watchRoot(autoRoot, true);
};

/** 读取全局默认挂载点。 */
export const getDefaultOverlayContainer = (): OverlayTarget => defaultTarget;

/**
 * 解析挂载位置：单次 target 优先，其次全局挂载点下的类型容器。
 * 自动模式 DOM：`<div class="uilo-overlay-root"><div class="uilo-overlay-container uilo-overlay-container--dialog" data-uilo-overlay="dialog"><div class="u-dialog">…</div></div></div>`。
 * SSR 下返回 'body'，由 Teleport 自行处理。
 */
export const resolveOverlayContainer = (
  kind: string,
  target?: OverlayTarget,
): HTMLElement | string => {
  if (typeof document === 'undefined') return 'body';
  const direct = resolveTarget(target);
  if (direct) return direct;
  const existing = containers.get(kind);
  if (existing?.isConnected) return existing;
  const container = document.createElement('div');
  container.className = `${OVERLAY_CONTAINER_CLASS} ${OVERLAY_CONTAINER_CLASS}--${kind}`;
  container.dataset.uiloOverlay = kind;
  getRoot().appendChild(container);
  containers.set(kind, container);
  return container;
};

/**
 * 响应式挂载目标：容器被回收后重新解析，保证 Teleport 始终指向已挂载的容器。
 * @en Reactive overlay target that re-resolves after its container is recycled.
 */
export const useOverlayContainer = (
  kind: string,
  target?: MaybeRefOrGetter<OverlayTarget>,
): ComputedRef<HTMLElement | string> =>
  computed(() => {
    void containerEpoch.value;
    return resolveOverlayContainer(kind, target === undefined ? undefined : toValue(target));
  });

/** 获取指定类型的 overlay 容器（懒创建）；SSR 下返回 null。 */
export const getOverlayContainer = (kind: string, target?: OverlayTarget): HTMLElement | null => {
  if (typeof document === 'undefined') return null;
  const container = resolveOverlayContainer(kind, target);
  return typeof container === 'string' ? null : container;
};

/** 手动释放指定类型的容器；自动根为空时一并移除。 */
export const releaseOverlayContainer = (kind: string): void => {
  const container = containers.get(kind);
  if (!container) return;
  recycleContainer(kind, container);
  if (autoRoot?.isConnected && autoRoot.childElementCount === 0) {
    autoRoot.remove();
    autoRoot = null;
    observer?.disconnect();
    observer = null;
    observedRoot = null;
  }
};

/** 获取当前挂载根（自动根或用户提供的元素）；SSR 下返回 null。 */
export const getOverlayRoot = (): HTMLElement | null => {
  if (typeof document === 'undefined') return null;
  return getRoot();
};

/** 浮层放置方向。 */
export type Placement = 'top' | 'bottom' | 'left' | 'right';

export interface AnchorOptions {
  /** 与触发元素的间距。 */
  offset?: number;
  /** 打开状态版本号；变化时重新计算坐标。 */
  version?: Ref<number>;
  /** 浮层尺寸；用于视口边缘翻转与偏移。 */
  panelSize?: Ref<{ width: number; height: number }>;
  /** 是否允许触底后自动翻转，默认 true。 */
  adaptive?: MaybeRefOrGetter<boolean>;
  /** 与视口边缘的最小间距。 */
  viewportPadding?: number;
}

const clampValue = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

const anchorBase = (): Record<string, string> => ({
  position: 'fixed',
  zIndex: 'var(--uilo-z-floating, 2000)',
});

const fallbackAnchorStyle = (
  placement: Placement,
  rect: DOMRect,
  offset: number,
): Record<string, string> => {
  const base = anchorBase();
  if (placement === 'top') {
    return {
      ...base,
      left: `${rect.left}px`,
      top: `${rect.top - offset}px`,
      transform: 'translateY(-100%)',
    };
  }
  if (placement === 'left') {
    return {
      ...base,
      left: `${rect.left - offset}px`,
      top: `${rect.top}px`,
      transform: 'translateX(-100%)',
    };
  }
  if (placement === 'right') {
    return { ...base, left: `${rect.right + offset}px`, top: `${rect.top}px` };
  }
  return { ...base, left: `${rect.left}px`, top: `${rect.bottom + offset}px` };
};

interface AnchorLayout {
  rect: DOMRect;
  width: number;
  height: number;
  offset: number;
  padding: number;
  viewportWidth: number;
  viewportHeight: number;
}

const flipVertical = (side: Placement, layout: AnchorLayout): Placement => {
  const { rect, height, offset, padding, viewportHeight } = layout;
  if (side === 'bottom' && rect.bottom + offset + height > viewportHeight - padding) {
    return rect.top - offset - height >= padding ? 'top' : side;
  }
  if (side === 'top' && rect.top - offset - height < padding) {
    return rect.bottom + offset + height <= viewportHeight - padding ? 'bottom' : side;
  }
  return side;
};

const flipHorizontal = (side: Placement, layout: AnchorLayout): Placement => {
  const { rect, width, offset, padding, viewportWidth } = layout;
  if (side === 'right' && rect.right + offset + width > viewportWidth - padding) {
    return rect.left - offset - width >= padding ? 'left' : side;
  }
  if (side === 'left' && rect.left - offset - width < padding) {
    return rect.right + offset + width <= viewportWidth - padding ? 'right' : side;
  }
  return side;
};

const flipPlacement = (side: Placement, layout: AnchorLayout): Placement =>
  side === 'top' || side === 'bottom' ? flipVertical(side, layout) : flipHorizontal(side, layout);

const verticalStyle = (side: Placement, layout: AnchorLayout): Record<string, string> => {
  const { rect, width, height, offset, padding, viewportWidth, viewportHeight } = layout;
  const base = anchorBase();
  const left = width ? clampValue(rect.left, padding, viewportWidth - width - padding) : rect.left;
  if (side === 'top') {
    const top = clampValue(rect.top - offset, padding + height, viewportHeight - padding);
    return { ...base, left: `${left}px`, top: `${top}px`, transform: 'translateY(-100%)' };
  }
  const top = clampValue(rect.bottom + offset, padding, viewportHeight - height - padding);
  return { ...base, left: `${left}px`, top: `${top}px` };
};

const horizontalStyle = (side: Placement, layout: AnchorLayout): Record<string, string> => {
  const { rect, width, height, offset, padding, viewportWidth, viewportHeight } = layout;
  const base = anchorBase();
  const top = height ? clampValue(rect.top, padding, viewportHeight - height - padding) : rect.top;
  if (side === 'left') {
    const left = clampValue(rect.left - offset, padding + width, viewportWidth - padding);
    return { ...base, left: `${left}px`, top: `${top}px`, transform: 'translateX(-100%)' };
  }
  const left = clampValue(rect.right + offset, padding, viewportWidth - width - padding);
  return { ...base, left: `${left}px`, top: `${top}px` };
};

const anchoredStyle = (side: Placement, layout: AnchorLayout): Record<string, string> =>
  side === 'top' || side === 'bottom' ? verticalStyle(side, layout) : horizontalStyle(side, layout);

/** 计算 Teleport 浮层的 fixed 定位。 */
export const useAnchorStyle = (
  trigger: Ref<HTMLElement | null>,
  placement: Ref<Placement>,
  options: AnchorOptions = {},
): ComputedRef<Record<string, string>> => {
  const offset = options.offset ?? 8;
  const padding = options.viewportPadding ?? 8;
  const viewport = ref(0);
  const bump = (): void => {
    viewport.value += 1;
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', bump, true);
    window.addEventListener('resize', bump);
  }
  onBeforeUnmount(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('scroll', bump, true);
    window.removeEventListener('resize', bump);
  });
  return computed(() => {
    void viewport.value;
    void options.version?.value;
    const el = trigger.value;
    if (!el) return { position: 'fixed', top: '0px', left: '0px' };
    const rect = el.getBoundingClientRect();
    const size = options.panelSize?.value;
    const width = size?.width ?? 0;
    const height = size?.height ?? 0;
    const adaptive = options.adaptive === undefined ? true : toValue(options.adaptive);
    if (!width || !height || !adaptive) return fallbackAnchorStyle(placement.value, rect, offset);
    const layout = {
      rect,
      width,
      height,
      offset,
      padding,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
    return anchoredStyle(flipPlacement(placement.value, layout), layout);
  });
};

export interface DismissOptions {
  /** 是否启用。 */
  active: Ref<boolean>;
  /** 关闭回调。 */
  onDismiss: () => void;
  /** 点击这些元素内部不关闭。 */
  ignore?: Ref<HTMLElement | null>[];
}

/** 点击外部与 Esc 关闭浮层。 */
export const useDismiss = ({ active, onDismiss, ignore = [] }: DismissOptions): void => {
  const canUseDom = (): boolean => typeof window !== 'undefined' && typeof document !== 'undefined';
  const onPointer = (event: MouseEvent): void => {
    const target = event.target as Node | null;
    if (!target) return;
    if (ignore.some((ref) => ref.value?.contains(target))) return;
    onDismiss();
  };
  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') onDismiss();
  };
  const bind = (): void => {
    if (!canUseDom()) return;
    document.addEventListener('mousedown', onPointer, true);
    document.addEventListener('keydown', onKeydown);
  };
  const unbind = (): void => {
    if (!canUseDom()) return;
    document.removeEventListener('mousedown', onPointer, true);
    document.removeEventListener('keydown', onKeydown);
  };
  watch(active, (open) => (open ? bind() : unbind()), { immediate: true });
  onBeforeUnmount(unbind);
};

export * from './z-index';
