import type {
	NewsletterCategory,
	RenderingOptions,
} from '@newsletters-nx/newsletters-data-client';
import { afterEach, describe, expect, it } from 'vitest';
import {
	changedLayoutSettingKeys,
	editLayoutHref,
	hasNewsletterLayout,
	initialLayoutSettings,
	mergeLayoutSettings,
	newsletterLayoutPath,
} from './newsletter-layout';

describe('newsletter layout navigation', () => {
	it.each<[NewsletterCategory, boolean]>([
		['article-based', true],
		['article-based-legacy', true],
		['fronts-based', false],
		['manual-send', false],
		['other', false],
	])('offers Layout for %s: %s', (category, expected) => {
		expect(hasNewsletterLayout(category)).toBe(expected);
	});
	it('builds layout links from the newsletter identity', () => {
		expect(newsletterLayoutPath('the-recap', 'layout')).toBe(
			'/newsletters/the-recap/layout',
		);
	});
	describe('Edit layout', () => {
		afterEach(() => {
			window.localStorage.removeItem('switch-layout-editor');
		});
		it('opens the existing rendering options page by default', () => {
			expect(editLayoutHref('the-recap')).toBe(
				'/launched/rendering-options/the-recap',
			);
		});
		it('opens the Stand page when it is switched on', () => {
			window.localStorage.setItem('switch-layout-editor', 'true');
			expect(editLayoutHref('the-recap')).toBe(
				'/newsletters/the-recap/layout/edit',
			);
		});
	});
	it('links to the Edit layout page', () => {
		expect(newsletterLayoutPath('the-recap', 'edit')).toBe(
			'/newsletters/the-recap/layout/edit',
		);
	});
});

describe('saving layout settings', () => {
	const saved: RenderingOptions = {
		displayDate: true,
		displayStandfirst: false,
		displayImageCaptions: false,
		paletteOverride: 'news',
		mainBannerUrl: 'https://example.com/banner.png',
		mainBannerMobileUrl: 'https://example.com/banner-mobile.png',
		displayNewsletterName: true,
	};

	it('fills in the required options for a newsletter that has none', () => {
		expect(initialLayoutSettings(undefined)).toEqual({
			displayDate: false,
			displayStandfirst: false,
			displayImageCaptions: false,
		});
	});

	it('reports only the settings that changed', () => {
		const initial = initialLayoutSettings(saved);
		expect(changedLayoutSettingKeys(initial, { ...initial })).toEqual([]);
		expect(
			changedLayoutSettingKeys(initial, {
				...initial,
				displayStandfirst: true,
				linkListSubheading: ['Elsewhere'],
			}),
		).toEqual(['displayStandfirst', 'linkListSubheading']);
	});

	it('keeps banners and fields the page does not show', () => {
		const initial = initialLayoutSettings(saved);
		expect(
			mergeLayoutSettings(saved, initial, {
				...initial,
				displayStandfirst: true,
			}),
		).toEqual({ ...saved, displayStandfirst: true });
	});

	it('keeps changes saved elsewhere since the page opened', () => {
		const initial = initialLayoutSettings(saved);
		const latest: RenderingOptions = {
			...saved,
			displayDate: false,
			mainBannerUrl: 'https://example.com/new-banner.png',
		};
		expect(
			mergeLayoutSettings(latest, initial, {
				...initial,
				paletteOverride: 'sport',
			}),
		).toEqual({ ...latest, paletteOverride: 'sport' });
	});

	it('can clear an optional setting', () => {
		const initial = initialLayoutSettings(saved);
		expect(
			mergeLayoutSettings(saved, initial, {
				...initial,
				paletteOverride: undefined,
			}),
		).toEqual({ ...saved, paletteOverride: undefined });
	});
});
