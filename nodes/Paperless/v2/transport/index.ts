import {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	IRequestOptions,
	PaginationOptions,
} from 'n8n-workflow';
import { handlePaperlessError, createEnhancedError } from '../shared/errorHandler';

export async function apiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	itemIndex: number,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	query?: IDataObject,
	option: IRequestOptions = {},
): Promise<unknown> {
	const queryParams = query || {};

	const credentials = await this.getCredentials('paperlessApi');
	const options: IRequestOptions = {
		headers: {},
		method,
		body,
		qs: queryParams,
		uri: `${credentials.url}${endpoint}`,
		json: true,
	};

	if (Object.keys(option).length) {
		Object.assign(options, option);
	}

	if (!Object.keys(body).length) {
		options.body = undefined;
	}

	try {
		return await this.helpers.requestWithAuthentication.call(
			this,
			'paperlessApi',
			options,
			undefined,
			itemIndex,
		);
	} catch (error) {
		// Enhanced error handling for better debugging - only for IExecuteFunctions
		if ('getInputData' in this && 'getNodeParameter' in this) {
			const resource = this.getNodeParameter('resource', itemIndex, 'unknown') as string;
			const operation = this.getNodeParameter('operation', itemIndex, 'unknown') as string;

			const detailedError = await handlePaperlessError.call(
				this as IExecuteFunctions,
				error,
				operation,
				resource,
				endpoint,
				itemIndex,
			);

			throw createEnhancedError(detailedError);
		}

		// Fallback to original error if we can't enhance it
		throw error;
	}
}

export async function apiRequestPaginated(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	itemIndex: number,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	query?: IDataObject,
	option: IRequestOptions = {},
): Promise<unknown[]> {
	query = query || {};

	const credentials = await this.getCredentials('paperlessApi');
	const options: IRequestOptions = {
		headers: {},
		method,
		body,
		qs: query,
		uri: `${credentials.url}${endpoint}`,
		json: true,
	};

	if (Object.keys(option).length) {
		Object.assign(options, option);
	}

	if (!Object.keys(body).length) {
		delete options.body;
	}

	const paginationOptions: PaginationOptions = {
		continue: '={{ ($response?.body?.next ?? null) !== null }}',
		request: {
			url: '={{ $response.body.next }}',
		},
		requestInterval: 100,
	};

	try {
		return await this.helpers.requestWithAuthenticationPaginated.call(
			this,
			options,
			itemIndex, // NOTE: This is the index of the item in the items array... so we will only ever have one item
			paginationOptions,
			'paperlessApi',
		);
	} catch (error) {
		// Enhanced error handling for better debugging - only for IExecuteFunctions
		if ('getInputData' in this && 'getNodeParameter' in this) {
			const resource = this.getNodeParameter('resource', itemIndex, 'unknown') as string;
			const operation = this.getNodeParameter('operation', itemIndex, 'unknown') as string;

			const detailedError = await handlePaperlessError.call(
				this as IExecuteFunctions,
				error,
				operation,
				resource,
				endpoint,
				itemIndex,
			);

			throw createEnhancedError(detailedError);
		}

		// Fallback to original error if we can't enhance it
		throw error;
	}
}
