import { isUsingLocalEmailRendering } from '../../apiDeploymentSettings';
import { getCachedSecret } from '../aws/secrets-cache-service';

export const getEmailRenderingApiKeySecretId = (
	stage: string | undefined,
): string =>
	`${stage === 'PROD' ? 'PROD' : 'CODE'}/newsletters/email-rendering/api-keys/internal`;

/**
 * Loads the email-rendering API key from Secrets Manager on demand.
 * Returns undefined when using a local email-rendering instance, which needs no key.
 * Throws if the key cannot be loaded.
 */
export const getEmailRenderingApiKey = async (): Promise<
	string | undefined
> => {
	if (isUsingLocalEmailRendering()) {
		return undefined;
	}

	const secretId = getEmailRenderingApiKeySecretId(process.env.STAGE);
	try {
		return await getCachedSecret(secretId);
	} catch (err) {
		const reason = err instanceof Error ? err.message : String(err);
		throw new Error(
			`Could not load the email-rendering API key from secret ${secretId}: ${reason}`,
		);
	}
};
