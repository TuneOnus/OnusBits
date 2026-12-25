import test from 'node:test';
import assert from 'node:assert/strict';
import { modes, palette } from '../src/theme/palette.ts';

test('only System follows the device', () => {
  for (const dark of [true, false]) {
    assert.equal(palette('System', dark), palette(dark ? 'Dark' : 'Light', dark));
    assert.equal(palette('Reading', dark).reading, true);
    assert.equal(palette('Light', dark).dark, false);
    assert.equal(palette('Dark', dark).dark, true);
  }
});

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((part) => {
      const value = parseInt(part, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const mode of modes) {
  test(mode + ' body and secondary text contrast', () => {
    const colors = palette(mode, false);
    for (const fg of ['ink', 'muted', 'green', 'accent']) {
      for (const bg of ['paper', 'surface']) {
        const a = luminance(colors[fg]);
        const b = luminance(colors[bg]);
        assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5, fg + ' on ' + bg);
      }
    }
  });
}
