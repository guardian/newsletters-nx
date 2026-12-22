import { getEmailRenderingHost } from '../../apiDeploymentSettings';
import { getEmailRenderingApiKey } from './api-key';
import { getEmailRenderingUserAgent } from './user-agent';

export const EMAIL_RENDERING_API_KEY_HEADER = 'x-gu-api-key';

/**
 * Fetches from the email-rendering service, adding the API key when one is needed.
 * Rejects if the key cannot be loaded.
 */
export const fetchEmailRendering = async (
	path: string,
	init: RequestInit = {},
): Promise<Response> => {
	const apiKey = await getEmailRenderingApiKey();
	const headers = new Headers(init.headers);
	headers.set('user-agent', getEmailRenderingUserAgent());
	if (apiKey) {
		headers.set(EMAIL_RENDERING_API_KEY_HEADER, apiKey);
	}
	return fetch(`${getEmailRenderingHost()}${path}`, { ...init, headers });
};
