import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { invoiceDescription } from './invoice';
import { paymentDescription } from './payment';
import { paymentLinkDescription } from './paymentLink';

export class Cripay implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Cripay',
		name: 'cripay',
		icon: { light: 'file:../../icons/cripay.svg', dark: 'file:../../icons/cripay.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Get paid in crypto: payment links, payments and invoices',
		defaults: { name: 'Cripay' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'cripayApi', required: true }],
		requestDefaults: {
			baseURL: 'https://api.cripay.app',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Invoice', value: 'invoice' },
					{ name: 'Payment', value: 'payment' },
					{ name: 'Payment Link', value: 'paymentLink' },
				],
				default: 'paymentLink',
			},
			...paymentLinkDescription,
			...paymentDescription,
			...invoiceDescription,
		],
	};
}
