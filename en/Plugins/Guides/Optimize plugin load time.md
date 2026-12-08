---
aliases:
  - Plugins/Guides/Optimizing+plugin+load+time
permalink: plugins/guides/load-time
---
Plugins play an important role in app load time. To ensure that Obsidian behaves correctly, Obsidian loads all plugins before the user can interact with the app.

You can test the startup time of Obsidian by going to **Settings** → **General** → **Advanced**. Next to **Notify if startup takes longer than expected**, select the stopwatch icon (**Check now**). This view indicates how long it takes for the app to launch.

### How do I measure my plugin's load time?

Measure before you optimize, so you know where the time goes. Plugin load time has two parts:

- **Evaluation**: running your `main.js` file. This includes everything at the top level of your modules, such as building lookup tables or registries.
- **`onload`**: the work your plugin does when Obsidian loads it.

#### Check the startup time view

The startup time view from **Settings** → **General** → **Advanced** splits the last startup into initialization, vault, workspace, core plugins and community plugins. The **Community plugins** row shows the combined time of all enabled community plugins, so use it to check whether plugins matter at all before you look at your own.

Startup time varies a lot from one launch to the next, depending on what else the device is doing. Restart Obsidian several times and compare the results, rather than relying on a single startup.

#### Add performance marks

To measure your own plugin, add [performance marks](https://developer.mozilla.org/en-US/docs/Web/API/Performance/mark) around evaluation and around `onload`.

For evaluation, add a mark at the very start and the very end of `main.js`. If you build with esbuild, use its `banner` and `footer` options in `esbuild.config.mjs`:

```js
const context = await esbuild.context({
	banner: {
		js: "performance.mark('my-plugin:eval-start');",
	},
	footer: {
		js: "performance.mark('my-plugin:eval-end');",
	},
	// ...
});
```

For `onload`, add marks at the start and the end of the method, then measure both parts:

```ts
import { Plugin } from 'obsidian';

export default class MyPlugin extends Plugin {
	onload() {
		performance.mark('my-plugin:onload-start');

		// ...

		performance.mark('my-plugin:onload-end');
		performance.measure('my-plugin:evaluate', 'my-plugin:eval-start', 'my-plugin:eval-end');
		performance.measure('my-plugin:onload', 'my-plugin:onload-start', 'my-plugin:onload-end');
	}
}
```

After Obsidian has started, run the following in the **Console** of the Developer Tools to read the results in milliseconds:

```js
performance.getEntriesByType('measure').filter((entry) => entry.name.startsWith('my-plugin:'))
```

Remove the marks before you release your plugin.

#### Record a startup in the Performance panel

To see what your plugin spends the time on:

1. Open the **Developer Tools** by pressing `Ctrl`+`Shift`+`I` (or `Cmd`+`Option`+`I` on macOS).
2. Select the **Performance** tab.
3. Select **Record and reload** (`Ctrl`+`Shift`+`E`). Obsidian reloads, and the recording stops once the app has loaded.
4. In the **Timings** track, find the measures you added.
5. Select the time range of a measure, then select the **Bottom-up** or **Call tree** tab to see which functions took the most time.

Obsidian runs your `main.js` as part of a larger task, so the time it takes doesn't show up as a separate **Evaluate script** entry. Use your marks to find it.

#### Simulate a slower device

A plugin that loads quickly on your computer can still be slow on a phone. To simulate a slower CPU, open **Capture settings** in the **Performance** tab, and set **CPU throttling** to **4× slowdown** or **6× slowdown** before you record.

#### Profile on a mobile device

To measure on a real phone or tablet, connect the Developer Tools to the device. For instructions, refer to [[Mobile development#Inspecting the webview on the actual mobile device|Inspecting the webview on the actual mobile device]]. You can then use the same marks and the **Performance** tab there.

#### What to look for

In larger plugins, load time usually comes from one of these:

- **Bundle size.** A large `main.js` takes longer to evaluate. Check whether you bundle dependencies you don't need at startup, and make sure you release a production build.
- **Top-level work.** Code at the top level of your modules runs during evaluation, even if your plugin never uses the result. Examples are building locale tables or registering a long list of rules. Create such data when your plugin first needs it instead.
- **Work in `onload`.** Anything that isn't needed to register your plugin's commands, views and events can wait. Refer to [[#If you have code that you want to run at startup, where should it go?]].

### How do I improve my plugin's load time?

- Simplify your plugin `onload`.
- Check your plugin View constructor.
- Avoid the [common pitfalls](#Pitfalls).

First, the easy stuff. Make sure that you are using a production build of your plugin. If you are using a bundler like esbuild, rollup, or webpack, you can likely create a "development" build or a "production" build. A production build will usually be smaller, load faster, and remove code that's only used for testing. When you create a release, ensure that the `main.js` file is a production build.

In your build configuration, you should consider minifying your plugin code. This will make the overall plugin file size smaller and therefore faster for plugin to read from disk and load.

Next, make sure you aren't doing anything expensive inside your plugin's `onload` function. The `onload` function should only include code necessary for the plugin to initialize. This includes app registrations, like registering commands, view types, and Markdown post-processors. It should not include anything computationally expensive or data fetching.

If your plugin creates any custom views, be mindful of your custom view constructor. When Obsidian opens, it will reopen all the views saved to the user's workspace. If your view is loaded (and not [[Defer views|deferred]]), this will directly impact the app load time.

### If you have code that you want to run at startup, where should it go?

For most cases, you will want to wrap your code inside a `onLayoutReady` callback. These callbacks are deferred and are only called after Obsidian finishes loading.

## Pitfalls

### Listening to `vault.on('create')`

As a part of Obsidian's vault initialization process, it will call `create` for every file. If your plugin needs to react to new files getting created, you need to wait for the workspace to be ready first. Your vault event registration should be inside an `onLayoutReady` callback; this will ensure you don't start reacting to events until the workspace is fully initialized.

#### Option A. Check if the layout is ready

```ts
class MyPlugin extends Plugin {
    onload() {
        this.registerEvent(this.app.vault.on('create', this.onCreate, this));
    }

	onCreate() {
	    if (!this.app.workspace.layoutReady) {
	      // Workspace is still loading, do nothing
	      return;
	    }
		// ...
	}
}
```

#### Option B. Register the handler once the layout is ready

```ts
class MyPlugin extends Plugin {
    onload() {
	    this.app.workspace.onLayoutReady(() => {
	        this.registerEvent(this.app.vault.on('create', this.onCreate, this));
	    });
    }

	onCreate() {
		// ...
	}
}
```

For additional help with optimizing your plugin, reach out for [[Home#Join the developer community|help from the developer community]]!
