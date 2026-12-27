# API Extractor

Using the [API Extractor](https://api-extractor.com/), we generate the reference documentation for the Obsidian TypeScript API.

The "Build TypeScript docs" workflow downloads the latest `obsidian.d.ts` from [obsidianmd/obsidian-api](https://github.com/obsidianmd/obsidian-api), generates the pages, and opens a pull request with the changes.

## Generate docs locally

1. In your terminal, change your working directory to `config`:

   ```bash
   cd config
   ```

2. Install API Extractor and API Documenter, and apply the patches:

   ```bash
   npm ci
   ```

3. Download the latest API definitions:

   ```bash
   curl -O https://raw.githubusercontent.com/obsidianmd/obsidian-api/master/obsidian.d.ts
   ```

4. Generate the Markdown pages in `en/Reference/TypeScript API`:

   ```bash
   bash gendoc.sh
   ```

## Patches

[`patch-package`](https://github.com/ds300/patch-package) applies the files in `patches` during `npm ci`:

- `@microsoft/api-extractor`: leaves out everything that has no release tag, such as `@public`.
- `@microsoft/api-documenter`: puts the event name in the titles, links, and filenames of event overloads, such as `Vault.on('create')`, formats types and names as code, shortens the breadcrumbs, and writes tables in Markdown instead of HTML.

Each patch is tied to one version of its package. To update a package:

1. Change its version in `package.json`.
2. Run `npm install`. If the patch no longer applies, edit the package in `node_modules`.
3. Run `npx patch-package <package>` to write the new patch, and delete the old one.

> [!note]
> Don't rename the package in `package.json`. API Extractor uses the name for the output files, and `pre-process.js` and `post-process.js` rely on it.
