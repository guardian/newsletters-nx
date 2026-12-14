import type { EmailRenderingOutput } from '@newsletters-nx/newsletters-data-client';
import type { Express } from 'express';
import { fetchEmailRendering } from '../../services/email-rendering/fetch-email-rendering';
import { newsletterStore } from '../../services/storage';
import { errorContext, log } from '../logger';
import {
	makeErrorResponse,
	makeSuccessResponse,
	mapStorageFailureReasonToStatusCode,
} from '../responses';

export type RenderingTemplate = {
	id: string;
	status: string;
	title: string;
};

const TEMPLATES_LIST_PATH = '/info/templates/';
const NEWSLETTER_RENDER_PATH = '/data-article/render-template.json';

const TEMPLATES_FAILURE_MESSAGE =
	'Failed to get list of templates from the email-rendering service.';
const PREVIEW_FAILURE_MESSAGE = 'Failed to fetch from email rendering';

/** Returns the rendered email, or throws if the request fails or is not ok. */
async function renderPreview(
	newsletter: unknown,
): Promise<EmailRenderingOutput> {
	const emailRenderingResponse = await fetchEmailRendering(
		NEWSLETTER_RENDER_PATH,
		{
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(newsletter),
		},
	);

	if (!emailRenderingResponse.ok) {
		throw new Error(
			`email-rendering responded with status ${emailRenderingResponse.status}`,
		);
	}

	return (await emailRenderingResponse.json()) as EmailRenderingOutput;
}

export function registerRenderingTemplatesRoutes(app: Express) {
	app.get('/api/rendering-templates', async (req, res) => {
		try {
			const fetchResponse = await fetchEmailRendering(TEMPLATES_LIST_PATH);
			if (!fetchResponse.ok) {
				throw new Error(
					`email-rendering responded with status ${fetchResponse.status}`,
				);
			}

			const body = (await fetchResponse.json()) as RenderingTemplate[];
			return res.send(makeSuccessResponse(body));
		} catch (err) {
			log('error', TEMPLATES_FAILURE_MESSAGE, errorContext(err));
			return res.status(500).send(makeErrorResponse(TEMPLATES_FAILURE_MESSAGE));
		}
	});

	app.get<{ newsletterId: string }>(
		'/api/rendering-templates/preview/:newsletterId',
		async (req, res) => {
			const { newsletterId } = req.params;
			const storageResponse = await newsletterStore.readByName(newsletterId);

			if (!storageResponse.ok) {
				return res
					.status(mapStorageFailureReasonToStatusCode(storageResponse.reason))
					.send(makeErrorResponse(storageResponse.message));
			}

			try {
				const output = await renderPreview(storageResponse.data);
				return res.send(makeSuccessResponse(output));
			} catch (err) {
				log('error', PREVIEW_FAILURE_MESSAGE, errorContext(err));
				return res.status(500).send(makeErrorResponse(PREVIEW_FAILURE_MESSAGE));
			}
		},
	);

	app.post('/api/rendering-templates/preview', async (req, res) => {
		try {
			const output = await renderPreview(req.body);
			return res.send(makeSuccessResponse(output));
		} catch (err) {
			log('error', PREVIEW_FAILURE_MESSAGE, errorContext(err));
			return res.status(500).send(makeErrorResponse(PREVIEW_FAILURE_MESSAGE));
		}
	});
}
