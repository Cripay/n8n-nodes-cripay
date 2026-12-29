import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

// The built node: `npm run build` first.
const { CripayTrigger } = createRequire(import.meta.url)('../dist/nodes/CripayTrigger/CripayTrigger.node.js');
const hooks = new CripayTrigger().webhookMethods.default;

const URL = 'https://n8n.example/webhook/1';
function n8n({ data = {}, answer }) {
	const sent = [];
	return {
		sent,
		data,
		getWorkflowStaticData: () => data,
		getNodeParameter: () => ['payment.confirmed', 'payment.overpaid'],
		getNodeWebhookUrl: () => URL,
		getWorkflow: () => ({ name: 'Orders <b>' }),
		getNode: () => ({ name: 'Cripay Trigger', type: 'cripayTrigger' }),
		helpers: {
			async httpRequestWithAuthentication(credential, { method, url, body }) {
				sent.push({ credential, method, url, body });
				return answer(method);
			},
		},
	};
}
const fails = (status) => () => {
	throw Object.assign(new Error(`answered ${status}`), { httpCode: String(status) });
};
const mine = { url: URL, status: 'active', enabled_events: ['payment.overpaid', 'payment.confirmed'] };

test('activating makes the endpoint and keeps its secret', async () => {
	const ctx = n8n({ answer: () => ({ id: 'we_1', secret: 'whsec_1' }) });
	assert.equal(await hooks.create.call(ctx), true);
	assert.deepEqual(ctx.data, { endpointId: 'we_1', secret: 'whsec_1' });
	assert.equal(ctx.sent.length, 1);
	assert.deepEqual(ctx.sent[0].body, { url: URL, enabled_events: ['payment.confirmed', 'payment.overpaid'], description: 'n8n: Orders b' });
});

test('an endpoint left with other events is replaced', async () => {
	const ctx = n8n({ data: { endpointId: 'we_0', secret: 's' }, answer: () => ({ id: 'we_1', secret: 'whsec_1' }) });
	await hooks.create.call(ctx);
	assert.deepEqual(ctx.sent.map((r) => `${r.method} ${r.url}`), [
		'DELETE https://api.cripay.app/v1/webhook-endpoints/we_0',
		'POST https://api.cripay.app/v1/webhook-endpoints',
	]);
});

test('deactivating deletes the endpoint, also when it is already gone', async () => {
	for (const answer of [() => undefined, fails(404)]) {
		const ctx = n8n({ data: { endpointId: 'we_1', secret: 's' }, answer });
		assert.equal(await hooks.delete.call(ctx), true);
		assert.equal(`${ctx.sent[0].method} ${ctx.sent[0].url}`, 'DELETE https://api.cripay.app/v1/webhook-endpoints/we_1');
		assert.deepEqual(ctx.data, {});
	}
});

test('a delete that fails is said, and the endpoint is not forgotten', async () => {
	const ctx = n8n({ data: { endpointId: 'we_1', secret: 's' }, answer: fails(500) });
	assert.equal(await hooks.delete.call(ctx), false);
	assert.equal(ctx.data.endpointId, 'we_1');
});

test('it is there only with the same address, the same events and active', async () => {
	const check = (answer) => hooks.checkExists.call(n8n({ data: { endpointId: 'we_1', secret: 's' }, answer }));
	assert.equal(await check(() => mine), true);
	assert.equal(await check(() => ({ ...mine, status: 'disabled' })), false);
	assert.equal(await check(() => ({ ...mine, url: 'https://other.example' })), false);
	assert.equal(await check(() => ({ ...mine, enabled_events: ['payment.confirmed'] })), false);
	assert.equal(await check(fails(404)), false);
	await assert.rejects(check(fails(500)));
	assert.equal(await hooks.checkExists.call(n8n({ answer: fails(500) })), false);
});
