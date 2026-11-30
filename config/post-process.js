const fs = require('node:fs/promises');
const path = require('path');

// Set the folder path
const folderPath = '../en/Reference/TypeScript API/';
const sourceDir = folderPath;
const targetDir = folderPath;

// Read the folder contents
async function updateFileContent(folderPath) {
	try {
		const files = await fs.readdir(folderPath, {recursive: true});

		for (const file of files) {

			// Remove index
			if (file === 'index.md') {
				await fs.unlink(folderPath + file);
				continue;
			}

			if(!folderExists(file)) {
				continue;
			}

			const newFileName = file.replace('obsidian.', '').replace('Plugin_2', 'Plugin').replace('Plugin\_2', 'Plugin')

			// Step 1: Replace escaped backtick with normal backtick
			try {
				let filePath = path.join(folderPath, file);
				const fileContent = await fs.readFile(filePath, {encoding: 'UTF-8'});
				let newFileContent = `---
aliases: "${newFileName.slice(0, -3).replaceAll('\\', '.')}"
cssclasses: hide-title
---

`+ fileContent;

				newFileContent = newFileContent.replace(/\\`/g, '`');
				newFileContent = newFileContent.replaceAll('https://docs.obsidian.md', '$docssite$');
				newFileContent = newFileContent.replaceAll('obsidian.', '');
				newFileContent = newFileContent.replaceAll('Plugin_2', 'Plugin')
				newFileContent = newFileContent.replaceAll('Promise``<', 'Promise<')
				newFileContent = newFileContent.replaceAll('Record``<', 'Record<')

				newFileContent = newFileContent.replaceAll('Plugin\_2', 'Plugin')
				newFileContent = newFileContent.replaceAll('Plugin\\_2', 'Plugin');
				newFileContent = newFileContent.replaceAll('$docssite$', 'https://docs.obsidian.md');
				newFileContent = newFileContent.replace(/\[([^\[]+)\](\((.*?)\))/g, function(_, x, y) {
					if(y.includes('constructor')) {
						return `[${x}]${y.replaceAll('.', '/')}`;
					}
					if(y.includes('\'')) {
						return `[${x}]${y.replaceAll('.', '/')}`;
					}
					if(y.includes('https://')) {
						return `[${x}]${y}`;
					}

					return `[${x}]${y.slice(0, -4).replaceAll('.', '/')})`;
				});

				await fs.writeFile(filePath, newFileContent, {encoding: 'utf-8'});
				console.log(`Updated file content: ${filePath}`);
			} catch (err) {
				console.error(`Error processing file: ${err.message}`);
			}
		}
	} catch (err) {
		console.error(`Error reading directory: ${err.message}`);
	}
}

async function renameFiles(files) {

	try {
		const files = await fs.readdir(folderPath, {recursive: true});

		for (const file of files) {
			if (file.startsWith('obsidian.') && file.endsWith('.md')) {
				const newFileName = file.replace('obsidian.', '').replace('Plugin_2', 'Plugin').replace('Plugin\_2', 'Plugin');
				const oldFilePath = path.join(folderPath, file);
				const newFilePath = path.join(folderPath, newFileName);

				// Rename the file
				try {
					await fs.rename(oldFilePath, newFilePath);
					console.log(`Successfully renamed: ${file} to ${newFileName}`);
				} catch (err) {
					console.error(`Error renaming file: ${err.message}`);
				}
			}
		}
	} catch (err) {
		console.error(`Error reading directory: ${err.message}`);
	}
}

// Step 3: Organize files into folders by separating by '.'
async function createDirectoryIfNotExists(dirPath) {
	try {
		await fs.access(dirPath);
	} catch (err) {
		await fs.mkdir(dirPath, { recursive: true });
	}
}

async function moveFileToHierarchy(filePath) {
	const fileName = path.basename(filePath, '.md');
	const [category, ...nameParts] = fileName.split('.');
	if (nameParts.length === 0) {
		return;
	}
	const name = nameParts.join('.');

	const targetCategoryDir = path.join(targetDir, category);
	await createDirectoryIfNotExists(targetCategoryDir);

	const targetPath = path.join(targetCategoryDir, `${name}.md`);
	await fs.rename(filePath, targetPath);
}

async function folderExists(folderPath) {
	try {
		const stats = await fs.stat(folderPath);
		return stats.isDirectory();
	} catch (error) {
		if (error.code === 'ENOENT') {
			return false;
		}
		throw error;
	}
}

async function organizeIntoFolders() {
	await createDirectoryIfNotExists(targetDir);

	try {
		const files = await fs.readdir(sourceDir);

		for (const file of files) {
			if (file.endsWith('.md')) {
				const filePath = path.join(sourceDir, file);
				await moveFileToHierarchy(filePath);
			}
		}

		const remainingFiles = await fs.readdir(sourceDir);
		for (const file of remainingFiles) {
			const fileName = path.basename(file, '.md');

			if (await folderExists(path.join(sourceDir, fileName))) {
				const filePath = path.join(sourceDir, file);
				const targetPath = path.join(sourceDir, fileName, file)
				await fs.rename(filePath, targetPath);
				console.log('Moved ', filePath, ' to ', targetPath);
			}
		}

	} catch (err) {
		console.error(`Error reading directory: ${err.message}`);
	}
}

async function updateFileLinks(folderPath) {
	try {
		const files = await fs.readdir(folderPath);

		for (const file of files) {
			if(!file.endsWith('.md')) {
				const joined = path.join(sourceDir, file);
				if(await folderExists(joined)) {
					await updateFileLinks(joined);
				}
				continue;
			}

			try {
				let filePath = path.join(folderPath, file);
				let fileContent = await fs.readFile(filePath, 'utf-8');
				const regex = /::(.*)::(.*)::/g;
				const matches = fileContent.matchAll(regex);
				for(const match of matches) {
					let alias = match[2];
					if(match[2] === '') {
						alias = match[1];
					}
					let filename = match[1].split('.').pop().toLowerCase();

					//prefer specific API class
					if(filename === 'getleaf') {
						filename = 'workspace.getleaf_1';
					}
					//remove any backslashes in links.
					filename = filename.replace('\\', '');
					alias = alias.replace('\\', '');

					fileContent = fileContent.replaceAll(regex, `[${alias}](obsidian.${filename}.md)`);
				}
				await fs.writeFile(filePath, fileContent, 'utf-8');
				console.log(`Replaced files: ${filePath}`);
			} catch (err) {
				console.error(`Error processing file: ${err.message}`);
			}
		}
	} catch (err) {
		console.error(`Error reading directory: ${err.message}`);
	}
}

// Step 5: Give every page a description in its frontmatter.
// Publish uses it for the meta description and the social card, so it is one plain-text sentence of at most 160 characters.
const DESCRIPTION_MAX_LENGTH = 160;
const HEADING_KINDS = ['class', 'interface', 'method', 'property', 'function', 'type', 'variable', 'enum', 'namespace', 'package'];
const ABBREVIATIONS = ['e.g.', 'i.e.', 'etc.', 'vs.'];

// Each page, keyed by its file path, with the symbol its `## <name> <kind>` heading names
async function readPages(folderPath, pages = new Map()) {
	const entries = await fs.readdir(folderPath);
	for (const entry of entries) {
		const entryPath = path.join(folderPath, entry);
		if (await folderExists(entryPath)) {
			await readPages(entryPath, pages);
			continue;
		}
		// The package page is still named `md` here; the build workflow renames it to index.md afterwards.
		if (!entry.endsWith('.md') && entry !== 'md') {
			continue;
		}
		const content = await fs.readFile(entryPath, 'utf-8');
		const lines = content.split('\n').map((line) => line.replace(/\r$/, ''));
		const headingIndex = lines.findIndex((line) => line.startsWith('## '));
		if (headingIndex === -1) {
			continue;
		}
		pages.set(entryPath, {content, lines, headingIndex, ...parseHeading(lines[headingIndex])});
	}
	return pages;
}

function parseHeading(heading) {
	const text = unescapeMarkdown(heading.slice(3).trim());
	const constructorMatch = text.match(/^(.+)\.\(constructor\)$/);
	if (constructorMatch) {
		return {name: text, parent: constructorMatch[1], kind: 'constructor'};
	}
	const lastSpace = text.lastIndexOf(' ');
	const kind = text.slice(lastSpace + 1);
	if (lastSpace === -1 || !HEADING_KINDS.includes(kind)) {
		return {name: text, parent: null, kind: null};
	}
	const name = text.slice(0, lastSpace);
	const dot = name.replace(/\(\)$/, '').lastIndexOf('.');
	return {name, parent: dot === -1 ? null : name.slice(0, dot), kind};
}

// The summary is what API Documenter writes between the heading and the signature: the TSDoc summary,
// plus the `@since` version and the deprecation warning, which are not part of it.
function readSummary(page) {
	const paragraphs = [];
	let current = [];
	let deprecated = false;
	for (const line of page.lines.slice(page.headingIndex + 1)) {
		if (line.startsWith('## ') || line.startsWith('**Signature:**') || line.startsWith('**Returns:**')) {
			break;
		}
		if (line.startsWith('>')) {
			if (line.includes('This API is now obsolete.')) {
				deprecated = true;
			}
			continue;
		}
		if (line.trim() === '' || /^\s*@?(<!-- -->)?\d+\.\d+\.\d+\s*$/.test(line)) {
			if (current.length > 0) {
				paragraphs.push(current.join(' '));
				current = [];
			}
			continue;
		}
		current.push(line.trim());
	}
	if (current.length > 0) {
		paragraphs.push(current.join(' '));
	}
	const summary = paragraphs.length > 0 ? toPlainText(paragraphs[0]) : '';
	// A summary with no words, such as a stray *, says nothing.
	return {summary: /[a-zA-Z]{2}/.test(summary) ? summary : '', deprecated};
}

function unescapeMarkdown(text) {
	return text.replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, '$1');
}

function toPlainText(markdown) {
	// Keep code spans verbatim, without their backticks, so `<input>` is not taken for an HTML tag.
	const parts = markdown.replaceAll('<!-- -->', '').split(/(`[^`]*`)/);
	const text = parts.map((part) => {
		if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
			return part.slice(1, -1);
		}
		return unescapeMarkdown(part
			.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
			.replace(/\[\[([^\]]*)\]\]/g, '$1')
			.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
			.replace(/<\/?[a-zA-Z][^>]*>/g, '')
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/\*([^*]+)\*/g, '$1'));
	}).join('');
	return text.replace(/\s+/g, ' ').trim();
}

function firstSentence(text) {
	for (const match of text.matchAll(/[.!?](?=\s|$)/g)) {
		const end = match.index + 1;
		const before = text.slice(0, end);
		if (ABBREVIATIONS.some((abbreviation) => before.toLowerCase().endsWith(' ' + abbreviation) || before.toLowerCase() === abbreviation)) {
			continue;
		}
		const next = text.slice(end).trimStart();
		if (next !== '' && /^[a-z]/.test(next)) {
			continue;
		}
		return before;
	}
	return text;
}

function truncate(text) {
	if (text.length <= DESCRIPTION_MAX_LENGTH) {
		return text;
	}
	const cut = text.slice(0, DESCRIPTION_MAX_LENGTH - 1);
	const lastSpace = cut.lastIndexOf(' ');
	return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.]+$/, '') + '…';
}

function fallbackDescription(page, pagesByName) {
	const {name, parent, kind} = page;
	if (kind === 'package') {
		return `The classes, interfaces, functions, types and variables of the ${name} package.`;
	}
	if (!kind) {
		return `${name} in the Obsidian API.`;
	}
	if (!parent) {
		return `The ${name} ${kind} in the Obsidian API.`;
	}
	const parentKind = pagesByName.get(parent)?.kind ?? 'type';
	const member = kind === 'constructor' ? 'constructor' : `${name.slice(parent.length + 1)} ${kind}`;
	return `The ${member} of the ${parent} ${parentKind}.`;
}

function describe(page, pagesByName) {
	const {summary, deprecated} = readSummary(page);
	let description = summary ? firstSentence(summary) : fallbackDescription(page, pagesByName);
	if (!/[.!?…]$/.test(description)) {
		description += '.';
	}
	description = description.charAt(0).toUpperCase() + description.slice(1);
	if (deprecated) {
		description = `Deprecated. ${description}`;
	}
	return truncate(description);
}

function toYamlString(text) {
	return `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
}

async function addDescriptions(folderPath) {
	const pages = await readPages(folderPath);
	const pagesByName = new Map([...pages.values()].map((page) => [page.name, page]));
	for (const [filePath, page] of pages) {
		const frontmatter = page.content.match(/^---\r?\n([\s\S]*?\r?\n)---\r?\n/);
		if (!frontmatter) {
			continue;
		}
		const eol = frontmatter[0].includes('\r\n') ? '\r\n' : '\n';
		const descriptionLine = `description: ${toYamlString(describe(page, pagesByName))}`;
		const fields = frontmatter[1].split(eol).filter((line) => line !== '' && !line.startsWith('description:'));
		const aliasesIndex = fields.findIndex((line) => line.startsWith('aliases:'));
		fields.splice(aliasesIndex + 1, 0, descriptionLine);
		const newContent = `---${eol}${fields.join(eol)}${eol}---${eol}` + page.content.slice(frontmatter[0].length);
		if (newContent !== page.content) {
			await fs.writeFile(filePath, newContent, 'utf-8');
		}
	}
	console.log(`Added descriptions to ${pages.size} pages`);
}

async function main() {
	if (process.argv.includes('--descriptions-only')) {
		await addDescriptions(folderPath);
		return;
	}
	await updateFileContent(folderPath);
	await renameFiles(folderPath);
	await organizeIntoFolders();
	await updateFileLinks(folderPath);
	await addDescriptions(folderPath);
}

main();
