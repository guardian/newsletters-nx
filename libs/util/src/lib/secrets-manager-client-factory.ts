import { SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import * as creds from '@aws-sdk/credential-providers';

export const getSecretsManagerClient = () => {
	const { STAGE } = process.env;

	if (STAGE === 'DEV') {
		return new SecretsManagerClient({
			region: 'eu-west-1',
			credentials: creds.fromIni({ profile: 'frontend' }),
		});
	}
	return new SecretsManagerClient({
		region: 'eu-west-1',
	});
};
