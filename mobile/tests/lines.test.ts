import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawn, roomyLine } from '../src/core/lines.ts';

const KINDS: [number, number][] = [[26, 32], [23, 29], [19, 25], [17, 22], [17, 24], [15, 21], [14, 19], [21, 26], [24, 33], [22, 30]];

test('in large text on Android a line keeps the room it has at normal size', () => {
  for (const scale of [1.05, 1.15, 1.3, 1.45, 1.6, 1.8, 2])
    for (const [size, line] of KINDS) {
      const asked = roomyLine(size, line, scale, 35);
      const room = drawn(asked, scale, 35) / drawn(size, scale, 35);
      assert.ok(Math.abs(room - line / size) < 0.001, `${size}/${line} at ${scale}: ${room}`);
    }
});

test('without it the lines get tight, which is why this is here', () => {
  assert.ok(drawn(24, 1.6, 35) / drawn(17, 1.6, 35) < 1.21);
});

test('letters that stop growing keep their line too', () => {
  const asked = roomyLine(26, 32, 2, 35, 1.2);
  assert.ok(Math.abs(Math.min(drawn(asked, 2, 35), asked * 1.2) / (26 * 1.2) - 32 / 26) < 0.001);
});

test('at normal size, and where everything grows alike, nothing changes', () => {
  for (const [size, line] of KINDS) {
    assert.equal(roomyLine(size, line, 1, 35), line);
    assert.equal(roomyLine(size, line, 0.85, 35), line);
    assert.equal(roomyLine(size, line, 1.6, 33), line);
  }
});
