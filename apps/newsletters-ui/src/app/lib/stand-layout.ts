/**
 * Shared sticky-list CSS custom properties.
 * Keep this as an extraction seam while this behavior lives in app code.
 */
export const stickyListHeaderOffsetVar = '--sticky-list-header-offset';
export const stickyListLayerVar = '--sticky-list-layer';

/**
 * Edit layout puts the options beside the preview above this width, and each
 * scrolls on its own. At or below it they stack and the page scrolls as normal.
 */
const layoutEditorStackedWidth = 600;
export const layoutEditorSideBySide = `@media (min-width: ${layoutEditorStackedWidth + 1}px)`;
export const layoutEditorStacked = `@media (max-width: ${layoutEditorStackedWidth}px)`;
