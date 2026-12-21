import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Button } from '@guardian/stand/Button';
import { IconButton } from '@guardian/stand/IconButton';
import { SearchInput } from '@guardian/stand/SearchInput';
import { Typography } from '@guardian/stand/Typography';
import type { NewsletterData } from '@newsletters-nx/newsletters-data-client';
import { useRef, useState } from 'react';
import { NewsletterStatusBadge } from '../NewsletterStatusBadge';
import { NewsletterThumbnail } from '../NewsletterThumbnail';

const panelStyles = css`
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackMd};
	padding: ${semantic.spacing.stackMd};
	background-color: ${semantic.colors.bg.base};
`;

const searchStyles = css`
	width: 100%;
	max-width: ${semantic.sizing.input.maxWidthPx};
`;

const resultsStyles = css`
	list-style: none;
	margin: 0;
	padding: 0;
	width: 100%;
	max-height: 336px;
	overflow-y: auto;
	border: 1px solid ${semantic.colors.border.weak};
`;

const resultStyles = css`
	display: flex;
	align-items: center;
	gap: ${semantic.spacing.stackMd};
	min-height: 84px;
	padding: ${semantic.spacing.stackSm} ${semantic.spacing.stackMd};
	background-color: ${semantic.colors.fill.weak};
	border-top: 1px solid ${semantic.colors.border.weak};
	&:first-of-type {
		border-top: none;
	}
`;

const detailsStyles = css`
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackXs};
`;

const nameStyles = css`
	margin: 0;
`;

interface Props {
	sectionTitle: string;
	newsletters: NewsletterData[];
	onAdd: (identityName: string) => void;
	onClose: () => void;
	disabled?: boolean;
}

export const AddNewsletterPanel = ({
	sectionTitle,
	newsletters,
	onAdd,
	onClose,
	disabled,
}: Props) => {
	const [searchText, setSearchText] = useState('');
	const panelRef = useRef<HTMLDivElement>(null);
	const term = searchText.trim().toLowerCase();
	const results = term
		? newsletters.filter((n) => n.name.toLowerCase().includes(term))
		: newsletters;

	return (
		<div
			ref={panelRef}
			css={panelStyles}
			role="region"
			aria-label="Add newsletters"
		>
			<Button variant="tertiary" size="sm" icon="close" onPress={onClose}>
				Close
			</Button>
			<SearchInput
				placeholder="Search"
				dangerouslyOverrideCss={searchStyles}
				aria-label={`Search newsletters to add to ${sectionTitle}`}
				value={searchText}
				onChange={setSearchText}
				autoFocus
			/>
			{results.length === 0 ? (
				<Typography
					element="p"
					variant="bodySm"
					dangerouslyOverrideCss={nameStyles}
				>
					No newsletters found
				</Typography>
			) : (
				<ol css={resultsStyles}>
					{results.map((newsletter) => (
						<li key={newsletter.identityName} css={resultStyles}>
							<IconButton
								symbol="add"
								size="sm"
								variant="secondary"
								ariaLabel={`Add ${newsletter.name}`}
								isDisabled={disabled}
								onPress={() => {
									onAdd(newsletter.identityName);
									// The pressed button is removed from the results, so keep focus in the panel.
									panelRef.current?.querySelector('input')?.focus();
								}}
							/>
							<NewsletterThumbnail
								src={
									newsletter.illustrationSquare ??
									newsletter.illustrationCircle ??
									newsletter.illustrationCard
								}
							/>
							<div css={detailsStyles}>
								<Typography
									element="p"
									variant="bodyBoldMd"
									dangerouslyOverrideCss={nameStyles}
								>
									{newsletter.name}
								</Typography>
								<NewsletterStatusBadge newsletter={newsletter} />
							</div>
						</li>
					))}
				</ol>
			)}
		</div>
	);
};
