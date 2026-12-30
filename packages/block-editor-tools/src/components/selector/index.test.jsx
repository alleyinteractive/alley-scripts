/** @jest-environment jsdom */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import Selector from './index';

jest.mock('@wordpress/compose', () => ({ useDebounce: (callback) => callback }));
jest.mock('./styles.scss', () => ({}));
jest.mock('@wordpress/components', () => ({}));
jest.mock('@wordpress/api-fetch', () => jest.fn());

test('Selector responds to clicks in the editor canvas and in the parent document', () => {
  global.React = React;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const frame = document.body.appendChild(document.createElement('iframe'));
  const canvas = frame.contentDocument;
  const container = canvas.body.appendChild(canvas.createElement('div'));
  const root = createRoot(container);
  const click = (element) => {
    act(() => element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
  };

  try {
    act(() => root.render(<Selector onSelect={jest.fn()} />));
    const input = container.querySelector('input');
    const comboBox = container.querySelector('[role="combobox"]');

    act(() => input.focus());
    expect(comboBox.getAttribute('aria-expanded')).toBe('true');
    click(canvas.body);
    expect(comboBox.getAttribute('aria-expanded')).toBe('false');
    click(input);
    expect(comboBox.getAttribute('aria-expanded')).toBe('true');
    click(document.body);
    expect(comboBox.getAttribute('aria-expanded')).toBe('false');
  } finally {
    act(() => root.unmount());
    frame.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
    delete global.React;
  }
});
