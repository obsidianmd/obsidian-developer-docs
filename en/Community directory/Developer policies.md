---
aliases:
  - Developer policies
description: Policies that all community plugins and themes must follow to stay listed in the Obsidian Community directory.
permalink: community-directory/developer-policies
publish: true
---

Our goal for community plugins and themes is to make it easy for users to safely modify and expand the capabilities of Obsidian, while prioritizing private and offline usage of the app.

All community plugins and themes added to the Obsidian directory must respect the following policies. Plugins and themes that don't follow these policies will be removed from the directory.

These policies only apply to plugins listed in the official [Obsidian Community](https://community.obsidian.md/) directory. These policies do not apply to plugins installed outside of the Obsidian directory, but they are nonetheless good practices to follow.

Also read the [[Submission requirements for plugins]]

## Policies

### Not allowed

Plugins and themes must not:

- Obfuscate code to hide its purpose.
- Insert dynamic ads that are loaded over the internet.
- Insert static ads outside a plugin’s own interface.
- Include client-side telemetry.
- Install or update themselves or their dependencies.
- Themes may not load assets from the network. To bundle an asset, see [[Embed fonts and images in your theme|this guide]].

### Disclosures

The following are only allowed if clearly indicated in your README:

- Payment is required for full access.
- An account is required for full access.
- Network use. Clearly explain which remote services are used and why they're needed.
- Accessing files outside of Obsidian vaults. Clearly explain why this is needed.
- Static ads such as banners and pop-up messages within the plugin's own interface.
- Server-side telemetry. Link to a privacy policy that explains how the data is handled must be included.
- Close sourced code. This will be handled on a case by case basis.

### Copyright and licensing

All community plugins and themes must follow these requirements:

- Include a [LICENSE file](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/adding-a-license-to-a-repository) and clearly indicate the license of your plugin or theme.
- Comply with the original licenses of any code your plugin or theme makes use of, including attribution in the README if required.
- Respect Obsidian's trademark policy. Don't use the "Obsidian" trademark in a way that could confuse users into thinking your plugin or theme is a first-party creation.

### Forks

We encourage developers to collaborate on fewer high-quality projects than many low-quality ones. Consider contributing to existing projects rather than creating new projects that duplicate existing functionality.

[Forks](https://en.wikipedia.org/wiki/Fork_\(software_development\)) are not allowed in the Community directory unless they meet one of the following criteria:

- The fork has received explicit written approval from the original author in a publicly verifiable way.
- The fork author can show proof that the original author is unreachable and has not updated the project for at least 6 months. After those 6 months have passed, contact the original author and allow them 30 days to publicly acknowledge your request before proceeding.

In both cases, the original author must be credited as a contributor to the new project.

If your project diverges from existing options, it should not be a fork. Start fresh with a new repository and your own code. It should inherit no code from the original repo without explicit permission.

## Reporting violations

If you encounter a plugin or theme that violates the policies above, please let the developer know by opening a GitHub issue in their repository. Kindly check existing issues to see if it’s already reported.

If the developer doesn’t respond after 7 days, [contact the Obsidian team](https://help.obsidian.md/Help+and+support#Report+a+security+issue). For serious violations, you can contact our team immediately.

## Removing plugins and themes

In case of a policy violation, we may attempt to contact the developer and provide a reasonable timeframe for them to resolve the problem.

If the problem isn't resolved by then, we'll remove plugins or themes from our directory.

We may immediately remove a plugin or theme if:

- The plugin or theme appears to be malicious.
- The developer is uncooperative.
- This is a repeated violation.

In addition, we may also remove plugins or themes that have become unmaintained or severely broken.

### What gets a plugin delisted

The directory regularly checks the repository of every listed plugin, and reviews each new release. If a check finds one of the problems below, the plugin is removed from the directory until you resolve it. In a review, only results rated as an error remove a plugin. Warnings and recommendations don't.

To see the results for your plugin and request a new review, refer to [[Manage your plugin or theme#Fix a failed review|Fix a failed review]].

#### Problems you can detect before a release

The [Obsidian Workflows](https://github.com/obsidianmd/obsidian-workflows) GitHub Action can detect the following problems in your own repository:

- `manifest.json` is missing from the root of the repository, or isn't valid JSON.
- `manifest.json` is missing a required property, or a property has an invalid value. For the requirements, refer to [[Reference/Manifest|Manifest]].
- The `version` in `manifest.json` doesn't match the tag of any release.
- `main.js` or `manifest.json` is missing from the release.
- The repository has no README, or the README is still the one from the sample plugin.
- The source code has a problem that the [ESLint plugin](https://github.com/obsidianmd/eslint-plugin) rules used in the review rate as an error.
- A CSS file has a problem that the Stylelint rules used in the review rate as an error.
- The lockfile is out of sync with `package.json`.

The action checks the release tag, the release files, and the review's lint rules when you run it with `mode: release`. To check the lint rules on pull requests too, set `scanner-lint: true`.

> [!warning]
> By default, the action reports most of these problems as warnings and still succeeds. Set `strict: true` to make it fail on errors, and read the warnings as well. For example, a version that doesn't match the release tag is always reported as a warning.

#### Problems only the directory detects

The action doesn't detect the following problems:

- The repository is archived, deleted, or private.
- The release for the `version` in `manifest.json` is a draft or a pre-release. The action creates a draft release, which you need to publish yourself.
- The release tag was deleted or moved to another commit after the release was published. Publish a new version instead.
- A release file has an [artifact attestation](https://docs.github.com/en/actions/concepts/security/artifact-attestations) that has an invalid signature or doesn't match the repository. A missing attestation doesn't remove a plugin.
- The `id` in `manifest.json` is different from the ID the plugin was published with.
- The repository contains no source files. If your source code is in a private repository, refer to [[Manage your plugin or theme#Add a private source repository|Add a private source repository]].
- The plugin disables and re-enables itself.
- The review reports any other error, such as code that these policies don't allow.
