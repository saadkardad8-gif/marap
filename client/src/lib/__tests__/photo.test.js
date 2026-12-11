// Profile photo validation: only pictures the app produced or Google profile pictures are accepted.
import { beforeEach, describe, expect, it } from 'vitest';
import { isSafePhoto, PHOTO_MAX_CHARS } from '../photo.js';
import { localApi } from '../localApi.js';

describe('isSafePhoto', () => {
  it('accepts re-encoded uploads and Google profile pictures', () => {
    expect(isSafePhoto('data:image/webp;base64,UklGRiQAAABXRUJQ')).toBe(true);
    expect(isSafePhoto('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true);
    expect(isSafePhoto('https://lh3.googleusercontent.com/a/ACg8ocK=s96-c')).toBe(true);
  });

  it('refuses scripts, other hosts, SVG and oversized values', () => {
    expect(isSafePhoto('javascript:alert(1)')).toBe(false);
    expect(isSafePhoto('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafePhoto('https://evil.example/x.png')).toBe(false);
    expect(isSafePhoto('https://lh3.googleusercontent.com/a" onerror="x')).toBe(false);
    expect(isSafePhoto(`data:image/webp;base64,${'A'.repeat(PHOTO_MAX_CHARS)}`)).toBe(false);
    expect(isSafePhoto(null)).toBe(false);
  });
});

describe('PATCH /auth/me photo', () => {
  beforeEach(() => localStorage.clear());

  it('stores a valid photo and clears it with an empty string', async () => {
    const photo = 'data:image/webp;base64,UklGRiQAAABXRUJQ';
    expect((await localApi('/auth/me', { method: 'PATCH', body: { photo } })).user.photo).toBe(photo);
    expect((await localApi('/auth/me', { method: 'PATCH', body: { photo: '' } })).user.photo).toBe('');
  });

  it('rejects an unsafe photo without changing the profile', async () => {
    await expect(localApi('/auth/me', { method: 'PATCH', body: { photo: 'https://evil.example/x.png', city: 'Rabat' } })).rejects.toMatchObject({ fields: { photo: expect.any(String) } });
    expect((await localApi('/auth/me')).user.city ?? '').not.toBe('Rabat');
  });
});
