declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;

  export default component;
}

declare module '@inertiajs/vue3' {
  export const router: {
    visit: (url: string, options?: Record<string, unknown>) => void;
    replace: <TProps extends object>(options: {
      preserveState?: boolean;
      preserveScroll?: boolean;
      props?: (currentProps: TProps) => TProps;
      onFinish?: () => void;
    }) => void;
  };
}
