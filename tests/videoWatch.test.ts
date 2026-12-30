import assert from 'node:assert/strict';
import { carriesOn, isStuck, LISTEN, mmss, readPlayer, resumeAt, STUCK_MS } from '../src/videoWatch';
import { GENERATED } from '../src/locales.generated';

// The player's messages
assert.deepEqual(readPlayer('{"event":"infoDelivery","info":{"currentTime":61.5,"playerState":1},"channel":"widget"}'), { time: 61.5, state: 1 });
assert.deepEqual(readPlayer('{"event":"onStateChange","info":2}'), { state: 2 });
assert.deepEqual(readPlayer('{"event":"onError","info":150}'), { error: 150 });
assert.deepEqual(readPlayer({ event: 'onError', info: { errorCode: 5 } }), { error: 5 });
assert.deepEqual(readPlayer('{"event":"onError"}'), { error: 0 }, 'an error without a number still counts');
for (const other of ['not json', '42', 'null', null, undefined, {}, { event: 1 }]) assert.equal(readPlayer(other), null);
assert(LISTEN.some((m) => m.includes('"listening"')) && LISTEN.some((m) => m.includes('"onError"')));

// Carrying on
assert.equal(carriesOn(120, 171), true, 'it played: pick it up');
assert.equal(carriesOn(120, 120), false, 'it never started: no reload loop');
assert.equal(resumeAt(171.9), 169);
assert.equal(resumeAt(1), 0);

// Not moving
const p = { played: true, state: 3, movedAt: 0 };
assert.equal(isStuck(p, STUCK_MS), true);
assert.equal(isStuck(p, STUCK_MS - 1), false);
for (const state of [2, 0]) assert.equal(isStuck({ ...p, state }, STUCK_MS * 9), false, 'paused or over');
assert.equal(isStuck({ ...p, played: false }, STUCK_MS * 9), false, 'an ad before the video');

assert.equal(mmss(192), '3:12');
assert.equal(mmss(3725), '1:02:05');
for (const l of ['de', 'es', 'fr', 'ja', 'ko', 'pt', 'ru', 'zh']) {
  assert.match(GENERATED[l]['video.stopped'], /\{time\}.*\{code\}/);
  assert.match(GENERATED[l]['video.continue'], /\{time\}/);
}
console.log('videoWatch: all passed');
