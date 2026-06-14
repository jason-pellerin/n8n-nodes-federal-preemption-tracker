import {
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ApifyApi implements ICredentialType {
	name = 'apifyApi';
	displayName = 'Apify API';
	documentationUrl = 'https://docs.apify.com/platform/integrations/api';
	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			required: true,
			description: 'Your Apify API token from console.apify.com/account/integrations',
		},
	];
}
