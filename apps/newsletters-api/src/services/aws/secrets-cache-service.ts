import { GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { getSecretsManagerClient } from '@newsletters-nx/util';

// TODO: Consider updating this based on cost.
const DEFAULT_TTL_MS = 5 * 60 * 1000;

type CacheEntry = { value: string; expiresAt: number };

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<string>>();

const fetchSecret = async (secretId: string): Promise<string> => {
	const { SecretString } = await getSecretsManagerClient().send(
		new GetSecretValueCommand({ SecretId: secretId }),
	);
	if (!SecretString) {
		throw new Error('secret has no string value');
	}
	return SecretString;
};

/**
 * Returns the string value of a secret, caching it for ttlMs so that
 * Secrets Manager is not called on every request. Failures are not cached.
 */
export const getCachedSecret = async (
	secretId: string,
	ttlMs: number = DEFAULT_TTL_MS,
): Promise<string> => {
	const cached = cache.get(secretId);
	if (cached && cached.expiresAt > Date.now()) {
		return cached.value;
	}

	const pending = inFlight.get(secretId);
	if (pending) {
		return pending;
	}

	const request = fetchSecret(secretId)
		.then((value) => {
			cache.set(secretId, { value, expiresAt: Date.now() + ttlMs });
			return value;
		})
		.finally(() => {
			inFlight.delete(secretId);
		});
	inFlight.set(secretId, request);
	return request;
};

export const clearSecretsCache = (): void => {
	cache.clear();
	inFlight.clear();
};
