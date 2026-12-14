import { getEmailRenderingHost } from '../../apiDeploymentSettings';
import { getEmailRenderingApiKey } from './api-key';

export const EMAIL_RENDERING_API_KEY_HEADER = 'x-gu-api-key';
// Newsletters api identifies itself with this user agent in requests to email-rendering
export const EMAIL_RENDERING_USER_AGENT = 'gu-newsletters-tool';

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
	headers.set('user-agent', EMAIL_RENDERING_USER_AGENT);
	if (apiKey) {
		headers.set(EMAIL_RENDERING_API_KEY_HEADER, apiKey);
	}
	return fetch(`${getEmailRenderingHost()}${path}`, { ...init, headers });
};
