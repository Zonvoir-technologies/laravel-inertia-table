import { mount } from '@vue/test-utils';
import { defineComponent, ref } from 'vue';
import { useScrollContainerLock } from '../../src/composables/useScrollContainerLock';

describe('useScrollContainerLock', () => {
  const Harness = defineComponent({
    setup() {
      const triggerRef = ref<HTMLElement | null>(null);
      const scrollLock = useScrollContainerLock(triggerRef, () => '.scroll-lane');

      return { scrollLock, triggerRef };
    },
    template: `
      <div class="scroll-lane" style="overflow-y: auto; overscroll-behavior-y: auto">
        <button ref="triggerRef">Open</button>
      </div>
    `,
  });

  it('locks only the nearest configured container and restores its styles', () => {
    const wrapper = mount(Harness, { attachTo: document.body });
    const lane = wrapper.get('.scroll-lane').element as HTMLElement;

    wrapper.vm.scrollLock.lock();

    expect(lane.style.overflowY).toBe('hidden');
    expect(lane.style.overscrollBehaviorY).toBe('contain');
    expect(lane.style.scrollbarGutter).toBe('stable');

    const wheel = new WheelEvent('wheel', { cancelable: true });
    lane.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);

    wrapper.vm.scrollLock.unlock();

    expect(lane.style.overflowY).toBe('auto');
    expect(lane.style.overscrollBehaviorY).toBe('auto');
    expect(lane.style.scrollbarGutter).toBe('');
  });
});
