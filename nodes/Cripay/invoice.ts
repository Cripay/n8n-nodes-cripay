import type { INodeProperties } from 'n8n-workflow';
import { nameTheRequest } from './idempotency';

const show = { show: { resource: ['invoice'], operation: ['create'] } };

export const invoiceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['invoice'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create an invoice',
				description: 'An invoice with its lines and a page where the client pays it',
				routing: {
					request: { method: 'POST', url: '/v1/invoices' },
					send: { preSend: [nameTheRequest] },
				},
			},
		],
		default: 'create',
	},
	{
		displayName: 'Client Name',
		name: 'clientName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'Ana Torres',
		displayOptions: show,
		description: 'Who is billed. It shows on the invoice.',
		routing: { send: { type: 'body', property: 'client_name' } },
	},
	{
		displayName: 'Lines',
		name: 'lines',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, sortable: true, maxAllowedFields: 50 },
		required: true,
		placeholder: 'Add Line',
		default: { line: [{ description: '', quantity: 1, unitAmount: '' }] },
		displayOptions: show,
		description: 'What is billed. The invoice charges the sum of its lines.',
		options: [
			{
				displayName: 'Line',
				name: 'line',
				values: [
					{
						displayName: 'Description',
						name: 'description',
						type: 'string',
						default: '',
						description: 'What this line is for',
					},
					{
						displayName: 'Quantity',
						name: 'quantity',
						type: 'number',
						typeOptions: { minValue: 0, numberPrecision: 3 },
						default: 1,
						description: 'Units or hours',
					},
					{
						displayName: 'Unit Price',
						name: 'unitAmount',
						type: 'string',
						default: '',
						placeholder: '40.00',
						description: 'Price of one unit, in the currency below',
					},
				],
			},
		],
		routing: {
			send: {
				type: 'body',
				property: 'line_items',
				value:
					'={{ ($value.line || []).map((l) => ({ description: l.description, quantity: String(l.quantity), unit_amount: String(l.unitAmount) })) }}',
			},
		},
	},
	{
		displayName: 'Currency',
		name: 'currency',
		type: 'string',
		required: true,
		default: 'USD',
		displayOptions: show,
		description: 'Three-letter code of the currency the prices are in, such as USD, EUR or BRL',
		routing: { send: { type: 'body', property: 'currency', value: '={{$value.toUpperCase()}}' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show,
		options: [
			{
				displayName: 'Client Email',
				name: 'clientEmail',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Kept for you. Cripay never writes to it: send the invoice from your workflow.',
				routing: { send: { type: 'body', property: 'client_email', value: '={{$value || undefined}}' } },
			},
			{
				displayName: 'Due Date',
				name: 'dueDate',
				type: 'dateTime',
				default: '',
				description: 'After this day the invoice is overdue. It can still be paid.',
				routing: {
					send: { type: 'body', property: 'due_date', value: '={{$value ? String($value).slice(0, 10) : undefined}}' },
				},
			},
			{
				displayName: 'Invoice Number',
				name: 'number',
				type: 'string',
				default: '',
				placeholder: 'INV-0001',
				description: 'Leave it out for the next number',
				routing: { send: { type: 'body', property: 'number', value: '={{$value || undefined}}' } },
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				description: 'A text under the lines',
				routing: { send: { type: 'body', property: 'note', value: '={{$value || undefined}}' } },
			},
		],
	},
];
