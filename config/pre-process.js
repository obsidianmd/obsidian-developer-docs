const fs = require('fs/promises');

async function renameDuplicateFunctionReferences() {
	const configFile = await fs.readFile('./input/obsidian.api.json', 'utf8');
	const configuration = JSON.parse(configFile);
	await each(configuration.members);
	fs.writeFile('./input/obsidian.api.json', JSON.stringify(configuration));
}

async function each(members) {
	members.forEach(member => {

		if(member.docComment) {
			member.docComment = moveSinceToSummary(member.docComment);
			if(member.docComment.includes('getLeaf')) {
				const regex = /{@link Workspace.getLeaf(.*)}/g;
				member.docComment = member.docComment.replace(regex, '::Workspace.getLeaf::$1::')
			}
		}

		if(member.members) {
			each(member.members);
		}
	})
}

// API Extractor doesn't know the @since tag and keeps its text in the block above it, so after
// a @param or @returns the version would show in that block's description. Move the line to the
// end of the summary, where the version shows for members without such blocks.
function moveSinceToSummary(docComment) {
	const lines = docComment.split('\n');
	const sinceIndex = lines.findIndex(line => /^ \* @since\s/.test(line));
	const blockIndex = lines.findIndex(line => /^ \* @(param|typeParam|returns|remarks|privateRemarks|example|defaultValue|deprecated|throws|see|decorator)\b/.test(line));
	if(blockIndex === -1 || sinceIndex < blockIndex) {
		return docComment;
	}

	const [since] = lines.splice(sinceIndex, 1);
	lines.splice(blockIndex, 0, ' *', since, ' *');
	return lines.join('\n');
}

async function main() {
	await renameDuplicateFunctionReferences();
}

main();
