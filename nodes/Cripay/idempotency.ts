import type { IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';

/**
 * Names each charge after the run, the node and the item that ask for it. When "Retry On Fail" sends the same request
 * again, Cripay answers with the charge it already made instead of a second one.
 */
export async function nameTheRequest(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const run = this.evaluateExpression('{{ $runIndex }}', this.getItemIndex());
	const key = [
		'n8n',
		this.getWorkflow().id,
		this.getExecutionId(),
		this.getNode().id,
		run,
		this.getItemIndex(),
	].join('-');
	requestOptions.headers = { ...requestOptions.headers, 'Idempotency-Key': key };
	return requestOptions;
}
