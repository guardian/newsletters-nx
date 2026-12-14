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
		When the editor opens their layout preview
		Then the saved layout preview and both tabs are shown
		And the Edit layout action is shown
		When the editor reloads the layout preview
		Then the saved layout preview and both tabs are shown

	Scenario: The preview is shown when the renderer responds successfully
		Given a layout newsletter of category "article-based"
		When the editor opens their layout preview
		Then the email preview is shown
		And no preview error is shown

	Scenario: An error and a retry option are shown when the preview cannot be loaded
		Given a layout newsletter of category "article-based"
		And the layout renderer fails to respond
		When the editor opens their layout preview
		Then the preview error and a retry option are shown
		And no email preview is shown

	Scenario: An unsupported category has no Layout tab or direct preview
		Given a layout newsletter of category "fronts-based"
		When the editor opens their layout details
		Then no Layout tab is offered
		When the editor opens their layout preview
		Then the editor is returned to its layout details
		And no Layout tab is offered

	Scenario: An editor opens Edit layout and cancels without saving
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout preview
		And the editor chooses Edit layout
		Then the Edit newsletter layout page is shown with a preview
		When the editor cancels the newsletter layout changes
		Then the saved layout preview and both tabs are shown

	Scenario: The layout options and the preview fit on the screen
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		Then the layout options and the preview each fit on the screen

	Scenario: Edit layout is only open to editors with permission
		Given a layout newsletter of category "article-based-legacy"
		And layout editing is not allowed
		When the editor opens their layout editor
		Then the saved layout preview and both tabs are shown
		And the Edit layout action is not shown

	Scenario: An editor changes the theme and hero options and saves
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		Then the "Palette override" is "None"
		When the editor chooses "Opinion" for the "Palette override"
		And the editor turns on "Show standfirst"
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then the "Palette override" is "Opinion"
		And "Show standfirst" is ticked

	Scenario: An editor sets a custom footer email
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		And the editor enters "not-an-email" as the custom footer email
		And the editor saves the newsletter layout
		Then the custom footer email error is shown
		When the editor enters "editor@theguardian.com" as the custom footer email
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then the custom footer email is "editor@theguardian.com"

	Scenario: An editor sets the bullet list style and breaking news
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		Then the "Bullet list style" is "None"
		When the editor chooses "Lined" for the "Bullet list style"
		Then the preview shows the "lined" bullet list style
		When the editor turns on "Include breaking news section"
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then the "Bullet list style" is "Lined"
		And "Include breaking news section" is ticked

	Scenario: An editor adds subheadings and cannot save an empty one
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		Then "Link list sections" has no subheadings
		When the editor adds the subheading "Elsewhere" to "Link list sections"
		And the editor adds an empty subheading to "Dark subheading sections"
		And the editor saves the newsletter layout
		Then the empty subheading error is shown
		When the editor removes subheading 1 from "Dark subheading sections"
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then "Link list sections" has the subheading "Elsewhere"
		And "Dark subheading sections" has no subheadings

	Scenario: An editor adds a "Read more" section
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		And the editor adds an item to '"Read more" sections' with:
			| Subheading  | More on food                     |
			| Wording     | Read more food                   |
			| Onward path | https://www.theguardian.com/food |
		Then the preview shows the "Read more" section "More on food"
		When the editor saves the newsletter layout
		Then the onward path error is shown
		When the editor enters "/food" as the "Onward path" of '"Read more" sections' item 1
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then the "Onward path" of '"Read more" sections' item 1 is "/food"

	Scenario: An editor adds an Automated Fronts section
		Given a layout newsletter of category "article-based"
		And layout editing is allowed
		When the editor opens their layout editor
		And the editor adds an item to "Automated Fronts sections" with:
			| Subheading   | Top stories |
			| Front path   | /uk         |
			| Section name | UK          |
		And the editor chooses "Numbered list with keyword" as the "Layout function" of "Automated Fronts sections" item 1
		And the editor saves the newsletter layout
		Then the saved layout preview and both tabs are shown
		When the editor opens their layout editor
		Then "Numbered list with keyword" is chosen as the "Layout function" of "Automated Fronts sections" item 1
