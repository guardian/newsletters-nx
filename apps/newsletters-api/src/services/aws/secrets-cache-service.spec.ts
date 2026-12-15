import { getSecretsManagerClient } from '@newsletters-nx/util';
import { clearSecretsCache, getCachedSecret } from './secrets-cache-service';

jest.mock('@newsletters-nx/util');

const send = jest.fn();
(getSecretsManagerClient as jest.Mock).mockReturnValue({ send });

describe('getCachedSecret', () => {
	beforeEach(() => {
		jest.useFakeTimers();
		send.mockReset();
		clearSecretsCache();
	});
	afterEach(() => {
		jest.useRealTimers();
	});

	it('requests the secret when it is not in the cache', async () => {
		send.mockResolvedValue({ SecretString: 'value' });

		expect(await getCachedSecret('my-secret')).toBe('value');
		expect(send).toHaveBeenCalledTimes(1);
		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({ input: { SecretId: 'my-secret' } }),
		);
	});

	it('returns the cached value without another request', async () => {
		send.mockResolvedValue({ SecretString: 'value' });

		await getCachedSecret('my-secret');
		send.mockResolvedValue({ SecretString: 'changed' });

		expect(await getCachedSecret('my-secret')).toBe('value');
		expect(send).toHaveBeenCalledTimes(1);
	});

	it('caches each secret id separately', async () => {
		send.mockImplementation((command: { input: { SecretId: string } }) =>
			Promise.resolve({ SecretString: `value-${command.input.SecretId}` }),
		);

		expect(await getCachedSecret('a')).toBe('value-a');
		expect(await getCachedSecret('b')).toBe('value-b');
		expect(send).toHaveBeenCalledTimes(2);
	});

	it('dedupes concurrent requests for the same secret', async () => {
		let resolveSend!: (value: { SecretString: string }) => void;
		send.mockReturnValue(
			new Promise((resolve) => {
				resolveSend = resolve;
			}),
		);

		const requests = [
			getCachedSecret('my-secret'),
			getCachedSecret('my-secret'),
			getCachedSecret('my-secret'),
		];
		resolveSend({ SecretString: 'value' });

		expect(await Promise.all(requests)).toEqual(['value', 'value', 'value']);
		expect(send).toHaveBeenCalledTimes(1);
	});

	it('requests the secret again once the TTL has expired', async () => {
		send.mockResolvedValue({ SecretString: 'old' });
		await getCachedSecret('my-secret', 1000);

		jest.advanceTimersByTime(999);
		expect(await getCachedSecret('my-secret', 1000)).toBe('old');
		expect(send).toHaveBeenCalledTimes(1);

		jest.advanceTimersByTime(1);
		send.mockResolvedValue({ SecretString: 'new' });
		expect(await getCachedSecret('my-secret', 1000)).toBe('new');
		expect(send).toHaveBeenCalledTimes(2);
	});

	it('does not cache failures', async () => {
		send.mockRejectedValueOnce(new Error('AccessDenied'));
		await expect(getCachedSecret('my-secret')).rejects.toThrow('AccessDenied');

		send.mockResolvedValue({ SecretString: 'value' });
		expect(await getCachedSecret('my-secret')).toBe('value');
		expect(send).toHaveBeenCalledTimes(2);
	});

	it('throws if the secret has no string value', async () => {
		send.mockResolvedValue({});

		await expect(getCachedSecret('my-secret')).rejects.toThrow(
			'secret has no string value',
		);
	});
});
