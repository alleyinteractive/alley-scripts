/**
 * @jest-environment jsdom
 */
import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import apiFetch from '@wordpress/api-fetch';

import PostList from './post-list';

jest.mock('@wordpress/api-fetch', () => ({ __esModule: true, default: jest.fn() }));
// The default result card needs the whole block editor. These tests use `searchRender` instead.
jest.mock('./post', () => ({ __esModule: true, default: () => null }));

interface PendingRequest {
  path: string;
  signal: AbortSignal;
  respond: (titles: string[], totalPages?: number) => Promise<void>;
  fail: () => Promise<void>;
}

const BASE_URL = '/wp/v2/search?type=post';

let requests: PendingRequest[] = [];
let container: HTMLDivElement;
let root: Root;

const render = (props = {}) => act(() => {
  root.render(
    <PostList
      baseUrl={BASE_URL}
      setSelected={() => {}}
      searchRender={(post: any) => <span>{post.title}</span>}
      {...props}
    />,
  );
});

const type = (value: string) => act(() => {
  const input = container.querySelector('input') as HTMLInputElement;
  // Use the native setter so that React sees the change.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});

const wait = (ms: number) => act(() => {
  jest.advanceTimersByTime(ms);
});

const results = () => Array.from(container.querySelectorAll('li')).map((li) => li.textContent);
const isLoading = () => container.querySelector('.components-spinner') !== null;
const last = () => requests[requests.length - 1];
const searchOf = ({ path }: PendingRequest) => new URL(path, 'https://example.com').searchParams.get('search');
const loadMoreButton = () => Array.from(container.querySelectorAll('button'))
  .find((button) => button.textContent === 'Load More');

beforeEach(async () => {
  // @ts-ignore
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  requests = [];

  // Responses ignore the abort signal, so a canceled request can still finish.
  (apiFetch as unknown as jest.Mock).mockImplementation(
    ({ path, signal }) => new Promise((resolve, reject) => {
      requests.push({
        path,
        signal,
        respond: (titles, totalPages = 1) => act(async () => {
          resolve({
            headers: { get: () => String(totalPages) },
            json: async () => titles.map((title) => ({ id: title, title })),
          });
        }),
        fail: () => act(async () => {
          reject(new DOMException('Aborted', 'AbortError'));
        }),
      });
    }),
  );

  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  render();
  await last().respond(['Default']);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

describe('PostList search', () => {
  it('loads the default list once, without a delay', () => {
    expect(requests).toHaveLength(1);
    expect(searchOf(requests[0])).toBeNull();
    expect(results()).toEqual(['Default']);
  });

  it('sends one request, 500 ms after the last change', () => {
    ['Jam', 'Jame', 'James'].forEach((value) => {
      type(value);
      wait(499);
    });
    expect(requests).toHaveLength(1);

    wait(1);
    expect(requests).toHaveLength(2);
    expect(searchOf(last())).toBe('James');
  });

  it('uses the debounceDelay prop', () => {
    render({ debounceDelay: 50 });
    type('James');
    wait(49);
    expect(requests).toHaveLength(1);

    wait(1);
    expect(requests).toHaveLength(2);
  });

  it('removes the old results and shows the loading state during the delay', async () => {
    type('James');
    expect(results()).toEqual([]);
    expect(isLoading()).toBe(true);

    wait(500);
    await last().respond(['James Bond']);
    expect(results()).toEqual(['James Bond']);
    expect(isLoading()).toBe(false);
  });

  it('aborts the request in flight as soon as the text changes', async () => {
    type('James');
    wait(500);
    const stale = last();

    type('James Bond');
    expect(stale.signal.aborted).toBe(true);

    await stale.fail();
    expect(isLoading()).toBe(true);
  });

  it('never shows the results of a canceled request', async () => {
    type('James');
    wait(500);
    const stale = last();

    type('James Bond');
    await stale.respond(['Stale']);
    expect(results()).toEqual([]);

    wait(500);
    await last().respond(['Current']);
    expect(results()).toEqual(['Current']);
  });

  it('does not search for fewer than three characters', () => {
    type('James');
    type('Ja');
    wait(1000);

    expect(requests).toHaveLength(1);
    expect(results()).toEqual([]);
    expect(isLoading()).toBe(false);
  });

  it('loads the default list right away when the text is cleared', () => {
    type('James');
    type('');
    expect(requests).toHaveLength(2);
    expect(searchOf(last())).toBeNull();

    wait(1000);
    expect(requests).toHaveLength(2);
  });

  it('uses the new URL when it changes during the delay', () => {
    type('James');
    render({ baseUrl: '/wp/v2/search?type=other' });
    wait(1000);

    expect(requests).toHaveLength(2);
    expect(last().path).toContain('type=other');
    expect(searchOf(last())).toBe('James');
  });

  it('adds the next page to the current results without a delay', async () => {
    type('James');
    wait(500);
    await last().respond(['One'], 2);

    act(() => loadMoreButton()?.click());
    expect(requests).toHaveLength(3);
    expect(last().path).toContain('page=2');

    await last().respond(['Two'], 2);
    expect(results()).toEqual(['One', 'Two']);
    expect(loadMoreButton()).toBeUndefined();
  });

  it('cancels the pending search on unmount', () => {
    type('James');
    act(() => root.render(null));
    wait(1000);
    expect(requests).toHaveLength(1);
  });
});
