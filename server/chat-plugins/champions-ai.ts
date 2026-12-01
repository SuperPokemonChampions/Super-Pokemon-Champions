import { Teams } from '../../sim/teams';
import { TeamValidator } from '../../sim/team-validator';

function randomTeam(formatid: string): string {
	const dex = Dex.forFormat(formatid);
	const validator = new TeamValidator(formatid);
	const species = dex.species.all().filter(pokemon => (
		pokemon.exists && !pokemon.isNonstandard && !pokemon.battleOnly && !pokemon.isMega && pokemon.abilities['0']
	));
	for (let attempt = 0; attempt < 150; attempt++) {
		const pool = species.slice();
		const team = [];
		while (team.length < 6 && pool.length) {
			const pokemon = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
			const candidates = [...new Set(dex.species.getFullLearnset(pokemon.id).flatMap(entry => Object.keys(entry.learnset || {})))];
			let extraMove = '';
			while (candidates.length && !extraMove) {
				const id = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
				const move = dex.moves.get(id);
				if (!move.exists || move.category === 'Status' || move.id === 'quickattack' || move.isZ || move.isMax) continue;
				if (!validator.checkCanLearn(move, pokemon, validator.allSources(pokemon), {level: 50})) extraMove = move.name;
			}
			team.push({
				name: pokemon.name, species: pokemon.name, ability: pokemon.abilities['0'], item: '',
				moves: extraMove ? ['Quick Attack', extraMove] : ['Quick Attack'], nature: 'Hardy', gender: '', level: 50,
				evs: {hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32},
				ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31},
			});
		}
		if (!validator.validateTeam(team)) return Teams.pack(team);
	}
	throw new Error('Could not generate a legal team for this format.');
}

export const commands: Chat.ChatCommands = {
	async aibattle(target, room, user, connection) {
		const comma = target.indexOf(',');
		const formatid = toID(comma < 0 ? target : target.slice(0, comma));
		const suppliedTeam = comma < 0 ? '' : target.slice(comma + 1).trim();
		if (!formatid.startsWith('superchampions')) return this.errorReply('Choose a Super Champions format.');
		const format = Dex.formats.get(formatid);
		if (!format.exists || format.playerCount !== 2) return this.errorReply('Choose a supported two-player format.');
		const ready = await Ladders(formatid).prepBattle(connection, 'challenge');
		if (!ready) return;
		let botTeam: string;
		try {
			botTeam = suppliedTeam || randomTeam(formatid);
		} catch (error: any) {
			return this.errorReply(error.message);
		}
		const unpacked = Teams.unpack(botTeam);
		const problems = new TeamValidator(formatid).validateTeam(unpacked);
		if (problems) return this.popupReply(`The bot's team is invalid:\n- ${problems.join('\n- ')}`);
		botTeam = Teams.pack(unpacked);
		Rooms.createBattle({format: formatid, players: [{user, team: ready.settings.team}], botTeam, isBestOfSubBattle: true});
	},
};
