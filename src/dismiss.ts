import { onBeforeUnmount, toValue, watchEffect, type MaybeRefOrGetter, type Ref } from 'vue';

/** 关闭来源。
 * @en Why the layer was dismissed.
 */
export type DismissReason = 'outside' | 'escape';

export interface DismissOptions {
  /** 是否启用。
   * @en Whether dismissal is active.
   */
  active: MaybeRefOrGetter<boolean>;
  /** 关闭回调，附带关闭来源。
   * @en Dismiss callback with the reason.
   */
  onDismiss: (reason: DismissReason) => void;
  /** 点击这些元素内部不关闭。
   * @en Elements whose contents do not dismiss the layer.
   */
  ignore?: Ref<HTMLElement | null>[];
  /** 是否响应外部点击，默认 true。
   * @en Whether outside clicks dismiss; defaults to true.
   */
  outside?: MaybeRefOrGetter<boolean>;
  /** 是否响应 Esc，默认 true。
   * @en Whether Escape dismisses; defaults to true.
   */
  escape?: MaybeRefOrGetter<boolean>;
  /** 外部点击监听事件，默认 `mousedown`。
   * @en Event used for outside clicks; defaults to `mousedown`.
   */
  event?: MaybeRefOrGetter<'mousedown' | 'pointerdown'>;
}

/** 点击外部与 Esc 关闭浮层，SSR 安全。
 * @en Dismiss on outside click or Escape; SSR safe.
 */
export const useDismiss = (options: DismissOptions): void => {
  const canUseDom = (): boolean => typeof window !== 'undefined' && typeof document !== 'undefined';

  const isIgnored = (target: Node): boolean =>
    (options.ignore ?? []).some((ref) => ref.value?.contains(target));

  const onPointer = (event: Event): void => {
    const target = event.target as Node | null;
    if (!target || isIgnored(target)) return;
    options.onDismiss('outside');
  };

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') options.onDismiss('escape');
  };

  let removeOutside: (() => void) | null = null;
  let removeEscape: (() => void) | null = null;

  const unbind = (): void => {
    removeOutside?.();
    removeEscape?.();
    removeOutside = null;
    removeEscape = null;
  };

  const bind = (): void => {
    unbind();
    if (!canUseDom() || !toValue(options.active)) return;
    if (toValue(options.outside ?? true)) {
      const type = toValue(options.event ?? 'mousedown');
      document.addEventListener(type, onPointer, true);
      removeOutside = () => document.removeEventListener(type, onPointer, true);
    }
    if (toValue(options.escape ?? true)) {
      document.addEventListener('keydown', onKeydown);
      removeEscape = () => document.removeEventListener('keydown', onKeydown);
    }
  };

  watchEffect(bind);
  onBeforeUnmount(unbind);
};
