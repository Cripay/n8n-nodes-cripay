import type { INodeProperties } from 'n8n-workflow';
import { nameTheRequest } from './idempotency';

const showFor = (operation: string) => ({ show: { resource: ['payment'], operation: [operation] } });

export const paymentDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['payment'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a payment',
				description: 'Charge one customer once. The answer has the address of its checkout page.',
				routing: {
					request: { method: 'POST', url: '/v1/payments' },
					send: { preSend: [nameTheRequest] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a payment',
				description: 'Read a payment and whether it is paid',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/payments/{{encodeURIComponent($parameter["paymentId"])}}',
					},
				},
			},
		],
		default: 'create',
	},
	{
		displayName: 'Amount',
		name: 'amount',
		type: 'string',
		required: true,
		default: '',
		placeholder: '25.00',
		displayOptions: showFor('create'),
		description: 'The price in the currency below. The customer pays its value in crypto.',
		routing: { send: { type: 'body', property: 'amount' } },
	},
	{
		displayName: 'Currency',
		name: 'currency',
		type: 'string',
		required: true,
		default: 'USD',
		displayOptions: showFor('create'),
		description: 'Three-letter code of the currency the price is in, such as USD, EUR or BRL',
		routing: { send: { type: 'body', property: 'currency', value: '={{$value.toUpperCase()}}' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor('create'),
		options: [
			{
				displayName: 'Customer Email',
				name: 'customerEmail',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Kept with the payment, for your records and the receipt',
				routing: { send: { type: 'body', property: 'customer_email', value: '={{$value || undefined}}' } },
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description: 'What it is for. The customer sees it on the checkout page.',
				routing: { send: { type: 'body', property: 'description', value: '={{$value || undefined}}' } },
			},
			{
				displayName: 'Expires In (Minutes)',
				name: 'expiresInMinutes',
				type: 'number',
				typeOptions: { minValue: 5, maxValue: 2880 },
				default: 30,
				description: 'How long the customer has to pay',
				routing: { send: { type: 'body', property: 'expires_in_minutes' } },
			},
			{
				displayName: 'Order ID',
				name: 'orderId',
				type: 'string',
				default: '',
				description: 'Your own number for this order. It comes back in every event.',
				routing: { send: { type: 'body', property: 'merchant_order_id', value: '={{$value || undefined}}' } },
			},
			{
				displayName: 'Return the Open Payment',
				name: 'returnExisting',
				type: 'boolean',
				default: true,
				description:
					'Whether to answer with the payment still open for the same order ID instead of creating a second one',
				routing: { send: { type: 'body', property: 'return_existing' } },
			},
			{
				displayName: 'Return URL',
				name: 'successUrl',
				type: 'string',
				default: '',
				placeholder: 'https://shop.example/thanks',
				description:
					'Where the checkout sends the customer after paying. Reaching it is not proof of payment: use Cripay Trigger for that.',
				routing: { send: { type: 'body', property: 'success_url', value: '={{$value || undefined}}' } },
			},
		],
	},
	{
		displayName: 'Payment ID',
		name: 'paymentId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'pay_…',
		displayOptions: showFor('get'),
		description: 'The ID that creating it, or an event, gave you',
	},
];
