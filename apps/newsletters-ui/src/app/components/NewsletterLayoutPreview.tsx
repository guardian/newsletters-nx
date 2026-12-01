import { css } from '@emotion/react';
import { semanticColors, semanticSpacing } from '@guardian/stand';
import { HtmlPreview } from '@guardian/stand/HtmlPreviewLoader';
import type {
	ApiResponse,
	EmailRenderingOutput,
	NewsletterData,
} from '@newsletters-nx/newsletters-data-client';
import { useEffect, useState } from 'react';

const previewStyles = css`
	min-width: 0;
	padding-inline: 0;
	border: none;
	border-top: 1px solid ${semanticColors.border.weak};
	padding-top: ${semanticSpacing.stackMd};
	overflow-x: auto;
	justify-content: flex-start;
	/* Column fills the panel so the width selector stays pinned to the right. */
	> div:first-of-type {
		width: 100% !important;
		box-sizing: border-box;
	}
	/* Centre the frame, but keep wide emails scrollable from their start. */
	iframe {
		flex: 1;
		align-self: flex-start;
		margin-inline: auto;
	}
`;
type PreviewResult = {
	newsletter: NewsletterData;
	attempt: number;
	output?: EmailRenderingOutput;
	error?: string;
};

export const NewsletterLayoutPreview = ({
	newsletter,
}: {
	newsletter: NewsletterData;
}) => {
	const [attempt, setAttempt] = useState(0);
	const [result, setResult] = useState<PreviewResult>();
	const current =
		result?.newsletter === newsletter && result.attempt === attempt
			? result
			: undefined;

	useEffect(() => {
		const controller = new AbortController();
		const render = async () => {
			try {
				const response = await fetch('/api/rendering-templates/preview', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(newsletter),
					signal: controller.signal,
				});
				const data =
					(await response.json()) as ApiResponse<EmailRenderingOutput>;
				if (!response.ok || !data.ok || !data.data.html) {
					throw new Error('Could not load the email preview.');
				}
				if (!controller.signal.aborted) {
					setResult({ newsletter, attempt, output: data.data });
				}
			} catch {
				if (!controller.signal.aborted) {
					setResult({
						newsletter,
						attempt,
						error: 'Could not load the email preview.',
					});
				}
			}
		};
		void render();
		return () => controller.abort();
	}, [newsletter, attempt]);

	return (
		<section aria-label="Email preview">
			<HtmlPreview
				defaultWidth={650}
				html={current?.output?.html}
				isLoading={!current}
				errorMessage={current?.error}
				attemptLoad={() => setAttempt((count) => count + 1)}
				cssOverrides={previewStyles}
			/>
			{Boolean(current?.output?.warnings?.length) && (
				<ul aria-label="Preview warnings">
					{current?.output?.warnings?.map(({ message }, index) => (
						<li key={index}>{message}</li>
					))}
				</ul>
			)}
		</section>
	);
};
