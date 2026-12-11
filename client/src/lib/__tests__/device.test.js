// Device labels stored in the sign-in history: short, no full user agent.
import { describe, expect, it } from 'vitest';
import { describeDevice } from '../device.js';

const UA = {
  edgeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  safariIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  chromeIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  firefoxMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:133.0) Gecko/20100101 Firefox/133.0',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
};

describe('describeDevice', () => {
  it('names the system and the browser, browser order included', () => {
    expect(describeDevice(UA.edgeWin)).toBe('Windows · Edge');
    expect(describeDevice(UA.chromeAndroid)).toBe('Android · Chrome');
    expect(describeDevice(UA.safariIphone)).toBe('iPhone · Safari');
    expect(describeDevice(UA.chromeIphone)).toBe('iPhone · Chrome');
    expect(describeDevice(UA.firefoxMac)).toBe('macOS · Firefox');
    expect(describeDevice(UA.samsung)).toBe('Android · Samsung Internet');
  });
  it('stays short and generic for unknown agents', () => {
    expect(describeDevice('')).toBe('Appareil · Navigateur');
    expect(describeDevice('x'.repeat(500)).length).toBeLessThanOrEqual(80);
  });
});
