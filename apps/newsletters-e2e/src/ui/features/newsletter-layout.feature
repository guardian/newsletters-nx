Feature: Preview a launched newsletter's layout in Stand
	As a newsletter editor
	I want to preview an article-based newsletter inside its own page
	So that I can check the template before editing it

	Background:
		Given an editor's workspace uses the Stand design
		And the layout sample renderer is available

	Scenario: A saved preview can be opened directly and reloaded
		Given a layout newsletter of category "article-based-legacy"
		And layout editing is allowed
		When the editor opens its layout preview
		Then the saved layout preview and both tabs are shown
		And the Edit layout action is shown
		When the editor reloads the layout preview
		Then the saved layout preview and both tabs are shown

	Scenario: An unsupported category has no Layout tab or direct preview
		Given a layout newsletter of category "fronts-based"
		When the editor opens its layout details
		Then no Layout tab is offered
		When the editor opens its layout preview
		Then the editor is returned to its layout details
		And no Layout tab is offered
