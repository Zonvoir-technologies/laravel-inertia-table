declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;

  export default component;
}

declare module '@inertiajs/vue3' {
  export const router: {
    visit: (url: string, options?: Record<string, unknown>) => void;
    replace: (options: {
      preserveState?: boolean;
      preserveScroll?: boolean;
      props?: (currentProps: Record<string, unknown>) => Record<string, unknown>;
      onFinish?: () => void;
    }) => void;
  };
}
