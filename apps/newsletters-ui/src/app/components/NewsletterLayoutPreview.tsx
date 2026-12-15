import { css } from '@emotion/react';
import { HtmlPreview } from '@guardian/stand/HtmlPreviewLoader';
import type {
	EmailRenderingOutput,
	NewsletterData,
} from '@newsletters-nx/newsletters-data-client';
import { useEffect, useState } from 'react';
import { fetchPostApiData } from '../api-requests/fetch-api-data';
import {
	layoutEditorSideBySide,
	layoutEditorStacked,
} from '../lib/stand-layout';

const errorMessage = 'Could not load the email preview.';

// The preview's usual height, used when it isn't filling a column.
const PREVIEW_MIN_HEIGHT = 600;

// Fills the column it's in, so the email scrolls inside the preview frame and
// the column itself never needs to scroll.
const fillSectionStyles = css`
	display: flex;
	flex-direction: column;
	${layoutEditorSideBySide} {
		flex: 1;
		min-height: 0;
	}
	${layoutEditorStacked} {
		min-height: ${PREVIEW_MIN_HEIGHT}px;
	}
`;

const fillPreviewStyles = css`
	flex: 1;
	min-height: 0;
`;

export const NewsletterLayoutPreview = ({
	newsletter,
	fillHeight = false,
}: {
	newsletter: NewsletterData;
	/** Fill the height of a flex column instead of using a fixed height. */
	fillHeight?: boolean;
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
		<section
			aria-label="Email preview"
			css={fillHeight ? fillSectionStyles : undefined}
		>
			<HtmlPreview
				defaultWidth={650}
				minHeight={fillHeight ? 0 : PREVIEW_MIN_HEIGHT}
				dangerouslyOverrideCss={fillHeight ? fillPreviewStyles : undefined}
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
