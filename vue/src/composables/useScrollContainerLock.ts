import { onBeforeUnmount, type Ref } from 'vue';

export type ScrollContainerLock = {
  lock: () => void;
  unlock: () => void;
};

export function useScrollContainerLock(
  triggerRef: Ref<HTMLElement | null>,
  selector: () => string | undefined,
): ScrollContainerLock {
  let lockedElement: HTMLElement | null = null;
  let originalOverflowY = '';
  let originalOverscrollBehaviorY = '';
  let originalScrollbarGutter = '';

  const preventScroll = (event: Event): void => {
    event.preventDefault();
  };

  const unlock = (): void => {
    if (!lockedElement) return;

    lockedElement.style.overflowY = originalOverflowY;
    lockedElement.style.overscrollBehaviorY = originalOverscrollBehaviorY;
    lockedElement.style.scrollbarGutter = originalScrollbarGutter;
    lockedElement.removeEventListener('wheel', preventScroll);
    lockedElement.removeEventListener('touchmove', preventScroll);
    lockedElement = null;
  };

  const lock = (): void => {
    unlock();

    const targetSelector = selector();
    const target = targetSelector ? triggerRef.value?.closest<HTMLElement>(targetSelector) : null;
    if (!target) return;

    lockedElement = target;
    originalOverflowY = target.style.overflowY;
    originalOverscrollBehaviorY = target.style.overscrollBehaviorY;
    originalScrollbarGutter = target.style.scrollbarGutter;

    target.style.scrollbarGutter = 'stable';
    target.style.overscrollBehaviorY = 'contain';
    target.style.overflowY = 'hidden';
    target.addEventListener('wheel', preventScroll, { passive: false });
    target.addEventListener('touchmove', preventScroll, { passive: false });
  };

  onBeforeUnmount(unlock);

  return { lock, unlock };
}
