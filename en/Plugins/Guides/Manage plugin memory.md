---
description: Keep background writes, whole-vault jobs and caches from filling memory, and find leaks with heap snapshots.
permalink: plugins/guides/memory
---

Every plugin runs in the same process as Obsidian itself and shares one JavaScript heap with the app and all other plugins. When a plugin holds on to more memory than it needs, Obsidian gets slower for everyone, and on large vaults the window can freeze or crash.

Most memory problems in plugins come from a few patterns: work that piles up faster than it finishes, whole-vault jobs that load everything at once, and objects that stay reachable after they are no longer needed. This guide shows how to avoid each of them, and how to find out where your plugin's memory goes.

## What you'll learn

After completing this guide, you'll be able to:

- Keep background writes from piling up.
- Process every file in a vault without holding the whole vault in memory.
- Keep caches bounded and release them when your plugin unloads.
- Use heap snapshots to find out what your plugin keeps in memory.

This guide builds on [[Manage plugin lifecycle]], which explains how to clean up event listeners, intervals and other resources with `Component`.

## Keep only the latest pending write

Plugins often save their state in the background, for example after every change to the vault. If each save is queued behind the previous one, and a save takes longer than the time between two changes, the queue keeps growing. Each queued save also holds its own copy of the data it is about to write.

```ts
// Bad: every call queues another full copy of the data.
private queue = Promise.resolve();

requestSave() {
	const data = JSON.stringify(this.index);
	this.queue = this.queue.then(() => this.write(data));
}
```

A save only needs to write the latest state, so there is no reason to keep older requests around. Allow at most one write in progress and one waiting. A new request while a write is in progress only marks the state as changed:

```ts
class SaveQueue {
	private running: Promise<void> | null = null;
	private dirty = false;

	constructor(private save: () => Promise<void>) {}

	request(): Promise<void> {
		this.dirty = true;
		this.running ??= this.drain();
		return this.running;
	}

	private async drain(): Promise<void> {
		try {
			while (this.dirty) {
				this.dirty = false;
				await this.save();
			}
		} finally {
			this.running = null;
		}
	}
}
```

The `save` callback reads the current state when the write starts, so only one copy of the serialized data exists at a time, however many changes arrive in between.

Combine it with [[debounce|debounce()]] to avoid writing on every keystroke, and call `run()` on the debouncer when your plugin unloads so the last change is not lost:

```ts
import { debounce, Plugin } from 'obsidian';

export default class MyPlugin extends Plugin {
	index: Record<string, number> = {};

	private saves = new SaveQueue(() => this.saveData(this.index));
	private requestSave = debounce(
		() => this.saves.request(),
		2000,
		true
	);

	onunload() {
		this.requestSave.run();
	}
}
```

### Write only what changed

If your plugin stores a large index, serializing all of it on every save costs memory in proportion to the whole index, even when one entry changed. Where your storage allows it, keep track of which entries changed since the last save and write only those. A save then allocates in proportion to the change, not to the size of the vault.

## Process the vault in batches

Some features need to look at every file in the vault, for example to build an index or to check links. The simplest way to write this reads all files at once:

```ts
// Bad: holds the content of every file in memory at the same time.
const files = this.app.vault.getMarkdownFiles();
const contents = await Promise.all(
	files.map((file) => this.app.vault.cachedRead(file))
);
```

On a vault with tens of thousands of notes, this can take more memory than Obsidian has available. Instead, process files in small batches, keep only the result you need from each file, and give Obsidian a chance to respond to the user between batches:

```ts
import { Plugin, TFile } from 'obsidian';

const BATCH_SIZE = 100;

export default class MyPlugin extends Plugin {
	onload() {
		const controller = new AbortController();
		this.register(() => controller.abort());

		this.app.workspace.onLayoutReady(() => {
			void this.countWords(controller.signal);
		});
	}

	async countWords(signal: AbortSignal): Promise<number> {
		const files = this.app.vault.getMarkdownFiles();
		let total = 0;

		for (let i = 0; i < files.length; i += BATCH_SIZE) {
			if (signal.aborted) {
				return total;
			}

			for (const file of files.slice(i, i + BATCH_SIZE)) {
				total += await this.countFileWords(file);
			}

			// Let Obsidian handle input and rendering.
			await sleep(0);
		}

		return total;
	}

	async countFileWords(file: TFile): Promise<number> {
		const content = await this.app.vault.cachedRead(file);
		return content.split(/\s+/).length;
	}
}
```

The `AbortController` is registered with the plugin, so the job stops when the user disables your plugin instead of running to the end in the background.

Before reading a file at all, check whether the metadata cache already has what you need. Links, headings, tags and frontmatter are available from `this.app.metadataCache.getFileCache(file)` without reading the file content.

## Keep caches bounded

A cache that is never cleaned up grows for as long as Obsidian is open. A cache keyed by file path, for example, keeps entries for files that were deleted or renamed long ago.

- Remove entries when the underlying data goes away. Listen to the vault's `delete` and `rename` events and update the cache.
- Limit how many entries the cache can hold, and evict the least recently used entries when it is full.
- Don't cache what Obsidian already caches for you, such as file metadata from the metadata cache.

```ts
import { Plugin, TAbstractFile } from 'obsidian';

export default class MyPlugin extends Plugin {
	private previews = new Map<string, string>();

	onload() {
		this.registerEvent(
			this.app.vault.on('delete', (file: TAbstractFile) => {
				this.previews.delete(file.path);
			})
		);
		this.registerEvent(
			this.app.vault.on(
				'rename',
				(file: TAbstractFile, oldPath: string) => {
					this.previews.delete(oldPath);
				}
			)
		);
	}

	onunload() {
		this.previews.clear();
	}
}
```

## Don't keep your plugin alive after it unloads

When the user disables your plugin, Obsidian unloads it. Its memory can only be freed once nothing else refers to it. Anything long-lived that still holds a reference to your plugin, directly or through a closure, keeps the plugin and everything it references in memory: its settings, its caches and the DOM elements it created.

Common ways a plugin stays reachable after it unloads:

- Assigning the plugin, or an object that refers to it, to a global such as `window`.
- Passing a callback to another plugin's API without removing it when your plugin unloads.
- Replacing a method on an Obsidian object, or another plugin's object, without restoring the original.
- Starting a promise chain or a timer that keeps running after unload.

Undo each of these when your plugin unloads. The `register()` method takes a callback that runs on unload:

```ts
import { Plugin } from 'obsidian';

declare global {
	interface Window {
		myPluginApi?: { getCount(): number };
	}
}

export default class MyPlugin extends Plugin {
	count = 0;

	onload() {
		window.myPluginApi = { getCount: () => this.count };
		this.register(() => {
			delete window.myPluginApi;
		});
	}
}
```

## Measure with heap snapshots

The Memory panel of the developer tools shows what is in memory and why it is still there.

To check what your plugin keeps in memory while it runs:

1. Open the developer tools with `Ctrl+Shift+I` on Windows and Linux, or `Cmd+Option+I` on macOS.
2. Select the **Memory** tab.
3. Select **Heap snapshot**, then **Take snapshot**.
4. Use your plugin the way a user would, for a while, or repeat the action you suspect several times.
5. Take a second snapshot.
6. In the second snapshot, switch the view from **Summary** to **Comparison**, and sort by **Size Delta**.

Objects that grow with every repetition, such as strings, arrays or instances of your own classes, point to the leak. Select one and look at the **Retainers** pane below: it shows the chain of references that keeps the object alive.

To check that your plugin releases its memory when it unloads:

1. Enable your plugin and use it.
2. Disable it in **Settings → Community plugins**.
3. In the **Memory** tab, select **Collect garbage**, then take a snapshot.
4. Search the snapshot for the name of your plugin class, and for `Detached` to find DOM elements that were removed from the page but are still referenced.

Anything that is still there is kept alive by a reference you can find in the **Retainers** pane.

> [!tip]
> Measure with a development build of your plugin. A production build is usually minified, which renames your classes and makes them hard to find in a snapshot.

## Summary

- Allow at most one pending write, and let it write the latest state.
- Serialize only what changed, not the whole index on every save.
- Process the vault in batches, keep only what you need from each file, and stop when your plugin unloads.
- Keep caches bounded and remove entries for deleted and renamed files.
- Undo every reference your plugin hands to something that outlives it.
- Use heap snapshots to see what your plugin keeps in memory, and why.
