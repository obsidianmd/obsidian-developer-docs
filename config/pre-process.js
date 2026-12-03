const fs = require('fs/promises');

// Pages for symbols that obsidian.d.ts links to but does not declare.
// api-documenter cannot resolve these, so it drops the link and leaves a gap in the sentence.
const EXTERNAL_LINKS = {
	fetch: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch',
	setInterval: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval',
	'window.setInterval': 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval',
	EditorView: 'https://codemirror.net/docs/ref/#view.EditorView',
	StateField: 'https://codemirror.net/docs/ref/#state.StateField',
	ViewPlugin: 'https://codemirror.net/docs/ref/#view.ViewPlugin',
};

async function preProcess() {
	const configFile = await fs.readFile('./input/obsidian.api.json', 'utf8');
	const configuration = JSON.parse(configFile);
	const entryPoint = configuration.members[0];
	const topLevel = new Map(entryPoint.members.map(member => [member.name, member]));
	each(configuration.members, [], topLevel);
	await fs.writeFile('./input/obsidian.api.json', JSON.stringify(configuration));
}

function each(members, parents, topLevel) {
	members.forEach(member => {

		if(member.docComment) {
			if(member.docComment.includes('getLeaf')) {
				const regex = /{@link Workspace.getLeaf(.*)}/g;
				member.docComment = member.docComment.replace(regex, '::Workspace.getLeaf::$1::')
			}
			member.docComment = fixLinks(member.docComment, parents, topLevel);
		}

		if(member.members) {
			each(member.members, member.kind === 'Package' || member.kind === 'EntryPoint' ? parents : [...parents, member], topLevel);
		}
	})
}

// Rewrite every {@link} tag that api-documenter would drop from the page text.
function fixLinks(docComment, parents, topLevel) {
	return docComment.replace(/{@link\s+([^}|]*?)\s*(?:\|\s*([^}]*?)\s*)?}/g, (tag, destination, linkText) => {
		// A URL followed by link text without the `|` separator is a TSDoc syntax error, and the whole tag is lost.
		const urlMatch = destination.match(/^(https?:\/\/\S+)\s+(.+)$/);
		if (urlMatch) {
			return `{@link ${urlMatch[1]} | ${urlMatch[2]}}`;
		}
		if (/^https?:\/\//.test(destination) || destination.includes('(')) {
			return tag;
		}

		const resolved = resolveDestination(destination, linkText, parents, topLevel);
		if (resolved) {
			return linkText ? `{@link ${resolved} | ${linkText}}` : (resolved === destination ? tag : `{@link ${resolved} | ${destination}}`);
		}

		const text = linkText || destination;
		if (EXTERNAL_LINKS[destination]) {
			return `{@link ${EXTERNAL_LINKS[destination]} | ${text}}`;
		}
		console.log(`pre-process: unresolvable link "${destination}" kept as text`);
		return linkText ? linkText : `\`${destination}\``;
	});
}

// Return a declaration reference api-documenter can resolve, or undefined when the symbol is not in the API.
function resolveDestination(destination, linkText, parents, topLevel) {
	const [head, ...rest] = destination.split('.');
	let item = findTopLevel(head, topLevel);
	let reference = item ? item.name : undefined;
	let remaining = rest;

	if (!item) {
		// A bare member name refers to a member of the class it is written in.
		const owner = [...parents].reverse().find(parent => findMembers(parent, head).length > 0);
		if (!owner) {
			return undefined;
		}
		item = owner;
		reference = owner.name;
		remaining = [head, ...rest];
	}

	for (const name of remaining) {
		const candidates = findMembers(item, name);
		if (candidates.length === 0) {
			// Not declared on this item (an inherited member, say): leave the reference as written.
			return destination;
		}
		if (candidates.length === 1) {
			item = candidates[0];
			reference += `.${name}`;
			continue;
		}
		// Overloads: pick the one whose signature carries a string literal the link text quotes, else the first.
		const quoted = [...(linkText || '').matchAll(/'[^']*'/g)].map(match => match[0]);
		const chosen = candidates.find(candidate => quoted.some(literal => signatureOf(candidate).includes(literal)))
			|| candidates.reduce((first, candidate) => (candidate.overloadIndex < first.overloadIndex ? candidate : first));
		item = chosen;
		reference += `.(${name}:${chosen.overloadIndex})`;
	}

	return reference;
}

function findTopLevel(name, topLevel) {
	// api-extractor renames a symbol that clashes with a global, such as Plugin, to Plugin_2.
	return topLevel.get(name) || topLevel.get(`${name}_2`);
}

function findMembers(item, name) {
	return (item.members || []).filter(member => member.name === name);
}

function signatureOf(item) {
	return (item.excerptTokens || []).map(token => token.text).join('');
}

async function main() {
	await preProcess();
}

main();
