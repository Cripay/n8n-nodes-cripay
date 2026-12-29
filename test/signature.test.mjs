/** The trigger's signature check, on the built file. Same fixture as examples/webhooks (the SDK's and the other samples'). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import signature from '../dist/nodes/CripayTrigger/signature.js';

const { isFromCripay } = signature;
const event = {
	secret: 'whsec_example_secret',
	timestamp: '1780000000',
	signature: 'v1=be1f8c0555dc3174e4d9a3ec8e2bd54de40d7bbafada4141bb416c9a9fdf94fd',
	body: '{"id":"evt_fixture","object":"event","type":"payment.confirmed","created_at":"2026-10-27T00:00:00.000Z","data":{"payment_intent":{"id":"pay_fixture","merchant_order_id":"ORDER-1","status":"confirmed","amount":"25.00","currency":"USD"}}}',
	now: 1780000010,
};
const other = `v1=${'a'.repeat(64)}`;

const cases = [
	['an event Cripay signed', {}, true],
	['its body as bytes', { body: Buffer.from(event.body) }, true],
	['two signatures while a secret is being replaced', { signature: `${other}, ${event.signature}` }, true],
	['a body somebody changed', { body: event.body.replace('25.00', '2.00') }, false],
	['another secret', { secret: 'whsec_other' }, false],
	['no secret yet', { secret: '' }, false],
	['a signature that is not one', { signature: 'v1=zz' }, false],
	['no signature', { signature: undefined }, false],
	['two headers with the same name', { signature: [event.signature] }, false],
	['a copy sent six minutes later', { now: 1780000361 }, false],
	['a time that is not a number', { timestamp: '1780000000.0' }, false],
	['another time than the signed one', { timestamp: '1780000001' }, false],
];
for (const [name, change, expected] of cases) {
	test(name, () => assert.equal(isFromCripay({ ...event, ...change }), expected));
}
