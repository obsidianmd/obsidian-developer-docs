---
aliases:
  - Plugins/Releasing/Submission requirements for plugins
description: Plugin-specific requirements, beyond the Developer policies, that all plugins must follow to be published.
permalink: community-directory/submission-requirements-for-plugins
publish: true
---

This page lists extends the [[Developer policies]] with plugin-specific requirements that all plugins must follow to be published.

## Only use `fundingUrl` to link to services for financial support

Use [[Manifest#fundingUrl|fundingUrl]] if you accept financial support for your plugin, using services like Buy Me A Coffee or GitHub Sponsors.

If you don't accept donations, remove `fundingUrl` from your manifest.

## Set an appropriate `minAppVersion`

The `minAppVersion` in the [[Reference/Manifest|Manifest]] should be set to the minimum required version of the Obsidian app that your plugin is compatible with.
If you don't know what an appropriate version number is, use the latest stable build number.

## Keep plugin descriptions short and simple

Good plugin descriptions help users understand your plugin quickly and succinctly. Good descriptions often start with an action statement such as:

- "Translate selected text into..."
- "Generate notes automatically from..."
- "Import notes from..."
- "Sync highlights and annotations from..."
- "Open links in..."

Avoid starting your description with "This is a plugin", because it'll be obvious to users in the context of the Community Plugins directory.

Your description should:

- Follow the [Obsidian style guide](https://help.obsidian.md/Contributing+to+Obsidian/Style+guide).
- Have 250 characters maximum.
- End with a period `.`.
- Avoid using emoji or special characters.
- Use correct capitalization for acronyms, proper nouns and trademarks such as "Obsidian", "Markdown", "PDF". If you are not sure how to capitalize a term, refer to its website or Wikipedia description.

## Node.js and Electron APIs are only allowed on desktop

The Node.js and Electron APIs are only available in the desktop version of Obsidian. For example, Node.js modules like `node:fs`, `node:crypto`, and `node:os`, are only available on desktop.

If your plugin uses any of these APIs, you **must** do one of the following:

- If your plugin can't work without them, set `isDesktopOnly` to `true` in the `manifest.json`.
- If only some features need them and the rest of your plugin works on mobile, keep `isDesktopOnly` set to `false`, and load the module only after checking `Platform.isDesktop`.

For example, this function loads `node:os` on desktop, and returns `null` on mobile:

```ts
import { Platform } from 'obsidian';

function getTempFolder(): string | null {
	if (!Platform.isDesktop) {
		return null;
	}

	const os = require('node:os') as typeof import('node:os');
	return os.tmpdir();
}
```

Don't import these modules at the top of a file, such as `import * as os from 'node:os'`. A top-level import runs as soon as your plugin loads, so you can't put a platform check around it. Type-only imports, such as `import type { Stats } from 'node:fs'`, are fine, because they're removed when your plugin is built.

If esbuild reports that it can't resolve `node:os`, add `'node:*'` to the `external` option in your `esbuild.config.mjs`.

`Platform.isDesktop` is also `false` when you [[Mobile development#Emulate mobile device on desktop|emulate a mobile device on desktop]], so you can test how your plugin behaves without these APIs.

> [!tip]
> Many Node.js features have Web API alternatives:
>
> - [`SubtleCrypto`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto) instead of [`crypto`](https://nodejs.org/api/crypto.html).
> - `navigator.clipboard.readText()` and `navigator.clipboard.writeText()` to access clipboard contents.

## Don't include the plugin ID in the command ID

Obsidian automatically prefixes command IDs with your plugin ID.
You don't need to include the plugin ID yourself.

## Remove all the sample code

The sample plugin includes examples how to do many of the most common things a plugin requires.
It's only there to get you started, sample code should be removed from your plugin before submission.