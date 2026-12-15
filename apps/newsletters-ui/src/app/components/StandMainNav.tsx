import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Avatar as StandAvatar } from '@guardian/stand/Avatar';
import type { TopBarTheme } from '@guardian/stand/TopBar';
import {
	TopBar,
	TopBarContainerLeft,
	TopBarNavigation,
	TopBarToolName,
} from '@guardian/stand/TopBar';
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { usePermissions, useProfile } from '../hooks/user-hooks';
import '@guardian/stand/util/reset.css';

interface NavLink {
	path: string;
	label: string;
}

const topBarTheme: TopBarTheme = {
	backgroundColor: semantic.colors.bg.accentStrong,
	borderTop: `${semantic.sizing.border.default} solid ${semantic.colors.border.strong}`,
	borderRight: `${semantic.sizing.border.default} solid ${semantic.colors.border.strong}`,
	borderBottom: `${semantic.sizing.border.default} solid ${semantic.colors.border.weak}`,
	borderLeft: `${semantic.sizing.border.default} solid ${semantic.colors.border.strong}`,

	collapsedNavMenu: {
		button: {
			color: semantic.colors.text.strongerInverse,
			active: { backgroundColor: semantic.colors.fill.accentStrongPressed },
			hovered: { backgroundColor: semantic.colors.fill.accentStrongHover },
		},
		popover: {
			backgroundColor: semantic.colors.bg.accentStrong,
		},
	},
	toolName: {
		color: semantic.colors.text.strongerInverse,
	},
	navigation: {
		shared: {
			menuOpen: {
				selected: {
					backgroundColor: semantic.colors.fill.selectedStrong,
				},
			},
		},
		selected: {
			color: semantic.colors.text.strongerInverse,
			borderBottom: `${semantic.sizing.border.extraWide} solid ${semantic.colors.border.selectedInverse}`,
		},
		unselected: {
			color: semantic.colors.text.strongerInverse,
		},
	},
};

/** Make the top bar a css anchoring target */
const topBarStyle = css`
	anchor-name: --top-bar;
`;

export function StandMainNav() {
	const userProfile = useProfile();
	const userName = userProfile?.name ?? 'Logged in user';
	const permissions = usePermissions();
	const { pathname } = useLocation();

	const navLinks: NavLink[] = [
		{ path: '/all', label: 'All newsletters' },
		{ path: '/layouts', label: 'Newsletters hub' },
		permissions?.editEverything
			? { path: '/drafts/newsletter-data', label: 'Create new newsletter' }
			: null,
	].filter((link): link is NavLink => link !== null);

	const menuItemIsSelected = useMemo(() => {
		return (path: string, pathname: string): boolean => {
			if (!pathname.startsWith(path)) {
				return false;
			}
			return !navLinks.some(
				(link) =>
					link.path !== path &&
					pathname.startsWith(link.path) &&
					link.path.length > path.length,
			);
		};
	}, [navLinks]);

	return (
		<TopBar theme={topBarTheme} dangerouslyOverrideCss={topBarStyle}>
			<TopBarToolName
				name="Newsletter"
				href="/"
				collapsedHoverText={'Back'}
				hoverText="Back to dashboard"
				favicon={{
					icon: 'email',
					theme: {
						color: {
							background: semantic.colors.fill.accentStrong,
							text: semantic.colors.text.strongerInverse,
						},
					},
				}}
			/>
			<TopBarContainerLeft>
				{navLinks.map(({ path, label }) => (
					<TopBarNavigation
						text={label}
						href={path}
						isSelected={menuItemIsSelected(path, pathname)}
						key={label}
					/>
				))}
			</TopBarContainerLeft>
			<StandAvatar
				src={userProfile?.picture ?? ''}
				alt={userName}
				initials={userName.charAt(0)}
				size="sm"
			/>
		</TopBar>
	);
}
