/**
 * Generate user-agent string for use in api calls to email-rendering api
 *
 * Helps the email-rendering api attribute traffic to newsletters-api
 */
export const getEmailRenderingUserAgent = (): string =>
	`Gu-${process.env.STAGE}-${process.env.STACK}::${process.env.APP}`;
