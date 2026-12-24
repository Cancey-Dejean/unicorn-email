// The approved component registry (ADR-004, "The component registry"). Every component an
// interactive promotion may use is an entry here, one per version, written and reviewed by us.
// Designers choose entries and give them props; they never write code.
//
// Each entry needs its code in `runtime/components.ts` too. The build (`scripts/build-interactive.ts`)
// compiles the runtime with what is listed here, and CI checks every library against the lockfile.
//
// This file holds only data, no component code, because Convex imports it too: `storeArtifact`
// checks each promotion's manifest against it (`convex/lib/interactive/manifest.ts`).
import type { ObjectSchema } from '../../convex/lib/interactive/props';

/** A third-party package a component uses, pinned at the version that was reviewed. */
export type RegistryLibrary = {
	/** The package name, as in package.json. */
	name: string;
	/** The exact version reviewed. package.json must pin it exactly, with no range. */
	version: string;
	/** The lockfile's integrity hash for that version, e.g. `sha512-…`. */
	integrity: string;
};

export type RegistryReview = {
	/** Who reviewed this version's code and its libraries. */
	by: string;
	/** When, as `YYYY-MM-DD`. */
	on: string;
	/** A link to the review, usually its pull request. */
	link: string;
};

export type RegistryEntry = {
	/** Stable identifier, e.g. `carousel`. A manifest pins it with the version. */
	name: string;
	/** Semantic version, e.g. `1.2.0`. */
	version: string;
	/**
	 * The component's props, every one bounded (threat model T8). A manifest's props must pass it,
	 * and they are all the component ever reads.
	 */
	props: ObjectSchema;
	/** The fixed list of event names the component may report, e.g. `slide-viewed`. */
	engagement: readonly string[];
	/** How the component looks with no script, for the designer's guidance. */
	fallback: string;
	/** What changes under `prefers-reduced-motion`. */
	motion: string;
	libraries: readonly RegistryLibrary[];
	review: RegistryReview;
	/** Set to stop the component rendering anywhere; its promotions show their static fallback. */
	withdrawn?: { on: string; reason: string };
};

export const registry: readonly RegistryEntry[] = [
	{
		// Design 26, option 1 (docs/design/references.md). Code: runtime/countdown.ts.
		name: 'countdown',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** When it ends, with its offset from UTC. */
				endsAt: { type: 'datetime' },
				/** Above the tiles, e.g. "Sale ends in". */
				label: { type: 'text', maxLength: 40, minLength: 1 },
				/** Replaces the tiles once it ends. */
				endedText: { type: 'text', maxLength: 120, minLength: 1 },
				/** The smallest unit shown: seconds (the default) or minutes, for a calmer clock. */
				units: { type: 'enum', values: ['seconds', 'minutes'] },
				/** The labels under the tiles, for a promotion not in English. */
				unitLabels: {
					type: 'object',
					fields: {
						days: { type: 'text', maxLength: 16, minLength: 1 },
						hours: { type: 'text', maxLength: 16, minLength: 1 },
						minutes: { type: 'text', maxLength: 16, minLength: 1 },
						seconds: { type: 'text', maxLength: 16, minLength: 1 }
					}
				}
			},
			optional: ['units', 'unitLabels']
		},
		engagement: ['ended'],
		fallback:
			'Nothing: the slot stays empty. Put the end date in the static version, e.g. "Ends Sunday 30 November at midnight".',
		motion:
			'Each new number slides in; with reduced motion it changes in place. Nothing else moves.',
		libraries: [],
		review: {
			by: 'Cancey Dejean',
			on: '2026-11-29',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/pull/278'
		}
	},
	{
		// Design 27, option 2 (docs/design/references.md). Code: runtime/carousel.ts.
		name: 'carousel',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** Above the row, naming it for everyone, e.g. "Winter collection". */
				label: { type: 'text', maxLength: 60, minLength: 1 },
				slides: {
					type: 'list',
					minItems: 2,
					maxItems: 10,
					items: {
						type: 'object',
						fields: {
							image: { type: 'image' },
							/** What the image shows, for readers who can't see it. */
							alt: { type: 'text', maxLength: 160, minLength: 1 },
							title: { type: 'text', maxLength: 60, minLength: 1 },
							caption: { type: 'text', maxLength: 120, minLength: 1 },
							/** Opened in a new tab through the bridge, on the reader's click. */
							link: { type: 'link' },
							/** The link's words; without them, the title is the link. */
							linkText: { type: 'text', maxLength: 30, minLength: 1 }
						},
						optional: ['caption', 'link', 'linkText']
					}
				},
				/** The shape of every image: landscape 4:3 (the default), square, or portrait 4:5. */
				aspect: { type: 'enum', values: ['landscape', 'square', 'portrait'] },
				/** One card and a bit in view (the default), or two and a bit on a wide pane. */
				perView: { type: 'enum', values: ['one', 'two'] }
			},
			optional: ['aspect', 'perView']
		},
		engagement: ['browsed', 'opened'],
		fallback:
			'Nothing: the slot stays empty. Put the pieces in the static version, e.g. the images in a row or a column, each with its link.',
		motion:
			'The arrows glide the row to the next card; with reduced motion it jumps. Swiping is the reader’s own scrolling. Nothing moves by itself.',
		libraries: [],
		review: {
			by: 'Cancey Dejean',
			on: '2026-11-29',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/pull/279'
		}
	},
	{
		// Design 28, option 2 (docs/design/references.md). Code: runtime/accordion.ts.
		name: 'accordion',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** Above the cards, naming the list for everyone, e.g. "Before you order". */
				label: { type: 'text', maxLength: 60, minLength: 1 },
				items: {
					type: 'list',
					minItems: 2,
					maxItems: 12,
					items: {
						type: 'object',
						fields: {
							/** The question or heading, the button that opens the answer. */
							title: { type: 'text', maxLength: 100, minLength: 1 },
							/** The answer: sanitized markup, so bold, lists and links but never script. */
							body: { type: 'richText', maxLength: 2_000 }
						}
					}
				},
				/** Whether the first answer starts open. Off by default. */
				openFirst: { type: 'boolean' },
				/** Whether several answers can be open at once (the default) or one at a time. */
				allowMultiple: { type: 'boolean' }
			},
			optional: ['label', 'openFirst', 'allowMultiple']
		},
		engagement: ['expanded'],
		fallback:
			'Nothing: the slot stays empty. Put the questions and answers in the static version, all open.',
		motion:
			'The chevron turns and the open card’s tint fades in; with reduced motion both change at once. Answers appear in place, nothing slides, and nothing moves by itself.',
		libraries: [],
		review: {
			by: 'Cancey Dejean',
			on: '2026-11-29',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/pull/281'
		}
	},
	{
		// Design 30, option 1 (docs/design/references.md). Code: runtime/tabs.ts.
		name: 'tabs',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** What the tabs are about, for screen readers only, e.g. "About the Fjord table". */
				label: { type: 'text', maxLength: 60, minLength: 1 },
				items: {
					type: 'list',
					minItems: 2,
					maxItems: 8,
					items: {
						type: 'object',
						fields: {
							/** The tab's name in the row. */
							title: { type: 'text', maxLength: 30, minLength: 1 },
							/** Its panel: sanitized markup, so bold, lists and links but never script. */
							body: { type: 'richText', maxLength: 2_000 }
						}
					}
				}
			}
		},
		engagement: ['switched'],
		fallback:
			'Nothing: the slot stays empty. Put every panel in the static version, one after another under its title.',
		motion:
			'The line slides to the chosen tab and its panel fades in; with reduced motion both change at once. The height never changes, and nothing moves by itself.',
		libraries: [],
		review: {
			by: 'PENDING: owner review',
			on: '2026-12-24',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/issues/280'
		}
	},
	{
		// Design 31, option 1 (docs/design/references.md). Code: runtime/quiz.ts.
		name: 'quiz',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** Above the first question, naming the quiz for everyone, e.g. "Which table suits you?". */
				title: { type: 'text', maxLength: 80, minLength: 1 },
				questions: {
					type: 'list',
					minItems: 1,
					maxItems: 6,
					items: {
						type: 'object',
						fields: {
							text: { type: 'text', maxLength: 120, minLength: 1 },
							/** By position: the first answer points to the first result, and so on. */
							answers: {
								type: 'list',
								minItems: 2,
								maxItems: 4,
								items: { type: 'text', maxLength: 60, minLength: 1 }
							}
						}
					}
				},
				/** As many as each question has answers. Answers past the last result aren't shown. */
				results: {
					type: 'list',
					minItems: 2,
					maxItems: 4,
					items: {
						type: 'object',
						fields: {
							title: { type: 'text', maxLength: 60, minLength: 1 },
							text: { type: 'text', maxLength: 300, minLength: 1 },
							/** Opened in a new tab through the bridge, on the reader's click. */
							link: { type: 'link' },
							linkText: { type: 'text', maxLength: 40, minLength: 1 },
							image: { type: 'image' },
							/** What the image shows, for readers who can't see it. */
							alt: { type: 'text', maxLength: 160, minLength: 1 }
						},
						optional: ['image', 'alt']
					}
				},
				/** The quiz's own words, for a promotion not in English. */
				labels: {
					type: 'object',
					fields: {
						/** `{n}` is the question's number and `{total}` how many there are. */
						progress: { type: 'text', maxLength: 40, minLength: 1 },
						back: { type: 'text', maxLength: 24, minLength: 1 },
						next: { type: 'text', maxLength: 24, minLength: 1 },
						/** Next, on the last question. */
						finish: { type: 'text', maxLength: 24, minLength: 1 },
						/** Above the result. */
						match: { type: 'text', maxLength: 24, minLength: 1 },
						restart: { type: 'text', maxLength: 24, minLength: 1 }
					}
				}
			},
			optional: ['labels']
		},
		engagement: ['started', 'finished'],
		fallback:
			'Nothing: the slot stays empty. Put every result, with its link, in the static version.',
		motion:
			'Questions fade from one to the next and the bar fills; with reduced motion both change at once. The height never changes, and nothing moves by itself.',
		libraries: [],
		review: {
			by: 'PENDING: owner review',
			on: '2026-12-24',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/issues/280'
		}
	},
	{
		// Design 32, option 1 (docs/design/references.md). Code: runtime/before-after.ts.
		name: 'before-after',
		version: '1.0.0',
		props: {
			type: 'object',
			fields: {
				/** Above the pictures, naming the slider for everyone. */
				title: { type: 'text', maxLength: 80, minLength: 1 },
				/** On the left. */
				before: {
					type: 'object',
					fields: {
						image: { type: 'image' },
						/** What the image shows, for readers who can't see it. */
						alt: { type: 'text', maxLength: 160, minLength: 1 },
						/** In the picture's corner: "Before" if left out. */
						label: { type: 'text', maxLength: 24, minLength: 1 }
					},
					optional: ['label']
				},
				/** On the right. */
				after: {
					type: 'object',
					fields: {
						image: { type: 'image' },
						/** What the image shows, for readers who can't see it. */
						alt: { type: 'text', maxLength: 160, minLength: 1 },
						/** In the picture's corner: "After" if left out. */
						label: { type: 'text', maxLength: 24, minLength: 1 }
					},
					optional: ['label']
				},
				/** The shape of both images: landscape 4:3 (the default), square, or portrait 4:5. */
				aspect: { type: 'enum', values: ['landscape', 'square', 'portrait'] },
				/** How much of the before image shows at first, in percent: 50 if left out. */
				start: { type: 'number', min: 10, max: 90, integer: true }
			},
			optional: ['aspect', 'start']
		},
		engagement: ['compared'],
		fallback:
			'Nothing: the slot stays empty. Put both images in the static version, one above the other, each with its label.',
		motion: 'None of its own: the line only follows the reader, so reduced motion changes nothing.',
		libraries: [],
		review: {
			by: 'PENDING: owner review',
			on: '2026-12-24',
			link: 'https://github.com/Cancey-Dejean/unicorn-email/issues/280'
		}
	}
];
