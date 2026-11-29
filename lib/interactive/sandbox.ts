/**
 * The sandbox for interactive frames (ADR-004, "The frame"): scripts, and links that open in a
 * new tab. Never `allow-same-origin`, which with `allow-scripts` would be no sandbox at all. Used
 * by the app's frame and repeated in the frames server's CSP. A test fails if it changes;
 * changing it is a change to ADR-004.
 */
export const interactiveFrameSandbox = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';
