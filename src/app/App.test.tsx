import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './App';

it('starts without an error', async () => {
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<App />);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(screen.queryByText(/Unexpected Application Error|Something went wrong/)).toBeNull();
  expect(errors.mock.calls.flat().join(' ')).not.toMatch(/No QueryClient|must be used within|needs \w+Provider/i);
  errors.mockRestore();
});
