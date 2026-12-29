import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IHookFunctions,
	type IHttpRequestMethods,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
	type JsonObject,
} from 'n8n-workflow';
import { isFromCripay } from './signature';

const API = 'https://api.cripay.app';

async function call(
	this: IHookFunctions,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
): Promise<IDataObject> {
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'cripayApi', {
		method,
		url: `${API}${path}`,
		body,
		json: true,
	})) as IDataObject;
}

const isGone = (error: unknown) => {
	const e = error as { httpCode?: string | number; response?: { status?: number } };
	return Number(e.httpCode ?? e.response?.status) === 404;
};

export class CripayTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Cripay Trigger',
		name: 'cripayTrigger',
		icon: { light: 'file:../../icons/cripay.svg', dark: 'file:../../icons/cripay.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when a crypto payment is paid, falls short or expires',
		defaults: { name: 'Cripay Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'cripayApi', required: true }],
		webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' }],
		properties: [
			{
				displayName:
					'Cripay sends events to a public address. If n8n runs on your own computer, open it with a tunnel first.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: ['payment.confirmed', 'payment.overpaid'],
				description: 'A payment is paid when it is confirmed, or overpaid when the customer sent more',
				options: [
					{ name: 'Payment Confirmed', value: 'payment.confirmed', description: 'Paid in full' },
					{ name: 'Payment Created', value: 'payment.created' },
					{ name: 'Payment Expired', value: 'payment.expired', description: 'The time to pay ran out' },
					{ name: 'Payment Failed', value: 'payment.failed' },
					{ name: 'Payment Held', value: 'payment.held', description: 'Waiting for a review' },
					{ name: 'Payment Overpaid', value: 'payment.overpaid', description: 'Paid, with more than the price' },
					{ name: 'Payment Processing', value: 'payment.processing', description: 'Seen on the network, not confirmed yet' },
					{ name: 'Payment Underpaid', value: 'payment.underpaid', description: 'Part of the price arrived' },
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				if (!data.endpointId || !data.secret) return false;
				try {
					const endpoint = await call.call(this, 'GET', `/v1/webhook-endpoints/${data.endpointId as string}`);
					const wanted = [...(this.getNodeParameter('events') as string[])].sort().join();
					const has = [...((endpoint.enabled_events as string[] | undefined) ?? [])].sort().join();
					return (
						endpoint.url === this.getNodeWebhookUrl('default') &&
						endpoint.status === 'active' &&
						wanted === has
					);
				} catch (error) {
					if (isGone(error)) return false;
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				// One left with other events or another address is replaced: its secret is only shown when it is made.
				if (data.endpointId) await removeEndpoint.call(this);
				try {
					const endpoint = await call.call(this, 'POST', '/v1/webhook-endpoints', {
						url: this.getNodeWebhookUrl('default') as string,
						enabled_events: this.getNodeParameter('events') as string[],
						description: `n8n: ${this.getWorkflow().name ?? 'workflow'}`.replace(/[<>\p{Cc}]/gu, '').slice(0, 200),
					});
					data.endpointId = endpoint.id as string;
					data.secret = endpoint.secret as string;
					return true;
				} catch (error) {
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				return await removeEndpoint.call(this);
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const headers = this.getHeaderData() as IDataObject;
		const genuine = isFromCripay({
			body: this.getRequestObject().rawBody,
			signature: headers['x-cryptopay-signature'],
			timestamp: headers['x-cryptopay-timestamp'],
			secret: (this.getWorkflowStaticData('node').secret as string | undefined) ?? '',
		});
		if (!genuine) {
			this.getResponseObject().status(400).json({ message: 'The signature is not valid' });
			return { noWebhookResponse: true };
		}
		return { workflowData: [this.helpers.returnJsonArray(this.getBodyData())] };
	}
}

/** Deletes the endpoint this node made. One that is already gone counts as deleted. */
async function removeEndpoint(this: IHookFunctions): Promise<boolean> {
	const data = this.getWorkflowStaticData('node');
	if (data.endpointId) {
		try {
			await call.call(this, 'DELETE', `/v1/webhook-endpoints/${data.endpointId as string}`);
		} catch (error) {
			if (!isGone(error)) return false;
		}
	}
	delete data.endpointId;
	delete data.secret;
	return true;
}
