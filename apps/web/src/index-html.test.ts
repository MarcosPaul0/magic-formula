import { describe, expect, it } from 'vitest';

import indexHtml from '../index.html?raw';

function parseIndexHtml(): Document {
  return new DOMParser().parseFromString(indexHtml, 'text/html');
}

describe('WEB-08 index.html', () => {
  it('declares the document language as pt-BR', () => {
    const document = parseIndexHtml();

    expect(document.documentElement.getAttribute('lang')).toBe('pt-BR');
  });

  it('titles the page "Fórmula Mágica B3"', () => {
    const document = parseIndexHtml();

    expect(document.title).toBe('Fórmula Mágica B3');
  });
});
