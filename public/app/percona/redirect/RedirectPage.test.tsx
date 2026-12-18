import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom-v5-compat';

import RedirectPage from './RedirectPage';

jest.mock('app/core/components/Page/Page', () => ({
  Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const replace = jest.fn();

describe('RedirectPage', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'location', { value: { replace }, writable: true });
  });

  beforeEach(() => {
    replace.mockClear();
  });

  it.each([
    ['/alerting/alerts', '/pmm-ui/alerting/alerts'],
    ['/alerting/alert-rule-templates', '/pmm-ui/alerting/alert-rule-templates'],
    [
      '/alerting/new-from-template?template=pmm_mysql_down&returnTo=%2Falerting%2Flist',
      '/pmm-ui/alerting/new-from-template?template=pmm_mysql_down&returnTo=%2Falerting%2Flist',
    ],
  ])('redirects %s to %s', (path, target) => {
    render(
      <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <RedirectPage />
      </MemoryRouter>
    );

    expect(replace).toHaveBeenCalledWith(target);
  });
});
