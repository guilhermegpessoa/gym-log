import { describe, expect, it } from 'vitest';
import {
  detectPlatform,
  normalizeVideoUrl,
  tiktokSearchUrl,
  youtubeSearchUrl,
} from './video';

describe('search urls', () => {
  it('encodes the exercise name and adds the search suffix', () => {
    expect(youtubeSearchUrl('Supino Reto')).toBe(
      'https://www.youtube.com/results?search_query=Supino%20Reto%20execu%C3%A7%C3%A3o',
    );
    expect(tiktokSearchUrl('Rosca Direta no Cross')).toBe(
      'https://www.tiktok.com/search?q=Rosca%20Direta%20no%20Cross%20execu%C3%A7%C3%A3o',
    );
  });

  it('escapes characters that would break the query', () => {
    expect(youtubeSearchUrl('A&B #1')).toContain('A%26B%20%231');
  });
});

describe('normalizeVideoUrl', () => {
  it('keeps valid http(s) links', () => {
    expect(normalizeVideoUrl('https://www.youtube.com/watch?v=abc123')).toBe(
      'https://www.youtube.com/watch?v=abc123',
    );
    expect(normalizeVideoUrl(' https://vm.tiktok.com/ZMabc/ ')).toBe(
      'https://vm.tiktok.com/ZMabc/',
    );
  });

  it('adds https when the scheme is missing', () => {
    expect(normalizeVideoUrl('youtu.be/abc123')).toBe('https://youtu.be/abc123');
  });

  it('rejects unsafe or invalid input', () => {
    expect(normalizeVideoUrl('')).toBeNull();
    expect(normalizeVideoUrl('   ')).toBeNull();
    expect(normalizeVideoUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeVideoUrl('data:text/html,hi')).toBeNull();
    expect(normalizeVideoUrl('ftp://example.com/video')).toBeNull();
    expect(normalizeVideoUrl('just some words')).toBeNull();
    expect(normalizeVideoUrl('video')).toBeNull();
  });
});

describe('detectPlatform', () => {
  it('recognizes YouTube, TikTok and other sites', () => {
    expect(detectPlatform('https://www.youtube.com/watch?v=1')).toBe('youtube');
    expect(detectPlatform('https://m.youtube.com/shorts/1')).toBe('youtube');
    expect(detectPlatform('https://youtu.be/1')).toBe('youtube');
    expect(detectPlatform('https://www.tiktok.com/@a/video/1')).toBe('tiktok');
    expect(detectPlatform('https://vm.tiktok.com/abc/')).toBe('tiktok');
    expect(detectPlatform('https://vimeo.com/1')).toBe('other');
    expect(detectPlatform('not a url')).toBe('other');
  });
});
