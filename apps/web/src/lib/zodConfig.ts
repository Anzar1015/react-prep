import { config } from 'zod';

// The site's CSP forbids eval. Unless told otherwise, zod tries `new Function`
// as each object schema is created, to see whether it may compile faster
// parsers, and the browser reports a violation. Import this module before
// any module that creates schemas, such as @reactprep/shared.
config({ jitless: true });
