import { describe, expect, it } from 'vitest';
import { toStockNewsItem } from './news-api';

describe('toStockNewsItem', () => {
  it('normalizes Yahoo and fallback-compatible news fields', () => {
    const item = toStockNewsItem({
      title: 'NVDA reports results',
      url: 'https://example.com/news',
      publisher: 'Google News',
      publishedAt: 1700000000,
      image: '',
      relatedTickers: ['NVDA'],
    }, 'NVDA');

    expect(item.symbol).toBe('NVDA');
    expect(item.title).toBe('NVDA reports results');
    expect(item.site).toBe('Google News');
    expect(item.url).toBe('https://example.com/news');
  });
});
