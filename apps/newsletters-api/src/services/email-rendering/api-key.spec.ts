import { getSecretsManagerClient } from '@newsletters-nx/util';
import { clearSecretsCache } from '../aws/secrets-cache-service';
import {
	getEmailRenderingApiKey,
	getEmailRenderingApiKeySecretId,
} from './api-key';

jest.mock('@newsletters-nx/util');

const send = jest.fn();
(getSecretsManagerClient as jest.Mock).mockReturnValue({ send });

describe('getEmailRenderingApiKey', () => {
	const originalEnv = process.env;

	beforeEach(() => {
		process.env = { ...originalEnv, STAGE: 'CODE' };
		delete process.env.USE_LOCAL_EMAIL_RENDERING;
		send.mockReset();
		clearSecretsCache();
	});
	afterAll(() => {
		process.env = originalEnv;
	});

	it.each([
		['PROD', 'PROD'],
		['CODE', 'CODE'],
		['DEV', 'CODE'],
	])(
		'reads the %s stage key from the %s secret',
		async (stage, secretStage) => {
			process.env.STAGE = stage;
			send.mockResolvedValue({ SecretString: 'the-key' });

			expect(await getEmailRenderingApiKey()).toBe('the-key');
			expect(send).toHaveBeenCalledWith(
				expect.objectContaining({
					input: {
						SecretId: `${secretStage}/newsletters/email-rendering/api-keys/internal`,
					},
				}),
			);
			expect(getEmailRenderingApiKeySecretId(stage)).toBe(
				`${secretStage}/newsletters/email-rendering/api-keys/internal`,
			);
		},
	);

	it('does not load a key for a local email-rendering instance', async () => {
		process.env.USE_LOCAL_EMAIL_RENDERING = 'true';

		expect(await getEmailRenderingApiKey()).toBeUndefined();
		expect(send).not.toHaveBeenCalled();
	});

	it('caches the key between calls', async () => {
		send.mockResolvedValue({ SecretString: 'the-key' });

		await getEmailRenderingApiKey();
		await getEmailRenderingApiKey();
		expect(send).toHaveBeenCalledTimes(1);
	});

	it('throws if the secrets manager request fails', async () => {
		send.mockRejectedValue(new Error('AccessDenied'));

		await expect(getEmailRenderingApiKey()).rejects.toThrow(
			/Could not load the email-rendering API key.*AccessDenied/,
		);
	});

	it.each([{}, { SecretString: '' }])(
		'throws if the secret has no value (%j)',
		async (response) => {
			send.mockResolvedValue(response);

			await expect(getEmailRenderingApiKey()).rejects.toThrow(
				/Could not load the email-rendering API key/,
			);
		},
	);
});
