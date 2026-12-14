import { fetchEmailRendering } from '../../services/email-rendering/fetch-email-rendering';
import { makeErrorResponse, makeSuccessResponse } from '../responses';
import { registerRenderingTemplatesRoutes } from './rendering-templates';
import { invokeGetRoute, invokePostRoute } from './test-helpers';

jest.mock('../../services/email-rendering/fetch-email-rendering');
jest.mock('../../services/storage', () => ({ newsletterStore: {} }));
jest.mock('../logger', () => ({
	log: jest.fn(),
	errorContext: jest.fn(() => ({})),
}));

const fetchMock = fetchEmailRendering as jest.Mock;

beforeEach(() => {
	jest.resetAllMocks();
});

describe('rendering-templates preview route', () => {
	it('returns the rendered email', async () => {
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ html: '<p>hi</p>' })),
		);

		const { body, status } = await invokePostRoute(
			registerRenderingTemplatesRoutes,
			'/api/rendering-templates/preview',
			{ body: { name: 'a' } },
		);

		expect(body).toEqual(makeSuccessResponse({ html: '<p>hi</p>' }));
		expect(status).toBeUndefined();
	});

	it('returns a 500 error if the API key cannot be loaded', async () => {
		fetchMock.mockRejectedValue(
			new Error('Could not load the email-rendering API key'),
		);

		const { body, status } = await invokePostRoute(
			registerRenderingTemplatesRoutes,
			'/api/rendering-templates/preview',
			{ body: {} },
		);

		expect(status).toBe(500);
		expect(body).toEqual(
			makeErrorResponse('Failed to fetch from email rendering'),
		);
	});

	it('returns a 500 error if email-rendering rejects the request', async () => {
		fetchMock.mockResolvedValue(new Response('Forbidden', { status: 403 }));

		const { body, status } = await invokePostRoute(
			registerRenderingTemplatesRoutes,
			'/api/rendering-templates/preview',
			{ body: {} },
		);

		expect(status).toBe(500);
		expect(body).toEqual(
			makeErrorResponse('Failed to fetch from email rendering'),
		);
	});
});

describe('rendering-templates list route', () => {
	it('returns an error response if the API key cannot be loaded', async () => {
		fetchMock.mockRejectedValue(new Error('no key'));

		expect(
			await invokeGetRoute(
				registerRenderingTemplatesRoutes,
				'/api/rendering-templates',
			),
		).toEqual(
			makeErrorResponse(
				'Failed to get list of templates from the email-rendering service.',
			),
		);
	});
});
