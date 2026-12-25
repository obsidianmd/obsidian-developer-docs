---
cssclasses: reference
description: How Obsidian decides which GitHub release of a plugin or theme to install or update to, step by step, including fallback versions and pre-releases.
permalink: release-selection
---

When a user installs or updates a community plugin or theme, Obsidian decides which GitHub release to download. This page describes that process step by step.

Obsidian reads two files from the root folder of your repository, on the default branch:

- [[Manifest|manifest.json]] names the latest version, and the Obsidian version it requires.
- [[Versions|versions.json]] lists older versions for users whose Obsidian app is too old for the latest one. This file is optional.

Obsidian then downloads the release whose tag is exactly the version it chose. It doesn't look at your list of releases, or at which release GitHub marks as **Latest**.

## Choose a version

```mermaid
flowchart TD
    manifest["Read manifest.json on the default branch"]
    minApp{"Is the app at least minAppVersion?"}
    latest["Choose version from manifest.json"]
    versions{"Does versions.json list a version this app supports?"}
    fallback["Choose the highest version this app supports"]
    none["No version to install"]
    installed{"Is it already installed, or older than the installed version?"}
    upToDate["No update"]
    download["Download the release with that tag"]

    manifest --> minApp
    minApp -- Yes --> latest
    minApp -- No --> versions
    versions -- Yes --> fallback
    versions -- No --> none
    latest --> installed
    fallback --> installed
    installed -- Yes --> upToDate
    installed -- No --> download
```

1. Obsidian reads `manifest.json` on the default branch.
2. If the user's Obsidian version is equal to or higher than `minAppVersion`, Obsidian chooses the `version` in `manifest.json`. It doesn't read `versions.json`.
3. Otherwise, Obsidian reads `versions.json` on the default branch. From the entries whose minimum Obsidian version the user meets, it chooses the highest plugin or theme version.
4. If `versions.json` is missing, isn't valid JSON, or has no matching entry, there's no version to choose. A new user sees the message "No appropriate version found." An existing user isn't offered an update.
5. If the plugin or theme is already installed, Obsidian offers an update only if the chosen version is higher than the installed one. It never offers a downgrade.

For example, `manifest.json` has the version 2.0.0 with a `minAppVersion` of 1.13.0, and `versions.json` contains the following:

```json
{
  "1.0.0": "1.0.0",
  "1.9.0": "1.4.0",
  "1.10.0": "1.5.0"
}
```

| Obsidian version | Chosen version |
| ---------------- | -------------- |
| 1.13.0           | 2.0.0          |
| 1.12.0           | 1.10.0         |
| 1.4.0            | 1.9.0          |
| 0.16.0           | None           |

## Download the release

Obsidian downloads the files attached to the release whose tag matches the chosen version.

| File            | Plugins  | Themes   |
| --------------- | -------- | -------- |
| `manifest.json` | Required | Required |
| `main.js`       | Required | Not used |
| `styles.css`    | Optional | Not used |
| `theme.css`     | Not used | Required |

If the release or a required file is missing, the installation fails. Obsidian doesn't try another release.

The `manifest.json` attached to the release is the one that's installed. Make sure that it's the same as the one you commit. If the attached file has a lower `version`, users are offered the same update again after they install it.

### Older themes without releases

Themes follow the same steps as plugins, including `versions.json`. The one exception to the table above is when the release has no `manifest.json`, or when there's no release at all. Obsidian then downloads `manifest.json` and `theme.css` from the default branch.

This keeps older themes working. Don't rely on it for a theme that you maintain, since users then get whatever is on the default branch, even if Obsidian chose an older version for them. For how to create a release, refer to [[Submit your theme]].

## Pre-releases

Obsidian has no separate channel for pre-releases, and the app doesn't check whether a release is marked as a pre-release on GitHub. If `manifest.json` on your default branch names a pre-release, the app installs it for everyone.

The community directory does check. The next time it reads your repository and finds that `manifest.json` names a version whose release is missing or marked as a pre-release, it removes your plugin or theme from the list that the app reads. Until you fix it, new users can't install it, and existing users aren't offered updates.

To publish a pre-release that only your testers get:

- Keep `version` in `manifest.json` on the default branch at your latest full release.
- Commit the pre-release version of `manifest.json` to another branch, and create the pre-release from there.
- Ask your testers to install it with a tool such as BRAT. For more information, refer to [[Beta-testing plugins]].

When you're ready to release it to everyone, update `manifest.json` on the default branch and publish a full release for that version. Do both close together, because users can't install a version that has no release yet.

## Version numbers

Use the format `x.y.z` for `version`, for the release tag, and for the keys in `versions.json`. Obsidian compares versions number by number, so 1.10.0 is higher than 1.9.0. Other formats lead to unexpected results:

- **A `v` prefix**, such as `v1.2.0`: Obsidian can't compare the version, so existing users aren't offered the update.
- **A pre-release suffix**, such as `1.2.0-beta` or `1.2.0-beta.1`: Obsidian ignores the text. A user who has either version installed isn't offered the update to 1.2.0.

## Troubleshooting

- **"No appropriate version found."** The user's app is older than `minAppVersion`. Add a version they can use to `versions.json`, and check that the file is valid JSON.
- **"Failed to install plugin"** or **"Failed to install theme"**: Check that the release tag is the same as the version, without a `v` prefix, and that all required files are attached to the release.
- **Users aren't offered your latest version:** Check that `version` on the default branch is higher than the version they have, and that their app meets `minAppVersion`.
- **Your plugin or theme can't be found in the app:** Check that the version in `manifest.json` on the default branch has a full release, and look for errors on your entry's page in the community directory. For more information, refer to [[Manage your plugin or theme#Fix a failed review|Fix a failed review]].
