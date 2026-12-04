import {
  computed,
  onBeforeUnmount,
  ref,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

/** 浮层相对触发元素的方向。
 * @en Side of the floating layer relative to its trigger.
 */
export type AnchorSide = 'top' | 'bottom' | 'left' | 'right';

/** 旧版方向类型，保留以兼容既有调用。
 * @en Legacy side type kept for compatibility.
 */
export type Placement = AnchorSide;

/** 沿主轴的对齐方式。
 * @en Alignment along the main axis.
 */
export type AnchorAlign = 'start' | 'center' | 'end';

/** 方向与对齐的组合，如 `top`、`bottom-start`。
 * @en Side with optional alignment, e.g. `top`, `bottom-start`.
 */
export type AnchorPlacement = AnchorSide | `${AnchorSide}-${AnchorAlign}`;

/** 空间不足时的翻转策略：按是否溢出，或按两侧空间大小。
 * @en Flip strategy: on overflow, or by comparing available space.
 */
export type AnchorFlip = 'overflow' | 'space';

export interface AnchorOptions {
  /** 与触发元素的间距。
   * @en Distance from the trigger.
   */
  offset?: MaybeRefOrGetter<number>;
  /** 打开状态版本号；变化时重新计算坐标。
   * @en Open-state version; changing it recomputes the position.
   */
  version?: Ref<number>;
  /** 浮层尺寸；用于视口边缘翻转与偏移。
   * @en Floating layer size used for viewport flipping and offsets.
   */
  panelSize?: Ref<{ width: number; height: number }>;
  /** 是否允许自动翻转，默认 true。
   * @en Whether flipping is allowed; defaults to true.
   */
  adaptive?: MaybeRefOrGetter<boolean>;
  /** 与视口边缘的最小间距，默认 8。
   * @en Minimum distance from the viewport edge; defaults to 8.
   */
  viewportPadding?: MaybeRefOrGetter<number>;
  /** 翻转策略，默认 `overflow`。
   * @en Flip strategy; defaults to `overflow`.
   */
  flip?: MaybeRefOrGetter<AnchorFlip>;
  /** 是否计算箭头在主轴上相对浮层边缘的偏移。
   * @en Whether to compute the arrow offset along the main axis.
   */
  arrow?: MaybeRefOrGetter<boolean>;
}

export interface AnchorLayout {
  /** fixed 定位样式。
   * @en Fixed-position styles.
   */
  style: Record<string, string>;
  /** 实际使用的方向（可能已翻转）。
   * @en The side actually used, possibly flipped.
   */
  side: AnchorSide;
  /** 实际使用的对齐方式。
   * @en The alignment actually used.
   */
  align: AnchorAlign;
  /** 箭头主轴偏移，未启用箭头时为 undefined。
   * @en Arrow offset on the main axis; undefined when disabled.
   */
  arrow: string | undefined;
}

interface AnchorLayoutInput {
  rect: DOMRect;
  width: number;
  height: number;
  offset: number;
  padding: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface ParsedPlacement {
  side: AnchorSide;
  align: AnchorAlign;
}

const defaultOffset = 8;
const defaultPadding = 8;
const arrowInset = 12;

const clampValue = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

const parsePlacement = (placement: AnchorPlacement): ParsedPlacement => {
  const [side, align = 'center'] = placement.split('-') as [AnchorSide, AnchorAlign?];
  return { side, align: align ?? 'center' };
};

const anchorBase = (): Record<string, string> => ({
  position: 'fixed',
  zIndex: 'var(--uilo-z-floating)',
});

const clampLeft = ({ rect, width, padding, viewportWidth }: AnchorLayoutInput): number =>
  width ? clampValue(rect.left, padding, viewportWidth - width - padding) : rect.left;

const clampTop = ({ rect, height, padding, viewportHeight }: AnchorLayoutInput): number =>
  height ? clampValue(rect.top, padding, viewportHeight - height - padding) : rect.top;

const alignedLeft = (input: AnchorLayoutInput, align: AnchorAlign): number => {
  if (align === 'start') return clampLeft(input);
  const center = input.rect.left + input.rect.width / 2 - input.width / 2;
  if (align === 'end')
    return clampValue(
      input.rect.right - input.width,
      input.padding,
      input.viewportWidth - input.width - input.padding,
    );
  return clampValue(center, input.padding, input.viewportWidth - input.width - input.padding);
};

const alignedTop = (input: AnchorLayoutInput, align: AnchorAlign): number => {
  if (align === 'start') return clampTop(input);
  const center = input.rect.top + input.rect.height / 2 - input.height / 2;
  if (align === 'end')
    return clampValue(
      input.rect.bottom - input.height,
      input.padding,
      input.viewportHeight - input.height - input.padding,
    );
  return clampValue(center, input.padding, input.viewportHeight - input.height - input.padding);
};

const fallbackStyle = (side: AnchorSide, rect: DOMRect, offset: number): Record<string, string> => {
  const base = anchorBase();
  if (side === 'top') {
    return {
      ...base,
      left: `${rect.left}px`,
      top: `${rect.top - offset}px`,
      transform: 'translateY(-100%)',
    };
  }
  if (side === 'left') {
    return {
      ...base,
      left: `${rect.left - offset}px`,
      top: `${rect.top}px`,
      transform: 'translateX(-100%)',
    };
  }
  if (side === 'right') {
    return { ...base, left: `${rect.right + offset}px`, top: `${rect.top}px` };
  }
  return { ...base, left: `${rect.left}px`, top: `${rect.bottom + offset}px` };
};

const flipVertical = (side: AnchorSide, input: AnchorLayoutInput): AnchorSide => {
  const { rect, height, offset, padding, viewportHeight } = input;
  if (side === 'bottom' && rect.bottom + offset + height > viewportHeight - padding) {
    return rect.top - offset - height >= padding ? 'top' : side;
  }
  if (side === 'top' && rect.top - offset - height < padding) {
    return rect.bottom + offset + height <= viewportHeight - padding ? 'bottom' : side;
  }
  return side;
};

const flipHorizontal = (side: AnchorSide, input: AnchorLayoutInput): AnchorSide => {
  const { rect, width, offset, padding, viewportWidth } = input;
  if (side === 'right' && rect.right + offset + width > viewportWidth - padding) {
    return rect.left - offset - width >= padding ? 'left' : side;
  }
  if (side === 'left' && rect.left - offset - width < padding) {
    return rect.right + offset + width <= viewportWidth - padding ? 'right' : side;
  }
  return side;
};

const flipByOverflow = (side: AnchorSide, input: AnchorLayoutInput): AnchorSide =>
  side === 'top' || side === 'bottom' ? flipVertical(side, input) : flipHorizontal(side, input);

const oppositeSide = (side: AnchorSide): AnchorSide => {
  if (side === 'top') return 'bottom';
  if (side === 'bottom') return 'top';
  if (side === 'left') return 'right';
  return 'left';
};

/** 两侧空间都不足时，翻到空间更大的一侧。 */
const flipBySpace = (side: AnchorSide, input: AnchorLayoutInput): AnchorSide => {
  const { rect, width, height, offset, viewportWidth, viewportHeight } = input;
  const space: Record<AnchorSide, number> = {
    top: rect.top,
    bottom: viewportHeight - rect.bottom,
    left: rect.left,
    right: viewportWidth - rect.right,
  };
  const required = side === 'top' || side === 'bottom' ? height + offset : width + offset;
  const opposite = oppositeSide(side);
  if (space[side] < required && space[opposite] > space[side]) return opposite;
  return side;
};

const resolveSide = (side: AnchorSide, input: AnchorLayoutInput, flip: AnchorFlip): AnchorSide =>
  flip === 'space' ? flipBySpace(side, input) : flipByOverflow(side, input);

const arrowOffset = (
  side: AnchorSide,
  input: AnchorLayoutInput,
  left: number,
  top: number,
): string => {
  const { rect, width, height } = input;
  const raw =
    side === 'top' || side === 'bottom'
      ? rect.left + rect.width / 2 - left
      : rect.top + rect.height / 2 - top;
  const max =
    side === 'top' || side === 'bottom' ? Math.max(16, width - 12) : Math.max(16, height - 12);
  return `${clampValue(raw, arrowInset, max)}px`;
};

const positioned = (side: AnchorSide, align: AnchorAlign, input: AnchorLayoutInput) => {
  const base = anchorBase();
  if (side === 'top' || side === 'bottom') {
    const left = alignedLeft(input, align);
    const top =
      side === 'top'
        ? clampValue(
            input.rect.top - input.offset,
            input.padding + input.height,
            input.viewportHeight - input.padding,
          )
        : clampValue(
            input.rect.bottom + input.offset,
            input.padding,
            input.viewportHeight - input.height - input.padding,
          );
    const transform: Record<string, string> =
      side === 'top' ? { transform: 'translateY(-100%)' } : {};
    return { style: { ...base, left: `${left}px`, top: `${top}px`, ...transform }, left, top };
  }
  const top = alignedTop(input, align);
  const left =
    side === 'left'
      ? clampValue(
          input.rect.left - input.offset,
          input.padding + input.width,
          input.viewportWidth - input.padding,
        )
      : clampValue(
          input.rect.right + input.offset,
          input.padding,
          input.viewportWidth - input.width - input.padding,
        );
  const transform: Record<string, string> =
    side === 'left' ? { transform: 'translateX(-100%)' } : {};
  return { style: { ...base, left: `${left}px`, top: `${top}px`, ...transform }, left, top };
};

const emptyLayout = (parsed: ParsedPlacement): AnchorLayout => ({
  style: { position: 'fixed', top: '0px', left: '0px' },
  side: parsed.side,
  align: parsed.align,
  arrow: undefined,
});

const fallbackLayout = (parsed: ParsedPlacement, rect: DOMRect, offset: number): AnchorLayout => ({
  style: fallbackStyle(parsed.side, rect, offset),
  side: parsed.side,
  align: parsed.align,
  arrow: undefined,
});

const isAdaptive = (options: AnchorOptions): boolean =>
  options.adaptive === undefined ? true : toValue(options.adaptive);

const resolveOffset = (options: AnchorOptions): number => toValue(options.offset) ?? defaultOffset;

const resolvePadding = (options: AnchorOptions): number =>
  toValue(options.viewportPadding) ?? defaultPadding;

const resolveFlip = (options: AnchorOptions): AnchorFlip => toValue(options.flip) ?? 'overflow';

const hasPanelSize = (
  size: { width: number; height: number } | undefined,
): size is { width: number; height: number } =>
  size !== undefined && size.width > 0 && size.height > 0;

const computeArrow = (
  options: AnchorOptions,
  side: AnchorSide,
  input: AnchorLayoutInput,
  position: { left: number; top: number },
): string | undefined =>
  toValue(options.arrow) ? arrowOffset(side, input, position.left, position.top) : undefined;

const createInput = (
  rect: DOMRect,
  size: { width: number; height: number },
  offset: number,
  padding: number,
): AnchorLayoutInput => ({
  rect,
  width: size.width,
  height: size.height,
  offset,
  padding,
  viewportWidth: window.innerWidth,
  viewportHeight: window.innerHeight,
});

const computeLayout = (
  trigger: HTMLElement | null,
  placement: AnchorPlacement,
  options: AnchorOptions,
): AnchorLayout => {
  const parsed = parsePlacement(placement);
  const offset = resolveOffset(options);
  if (!trigger) return emptyLayout(parsed);
  const rect = trigger.getBoundingClientRect();
  const size = options.panelSize?.value;
  if (!hasPanelSize(size) || !isAdaptive(options)) {
    return fallbackLayout(parsed, rect, offset);
  }
  const input = createInput(rect, size, offset, resolvePadding(options));
  const side = resolveSide(parsed.side, input, resolveFlip(options));
  const { style, left, top } = positioned(side, parsed.align, input);
  return {
    style,
    side,
    align: parsed.align,
    arrow: computeArrow(options, side, input, { left, top }),
  };
};

/** 计算 Teleport 浮层的 fixed 定位、实际方向与箭头偏移。
 * @en Compute fixed positioning, resolved side, and arrow offset for a teleported layer.
 */
export const useAnchorLayout = (
  trigger: Ref<HTMLElement | null>,
  placement: MaybeRefOrGetter<AnchorPlacement>,
  options: AnchorOptions = {},
): ComputedRef<AnchorLayout> => {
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
    return computeLayout(trigger.value, toValue(placement), options);
  });
};

/** 计算 Teleport 浮层的 fixed 定位（兼容旧版：未指定对齐时按起始端对齐）。
 * @en Compute fixed positioning (legacy-compatible: start alignment when unspecified).
 */
export const useAnchorStyle = (
  trigger: Ref<HTMLElement | null>,
  placement: MaybeRefOrGetter<Placement>,
  options: AnchorOptions = {},
): ComputedRef<Record<string, string>> => {
  const aligned = computed(() => `${toValue(placement)}-start` as AnchorPlacement);
  const layout = useAnchorLayout(trigger, aligned, options);
  return computed(() => layout.value.style);
};
