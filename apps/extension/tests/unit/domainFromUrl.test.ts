import { describe, it, expect } from 'vitest';
import { extractRegistrableDomain } from 'nightowl-shared-classifier';

describe('extractRegistrableDomain', () => {
  it('extracts domain from https URLs', () => {
    expect(extractRegistrableDomain('https://github.com/user/repo')).toBe('github.com');
  });

  it('extracts domain from http URLs', () => {
    expect(extractRegistrableDomain('http://example.com/path')).toBe('example.com');
  });

  it('handles multi-part suffixes like .co.uk', () => {
    expect(extractRegistrableDomain('https://www.bbc.co.uk/news')).toBe('bbc.co.uk');
  });

  it('handles co.jp', () => {
    expect(extractRegistrableDomain('https://www.sony.co.jp/product')).toBe('sony.co.jp');
  });

  it('returns null for chrome:// URLs', () => {
    expect(extractRegistrableDomain('chrome://extensions')).toBeNull();
  });

  it('returns null for chrome-extension:// URLs', () => {
    expect(extractRegistrableDomain('chrome-extension://abc123/popup.html')).toBeNull();
  });

  it('returns null for about: URLs', () => {
    expect(extractRegistrableDomain('about:blank')).toBeNull();
  });

  it('returns null for file:// URLs', () => {
    expect(extractRegistrableDomain('file:///home/user/doc.html')).toBeNull();
  });

  it('returns null for javascript: URLs', () => {
    expect(extractRegistrableDomain('javascript:void(0)')).toBeNull();
  });

  it('returns null for brave:// URLs', () => {
    expect(extractRegistrableDomain('brave://settings')).toBeNull();
  });

  it('returns null for localhost', () => {
    expect(extractRegistrableDomain('http://localhost:3000')).toBeNull();
  });

  it('returns null for 127.0.0.1', () => {
    expect(extractRegistrableDomain('http://127.0.0.1:8080')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(extractRegistrableDomain('')).toBeNull();
  });

  it('returns null for invalid URL', () => {
    expect(extractRegistrableDomain('not-a-url')).toBeNull();
  });
});