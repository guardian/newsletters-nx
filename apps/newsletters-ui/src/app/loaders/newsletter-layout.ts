import type {
	NewsletterData,
	UserPermissions,
} from '@newsletters-nx/newsletters-data-client';
import type { LoaderFunctionArgs } from 'react-router-dom';
import { fetchApiData } from '../api-requests/fetch-api-data';

export type NewsletterLayoutEditData = {
	newsletter?: NewsletterData;
	canEdit: boolean;
};

// Permissions are loaded with the newsletter so editors without permission are
// redirected before the page renders.
export const newsletterLayoutEditLoader = async ({
	params,
}: LoaderFunctionArgs): Promise<NewsletterLayoutEditData> => {
	const { id } = params;
	if (!id) {
		return { canEdit: false };
	}
	const [newsletter, permissions] = await Promise.all([
		fetchApiData<NewsletterData>(`/api/newsletters/${encodeURIComponent(id)}`),
		fetchApiData<UserPermissions>('/api/user/permissions'),
	]);
	return { newsletter, canEdit: permissions?.editEverything ?? false };
};
