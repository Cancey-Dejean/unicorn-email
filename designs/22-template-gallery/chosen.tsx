'use client';

// 22 Template gallery and snippets · Chosen: option 1, with option 3's snippets sheet
//
// New promotion opens option 1's full-page picker: Unicorn Email's starters by goal, your
// templates and your past promotions as tabs; pick one, name the promotion, start. In the editor,
// option 3's Snippets sheet: your snippets to insert, and Save selection to keep the HTML
// selected in the code as a new one.
//
// Mobbin references (researched through the Mobbin MCP):
// - Mailchimp — https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52
//   Taken: choosing a template in a full-page view over the app, with a close in the corner.
// - Squarespace — https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279
//   Taken: goals as tabs across the top, "Previously used" among them, and Start blank.
// - Flodesk — https://mobbin.com/screens/ce6cd555-f787-4cac-98ff-29ced8bc4eeb
//   Taken: saved blocks as a column of previews beside the email, to drop back in.
import { useState } from 'react';
import { EditorWithSaving } from './option-3';
import { StartPicker } from './option-1';
import { Controls } from './parts/controls';

type View = 'start' | 'editor';

export default function PickerWithSnippetsSheet() {
	const [view, setView] = useState<View>('start');
	return (
		<>
			<Controls
				value={view}
				onChange={setView}
				views={[
					{ value: 'start', label: 'New promotion' },
					{ value: 'editor', label: 'Snippets in the editor' }
				]}
			/>
			{view === 'start' ? <StartPicker /> : <EditorWithSaving />}
		</>
	);
}
