import { getEmailRenderingApiKey } from './api-key';
import {
	EMAIL_RENDERING_API_KEY_HEADER,
	fetchEmailRendering,
} from './fetch-email-rendering';

jest.mock('./api-key');

const mockedGetKey = getEmailRenderingApiKey as jest.Mock;

describe('fetchEmailRendering', () => {
	const originalEnv = process.env;
	let fetchMock: jest.SpyInstance;

	beforeEach(() => {
		process.env = {
			...originalEnv,
			STAGE: 'TEST',
			STACK: 'newsletters',
			APP: 'newsletters-api',
		};
		delete process.env.USE_LOCAL_EMAIL_RENDERING;
		fetchMock = jest
			.spyOn(globalThis, 'fetch')
			.mockResolvedValue(new Response('{}'));
	});
	afterEach(() => {
		jest.restoreAllMocks();
		process.env = originalEnv;
	});

	it('uses the current deployment environment for each request', async () => {
		mockedGetKey.mockResolvedValue('the-key');

		await fetchEmailRendering('/info/templates/');
		process.env.STAGE = 'TEST2';
		process.env.STACK = 'another-stack';
		process.env.APP = 'another-app';
		await fetchEmailRendering('/info/templates/');

		const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
		expect((init.headers as Headers).get('user-agent')).toBe(
			'Gu-TEST2-another-stack::another-app',
		);
	});

	it('sends the API key header, keeping the caller headers', async () => {
		mockedGetKey.mockResolvedValue('the-key');

		await fetchEmailRendering('/info/templates/', {
			headers: { 'Content-Type': 'application/json' },
		});

		const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url).toBe(
			'https://email-rendering.code.dev-guardianapis.com/info/templates/',
		);
		const headers = init.headers as Headers;
		expect(headers.get(EMAIL_RENDERING_API_KEY_HEADER)).toBe('the-key');
		expect(headers.get('Content-Type')).toBe('application/json');
	});

	it('sends the user-agent header', async () => {
		mockedGetKey.mockResolvedValue('the-key');

		await fetchEmailRendering('/info/templates/');

		const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect((init.headers as Headers).get('user-agent')).toBe(
			'Gu-TEST-newsletters::newsletters-api',
		);
	});

	it('sends no key header to a local instance', async () => {
		process.env.USE_LOCAL_EMAIL_RENDERING = 'true';
		mockedGetKey.mockResolvedValue(undefined);

		await fetchEmailRendering('/info/templates/');

		const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url).toBe('http://localhost:3010/info/templates/');
		expect((init.headers as Headers).has(EMAIL_RENDERING_API_KEY_HEADER)).toBe(
			false,
		);
	});

	it('rejects without making a request if the key cannot be loaded', async () => {
		mockedGetKey.mockRejectedValue(new Error('no key'));

		await expect(fetchEmailRendering('/info/templates/')).rejects.toThrow(
			'no key',
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
