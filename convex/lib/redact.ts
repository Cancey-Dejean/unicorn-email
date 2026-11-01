// What the audit log leaves out when it shows an admin's note (issue 55). A note is free text, so
// it can hold someone's contact details or a card number. The stored event is never changed.

const emails = /[^\s@]+@[^\s@]+\.\w+/g;
/** Seven or more digits, with the spaces and punctuation of a phone or card number between. */
const longNumbers = /\+?\d(?:[\s().-]*\d){6,}/g;

export const redacted = '[redacted]';

export const redactNote = (note: string) =>
	note.replace(emails, redacted).replace(longNumbers, redacted);
