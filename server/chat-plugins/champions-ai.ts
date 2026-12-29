import { Teams, CHAMPIONS_SECOND_ITEMS } from '../../sim/teams';
import { TeamValidator } from '../../sim/team-validator';
import { championsTeamBST } from '../../sim/champions-bst';
import type { PokemonSet } from '../../sim/teams';

export function randomTeam(formatid: string): string {
	const dex = Dex.forFormat(formatid);
	const validator = new TeamValidator(formatid);
	const species = dex.species.all().filter(pokemon => (
		pokemon.exists && !pokemon.isNonstandard && !pokemon.battleOnly && !pokemon.isMega && pokemon.abilities['0']
	)).map(pokemon => ({
		pokemon,
		bst: championsTeamBST(dex, [{species: pokemon.name, ability: pokemon.abilities['0'], moves: []}]),
	})).filter(entry => entry.bst >= 390 && entry.bst <= 500);
	for (let attempt = 0; attempt < 150; attempt++) {
		const pool = species.slice();
		const team: PokemonSet[] = [];
		while (team.length < 6 && pool.length) {
			const current = championsTeamBST(dex, team);
			const remaining = 5 - team.length;
			const eligible = pool.filter(entry => current + entry.bst + remaining * 500 >= 2600 &&
				current + entry.bst + remaining * 390 <= 2700);
			if (!eligible.length) break;
			const selected = eligible[Math.floor(Math.random() * eligible.length)];
			pool.splice(pool.indexOf(selected), 1);
			const pokemon = selected.pokemon;
			const candidates = [...new Set(dex.species.getFullLearnset(pokemon.id).flatMap(entry => Object.keys(entry.learnset || {})))];
			const moves: string[] = [];
			const preferred = pokemon.baseStats.atk >= pokemon.baseStats.spa ? 'Physical' : 'Special';
			const legal: ReturnType<typeof dex.moves.get>[] = [];
			while (candidates.length) {
				const id = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
				const move = dex.moves.get(id);
				if (!move.exists || move.isZ || move.isMax) continue;
				if (!validator.checkCanLearn(move, pokemon, validator.allSources(pokemon), {level: 50})) legal.push(move);
			}
			const attack = legal.find(move => move.category === preferred && (move.basePower || move.damage || move.damageCallback));
			if (!attack) continue;
			moves.push(attack.name);
			for (const move of legal) if (moves.length < 4 && !moves.includes(move.name)) moves.push(move.name);
			const possibleItems = dex.items.all().filter(item => item.exists && !item.isNonstandard && !CHAMPIONS_SECOND_ITEMS.has(item.id) && (
				(!item.megaStone && !item.zMove) ||
				(item.megaStone && Object.keys(item.megaStone).includes(pokemon.baseSpecies)) ||
				(item.zMoveType && !item.zMoveFrom && moves.some(move => dex.moves.get(move).type === item.zMoveType))
			));
			const item = possibleItems.length ? possibleItems[Math.floor(Math.random() * possibleItems.length)].name : '';
			const secondItems = [...CHAMPIONS_SECOND_ITEMS].map(id => dex.items.get(id)).filter(candidate => candidate.exists);
			const item2 = secondItems.length ? secondItems[Math.floor(Math.random() * secondItems.length)].name : '';
			team.push({
				name: pokemon.name, species: pokemon.name, ability: pokemon.abilities['0'], item, item2,
				moves, nature: 'Hardy', gender: '', level: 50,
				evs: {hp: 2, atk: preferred === 'Physical' ? 32 : 0, def: 0, spa: preferred === 'Special' ? 32 : 0, spd: 0, spe: 32},
				ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31},
			});
		}
		const bst = championsTeamBST(dex, team);
		if (team.length === 6 && bst >= 2600 && bst <= 2700 && !validator.validateTeam(team)) return Teams.pack(team);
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
		if (!unpacked) return this.popupReply("The bot's team could not be read.");
		const problems = new TeamValidator(formatid).validateTeam(unpacked);
		if (problems) return this.popupReply(`The bot's team is invalid:\n- ${problems.join('\n- ')}`);
		const bst = championsTeamBST(Dex.forFormat(formatid), unpacked);
		if (bst < 2600) return this.popupReply(`The bot's adjusted team BST must be at least 2,600 (currently ${bst}).`);
		botTeam = Teams.pack(unpacked);
		Rooms.createBattle({format: formatid, players: [{user, team: ready.settings.team}], botTeam, isBestOfSubBattle: true});
	},
};
