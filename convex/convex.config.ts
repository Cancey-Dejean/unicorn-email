import resend from '@convex-dev/resend/convex.config.js';
import { defineApp } from 'convex/server';

const app = defineApp();
// Transactional email through Resend (issue 69): team invites.
app.use(resend);

export default app;
