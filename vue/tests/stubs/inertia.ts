export const router = {
  visit: vi.fn(),
  replace: vi.fn((options: { onFinish?: () => void }) => options.onFinish?.()),
};
