<script setup lang="ts">
import { computed } from 'vue';
import { useTableConfiguration } from '../../config/tableConfig';
import CommonIcon from '../Common/CommonIcon.vue';

export interface KanbanViewSwitcherProps {
  activeView?: string;
  availableViews?: string[];
}

const props = withDefaults(defineProps<KanbanViewSwitcherProps>(), {
  activeView: 'table',
  availableViews: () => ['table', 'kanban'],
});

const emit = defineEmits<{
  'update:activeView': [view: string];
  change: [view: string];
}>();

const tableConfig = useTableConfiguration();

const isAvailable = computed((): boolean => {
  return Array.isArray(props.availableViews) && props.availableViews.length > 1;
});

const selectView = (view: string): void => {
  if (view === props.activeView) {
    return;
  }
  emit('update:activeView', view);
  emit('change', view);
};

const handleKeyDown = (event: KeyboardEvent, currentIndex: number): void => {
  const views = props.availableViews;
  if (!views || views.length <= 1) {
    return;
  }

  let nextIndex = currentIndex;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault();
    nextIndex = (currentIndex + 1) % views.length;
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault();
    nextIndex = (currentIndex - 1 + views.length) % views.length;
  } else if (event.key === 'Home') {
    event.preventDefault();
    nextIndex = 0;
  } else if (event.key === 'End') {
    event.preventDefault();
    nextIndex = views.length - 1;
  } else {
    return;
  }

  const nextView = views[nextIndex];
  if (nextView) {
    const tab = (event.currentTarget as HTMLElement | null)?.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex];
    tab?.focus();
    selectView(nextView);
  }
};

const viewLabel = (view: string): string => {
  if (view === 'table') {
    return tableConfig.value.labels.viewTable ?? 'Table';
  }
  if (view === 'kanban') {
    return tableConfig.value.labels.viewKanban ?? 'Kanban';
  }
  return view.charAt(0).toUpperCase() + view.slice(1);
};

const viewIcon = (view: string) => {
  if (view === 'table') {
    return tableConfig.value.icons.viewTable ?? 'heroicons:table-cells';
  }
  if (view === 'kanban') {
    return tableConfig.value.icons.viewKanban ?? 'heroicons:view-columns';
  }
  return null;
};
</script>

<template>
  <div
    v-if="isAvailable"
    :class="tableConfig.classes.viewSwitcher"
    role="tablist"
    :aria-label="tableConfig.labels.viewSwitcher ?? 'View switcher'"
    data-test="kanban-view-switcher"
  >
    <button
      v-for="(view, index) in availableViews"
      :key="view"
      type="button"
      role="tab"
      :aria-selected="activeView === view"
      :tabindex="activeView === view ? 0 : -1"
      :class="[
        tableConfig.classes.viewSwitcherButton,
        activeView === view
          ? tableConfig.classes.viewSwitcherButtonActive
          : tableConfig.classes.viewSwitcherButtonInactive
      ]"
      :data-test="`view-switcher-${view}`"
      @click="selectView(view)"
      @keydown="handleKeyDown($event, index)"
    >
      <CommonIcon
        v-if="viewIcon(view)"
        :icon="viewIcon(view)!"
        class="h-3.5 w-3.5"
        aria-hidden="true"
      />
      <span>{{ viewLabel(view) }}</span>
    </button>
  </div>
</template>
