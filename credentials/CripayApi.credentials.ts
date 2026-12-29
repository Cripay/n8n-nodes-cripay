import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class CripayApi implements ICredentialType {
	name = 'cripayApi';

	displayName = 'Cripay API';

	documentationUrl = 'https://github.com/Cripay/n8n-nodes-cripay#credentials';

	icon = { light: 'file:../icons/cripay.svg', dark: 'file:../icons/cripay.dark.svg' } as const;

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'cpr_test_…',
			description:
				'From Cripay → Developers → Keys. A key that starts with cpr_test_ simulates payments and moves no real money; one that starts with cpr_live_ takes real ones. The node only creates and reads charges, so the key needs no payout permission.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.cripay.app',
			url: '/v1/payments',
			qs: { limit: 1 },
		},
	};
}
