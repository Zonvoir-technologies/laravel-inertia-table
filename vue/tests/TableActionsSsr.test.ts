// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import TableActions from '../src/components/TableActions.vue';

it('server-renders a row action with a tooltip', async () => {
  const app = createSSRApp({
    render: () => h(TableActions, {
      actions: [{ key: 'edit', label: 'Edit post', type: 'link', url: { url: '/posts/1/edit' } }],
    }),
  });

  const html = await renderToString(app);

  expect(html).toContain('href="/posts/1/edit"');
  expect(html).toContain('Edit post');
});
