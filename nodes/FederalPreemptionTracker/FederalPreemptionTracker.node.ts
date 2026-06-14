import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

export class FederalPreemptionTracker implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Federal Preemption Tracker',
		name: 'federalPreemptionTracker',
		icon: 'file:federalPreemptionTracker.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["searchMode"]}}',
		description: 'Track federal preemption risks for state AI regulations - Colorado AI Act, California SB 1047, algorithmic discrimination compliance',
		defaults: {
			name: 'Federal Preemption Tracker',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'apifyApi',
				required: true,
			},
		],
		properties: [
			// ==========================================
			// SEARCH MODE SELECTOR
			// ==========================================
			{
				displayName: 'Search Mode',
				name: 'searchMode',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Comprehensive Scan',
						value: 'comprehensive',
						description: 'All federal sources - EOs, DOJ, courts, Federal Register',
						action: 'Run comprehensive preemption scan',
					},
					{
						name: 'Executive Orders',
						value: 'executiveOrders',
						description: 'Presidential actions and directives',
						action: 'Scan executive orders',
					},
					{
						name: 'Court Cases',
						value: 'courtCases',
						description: 'Federal court preemption litigation',
						action: 'Search federal court cases',
					},
					{
						name: 'DOJ Actions',
						value: 'dojActions',
						description: 'DOJ enforcement and guidance',
						action: 'Monitor DOJ actions',
					},
					{
						name: 'Federal Register',
						value: 'federalRegister',
						description: 'Rules, proposed rules, notices',
						action: 'Search Federal Register',
					},
					{
						name: 'State Conflicts',
						value: 'stateConflicts',
						description: 'Analyze federal-state regulatory friction',
						action: 'Analyze state conflicts',
					},
					{
						name: 'Risk Assessment Report',
						value: 'riskAssessment',
						description: 'Full compliance risk report',
						action: 'Generate risk assessment',
					},
					{
						name: 'Get Run Status',
						value: 'getStatus',
						description: 'Check status of running extraction',
						action: 'Get run status',
					},
				],
				default: 'comprehensive',
			},

			// ==========================================
			// TARGET STATES
			// ==========================================
			{
				displayName: 'Target States',
				name: 'targetStates',
				type: 'multiOptions',
				options: [
					{ name: 'Colorado (SB 24-205 CAIA)', value: 'CO' },
					{ name: 'California (SB 1047)', value: 'CA' },
					{ name: 'Connecticut (SB 2)', value: 'CT' },
					{ name: 'Illinois (HB 3773)', value: 'IL' },
					{ name: 'New York', value: 'NY' },
					{ name: 'Texas', value: 'TX' },
					{ name: 'Virginia', value: 'VA' },
					{ name: 'Washington', value: 'WA' },
				],
				default: ['CO'],
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'State AI regulations to monitor for preemption risks',
			},

			// ==========================================
			// OUTPUT FORMAT
			// ==========================================
			{
				displayName: 'Output Format',
				name: 'outputFormat',
				type: 'options',
				options: [
					{ name: 'Agent Optimized (RAG)', value: 'agent_optimized', description: 'Includes RAG chunks for AI agents' },
					{ name: 'Detailed', value: 'detailed', description: 'Full details for human review' },
					{ name: 'Summary', value: 'summary', description: 'Executive summary only' },
					{ name: 'Compliance Report', value: 'compliance_report', description: 'Audit-ready documentation' },
				],
				default: 'agent_optimized',
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'Output format optimized for your use case',
			},

			// ==========================================
			// RISK THRESHOLD
			// ==========================================
			{
				displayName: 'Risk Score Threshold',
				name: 'riskScoreThreshold',
				type: 'number',
				default: 25,
				typeOptions: {
					minValue: 0,
					maxValue: 100,
				},
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'Minimum risk score to include (0-100). Lower = more results.',
			},

			// ==========================================
			// MAX RESULTS
			// ==========================================
			{
				displayName: 'Max Results',
				name: 'maxResults',
				type: 'number',
				default: 50,
				typeOptions: {
					minValue: 1,
					maxValue: 500,
				},
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'Maximum number of preemption events to return',
			},

			// ==========================================
			// COURT CASE OPTIONS
			// ==========================================
			{
				displayName: 'Court Types',
				name: 'courtTypes',
				type: 'multiOptions',
				options: [
					{ name: 'All Federal Courts', value: 'all' },
					{ name: 'Supreme Court (SCOTUS)', value: 'scotus' },
					{ name: 'Circuit Courts of Appeals', value: 'appeals' },
					{ name: 'District Courts', value: 'district' },
				],
				default: ['all'],
				displayOptions: {
					show: {
						searchMode: ['courtCases'],
					},
				},
				description: 'Which federal courts to search',
			},
			{
				displayName: 'CourtListener API Token (Optional)',
				name: 'courtListenerApiToken',
				type: 'string',
				typeOptions: {
					password: true,
				},
				default: '',
				displayOptions: {
					show: {
						searchMode: ['courtCases', 'comprehensive'],
					},
				},
				description: 'Optional - Free at courtlistener.com for higher rate limits',
			},

			// ==========================================
			// DATE RANGE
			// ==========================================
			{
				displayName: 'Date Range Start',
				name: 'dateRangeStart',
				type: 'dateTime',
				default: '',
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'Start date for search (leave empty for default 6 months)',
			},
			{
				displayName: 'Date Range End',
				name: 'dateRangeEnd',
				type: 'dateTime',
				default: '',
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'End date for search (leave empty for today)',
			},

			// ==========================================
			// WEBHOOK NOTIFICATION
			// ==========================================
			{
				displayName: 'Webhook URL (Optional)',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'URL to receive POST notification when critical risks detected',
				placeholder: 'https://your-n8n-instance.com/webhook/preemption-alerts',
			},

			// ==========================================
			// GET STATUS
			// ==========================================
			{
				displayName: 'Run ID',
				name: 'runId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						searchMode: ['getStatus'],
					},
				},
				description: 'The ID of the actor run to check',
			},

			// ==========================================
			// EXECUTION OPTIONS
			// ==========================================
			{
				displayName: 'Wait for Completion',
				name: 'waitForCompletion',
				type: 'boolean',
				default: true,
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				description: 'Whether to wait for extraction to complete',
			},
			{
				displayName: 'Advanced Options',
				name: 'advancedOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					hide: {
						searchMode: ['getStatus'],
					},
				},
				options: [
					{
						displayName: 'Custom Keywords',
						name: 'keywords',
						type: 'string',
						default: '',
						description: 'Additional keywords to search (comma-separated)',
						placeholder: 'algorithmic discrimination, AI safety, preemption',
					},
					{
						displayName: 'Include All Risk Levels',
						name: 'includeAllRisks',
						type: 'boolean',
						default: false,
						description: 'Whether to include low-risk events',
					},
					{
						displayName: 'Timeout (seconds)',
						name: 'timeout',
						type: 'number',
						default: 300,
						description: 'Maximum time to wait for completion',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const searchMode = this.getNodeParameter('searchMode', 0) as string;
		const credentials = await this.getCredentials('apifyApi');

		const baseUrl = 'https://api.apify.com/v2';
		const actorId = 'ai_solutionist~federal-preemption-tracker';

		for (let i = 0; i < items.length; i++) {
			try {
				// Handle status check
				if (searchMode === 'getStatus') {
					const runId = this.getNodeParameter('runId', i) as string;

					const response = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					returnData.push({
						json: {
							runId,
							status: response.data.status,
							startedAt: response.data.startedAt,
							finishedAt: response.data.finishedAt,
							datasetId: response.data.defaultDatasetId,
							isFinished: ['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(response.data.status),
						},
					});
					continue;
				}

				// Build input payload for actor
				const waitForCompletion = this.getNodeParameter('waitForCompletion', i) as boolean;
				const advancedOptions = this.getNodeParameter('advancedOptions', i, {}) as Record<string, unknown>;

				const targetStates = this.getNodeParameter('targetStates', i) as string[];
				const outputFormat = this.getNodeParameter('outputFormat', i) as string;
				const riskScoreThreshold = this.getNodeParameter('riskScoreThreshold', i) as number;
				const maxResults = this.getNodeParameter('maxResults', i) as number;

				const input: Record<string, unknown> = {
					searchMode,
					targetStates,
					outputFormat,
					riskScoreThreshold,
					maxResults,
				};

				// Add optional parameters
				const dateRangeStart = this.getNodeParameter('dateRangeStart', i, '') as string;
				if (dateRangeStart) {
					input.dateRangeStart = dateRangeStart.split('T')[0]; // Format as YYYY-MM-DD
				}

				const dateRangeEnd = this.getNodeParameter('dateRangeEnd', i, '') as string;
				if (dateRangeEnd) {
					input.dateRangeEnd = dateRangeEnd.split('T')[0];
				}

				const webhookUrl = this.getNodeParameter('webhookUrl', i, '') as string;
				if (webhookUrl) {
					input.webhookUrl = webhookUrl;
				}

				// Court-specific options
				if (searchMode === 'courtCases' || searchMode === 'comprehensive') {
					const courtListenerApiToken = this.getNodeParameter('courtListenerApiToken', i, '') as string;
					if (courtListenerApiToken) {
						input.courtListenerApiToken = courtListenerApiToken;
					}

					if (searchMode === 'courtCases') {
						const courtTypes = this.getNodeParameter('courtTypes', i) as string[];
						input.courtTypes = courtTypes;
					}
				}

				// Advanced options
				if (advancedOptions.keywords) {
					input.keywords = (advancedOptions.keywords as string).split(',').map(k => k.trim());
				}
				if (advancedOptions.includeAllRisks) {
					input.riskScoreThreshold = 0;
				}

				// Start the actor run
				const startResponse = await this.helpers.httpRequest({
					method: 'POST',
					url: `${baseUrl}/acts/${actorId}/runs`,
					headers: {
						Authorization: `Bearer ${credentials.apiToken}`,
						'Content-Type': 'application/json',
					},
					body: input,
					json: true,
				});

				const runId = startResponse.data.id;
				const datasetId = startResponse.data.defaultDatasetId;

				if (!waitForCompletion) {
					returnData.push({
						json: {
							success: true,
							status: 'RUNNING',
							runId,
							datasetId,
							searchMode,
							targetStates,
							message: 'Extraction started. Use "Get Run Status" to check progress.',
						},
					});
					continue;
				}

				// Poll for completion
				const timeout = ((advancedOptions.timeout as number) || 300) * 1000;
				const startTime = Date.now();
				let status = 'RUNNING';

				while (status === 'RUNNING' && Date.now() - startTime < timeout) {
					await new Promise((resolve) => setTimeout(resolve, 5000));

					const statusResponse = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					status = statusResponse.data.status;
				}

				if (status !== 'SUCCEEDED') {
					throw new NodeOperationError(
						this.getNode(),
						`Preemption tracking failed with status: ${status}`,
						{ itemIndex: i }
					);
				}

				// Fetch results
				const resultsResponse = await this.helpers.httpRequest({
					method: 'GET',
					url: `${baseUrl}/datasets/${datasetId}/items`,
					headers: {
						Authorization: `Bearer ${credentials.apiToken}`,
					},
					json: true,
				});

				const results = Array.isArray(resultsResponse) ? resultsResponse : [resultsResponse];

				// Return each preemption event as a separate item
				for (const result of results) {
					returnData.push({
						json: {
							...result,
							_searchMode: searchMode,
							_targetStates: targetStates,
							_runId: runId,
							_datasetId: datasetId,
						},
					});
				}
			} catch (error) {
				if (this.continueOnFail()) {
					const errorMessage = error instanceof Error ? error.message : String(error);
					returnData.push({
						json: {
							error: errorMessage,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
