import { GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { getSecretsManagerClient } from '@newsletters-nx/util';
import { isUsingLocalEmailRendering } from '../../apiDeploymentSettings';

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
		const { SecretString } = await getSecretsManagerClient().send(
			new GetSecretValueCommand({ SecretId: secretId }),
		);
		if (!SecretString) {
			throw new Error('secret has no string value');
		}
		return SecretString;
	} catch (err) {
		const reason = err instanceof Error ? err.message : String(err);
		throw new Error(
			`Could not load the email-rendering API key from secret ${secretId}: ${reason}`,
		);
	}
};
