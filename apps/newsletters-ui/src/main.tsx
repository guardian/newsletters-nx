import { css } from '@emotion/react';
import { base } from '@guardian/stand';
import { Stand } from '@guardian/stand/Stand';
import { ToastRegion } from '@guardian/stand/Toast';
import { ThemeProvider } from '@mui/material';
import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { DefaultStyles } from './app/components/DefaultStyles';
import { allNewslettersRoute } from './app/routes/all-newsletters';
import { draftRoute } from './app/routes/drafts';
import { homeRoute } from './app/routes/home';
import { launchedRoute } from './app/routes/launched';
import { layoutsRoute } from './app/routes/layouts';
import { newslettersRoutes } from './app/routes/newsletters';
import { appTheme } from './app-theme';
import { addGuardianFonts } from './fonts';

addGuardianFonts(document);

const router = createBrowserRouter([
	homeRoute,
	draftRoute,
	launchedRoute,
	layoutsRoute,
	// Only registered when `switch-legacy` is off.
	...newslettersRoutes,
	// Always registered; AllNewslettersView itself shows a message in place
	// of the table when the Stand design isn't enabled.
	allNewslettersRoute,
]);

/** Position all toasts under the top bar */
const toastStyles = css`
	position: fixed;
	position-anchor: --top-bar;
	top: anchor(bottom);
	margin-top: ${base.spacing['20Px']};
`;

const root = ReactDOM.createRoot(
	document.getElementById('root') as HTMLElement,
);
root.render(
	<StrictMode>
		<DefaultStyles>
			<Stand includeGuardianHeadlineFont includeGuardianTextEgyptianFont>
				<ThemeProvider theme={appTheme}>
					<RouterProvider router={router} />
					<ToastRegion
						toastProps={{
							dangerouslyOverrideCss: toastStyles,
						}}
					/>
				</ThemeProvider>
			</Stand>
		</DefaultStyles>
	</StrictMode>,
);
