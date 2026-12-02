import { HtmlPreview } from '@guardian/stand/HtmlPreviewLoader';
import type {
	EmailRenderingOutput,
	NewsletterData,
} from '@newsletters-nx/newsletters-data-client';
import { useEffect, useState } from 'react';
import { fetchPostApiData } from '../api-requests/fetch-api-data';

const errorMessage = 'Could not load the email preview.';

export const NewsletterLayoutPreview = ({
	newsletter,
}: {
	newsletter: NewsletterData;
}) => {
	const [attempt, setAttempt] = useState(0);
	const [output, setOutput] = useState<EmailRenderingOutput>();
	const [error, setError] = useState<string>();

	useEffect(() => {
		let ignore = false;
		void fetchPostApiData<EmailRenderingOutput>(
			'/api/rendering-templates/preview',
			newsletter,
		).then((data) => {
			if (ignore) {
				return;
			}
			// The edit page re-renders as options change, so each result replaces
			// the last one, whether it succeeded or failed.
			setOutput(data?.html ? data : undefined);
			setError(data?.html ? undefined : errorMessage);
		});
		return () => {
			ignore = true;
		};
	}, [newsletter, attempt]);

	const retry = () => {
		setOutput(undefined);
		setError(undefined);
		setAttempt((count) => count + 1);
	};

	return (
		<section aria-label="Email preview">
			<HtmlPreview
				defaultWidth={650}
				html={output?.html}
				isLoading={!output && !error}
				errorMessage={error}
				attemptLoad={retry}
			/>
			{Boolean(output?.warnings?.length) && (
				<ul aria-label="Preview warnings">
					{output?.warnings?.map(({ message }, index) => (
						<li key={index}>{message}</li>
					))}
				</ul>
			)}
		</section>
	);
};
