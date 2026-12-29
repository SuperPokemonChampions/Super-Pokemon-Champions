'use strict';

const assert = require('assert').strict;
const {makeUser} = require('../users-utils');
const {Teams} = require('../../dist/sim/teams');

describe('Champions single-player battle', function () {
	this.timeout(15000);
	let user, room;
	afterEach(() => {
		if (room) room.destroy();
		if (user) { user.disconnectAll(); user.destroy(); }
	});
	it('chooses super-effective moves, can use Mega Evolution, Z-Moves and Dodge, and switches for coverage', () => {
		const {ChampionsBot} = require('../../dist/server/champions-bot');
		let choice;
		const bot = new ChampionsBot({write(value) { choice = value; }}, 'superchampionssingles6v6');
		bot.prng.random = max => max === undefined ? 0.1 : 0;
		bot.receiveLine('|switch|p1a: Foe|Bulbasaur, L50|100/100');
		const pokemon = [{active:true, condition:'40/100', moves:['tackle','flamethrower']}, {active:false, condition:'100/100', moves:['flamethrower']}];
		const active = {moves:[{id:'tackle',move:'Tackle'}, {id:'flamethrower',move:'Flamethrower'}], canMegaEvo:true, canDodge:2};
		bot.receiveRequest({active:[active], side:{pokemon}});
		assert.equal(choice, 'move 2 mega dodge');
		active.canMegaEvo = false; active.canZMove = [null, {move:'Inferno Overdrive'}];
		bot.receiveRequest({active:[active], side:{pokemon}});
		assert.equal(choice, 'move 2 zmove dodge');
		active.canZMove = null; active.moves = [{id:'watergun',move:'Water Gun'}];
		bot.receiveRequest({active:[active], side:{pokemon}});
		assert.equal(choice, 'switch 2');
	});
	it('starts a room and the bot responds through team preview and a turn', async () => {
		user = makeUser();
		const team = Teams.pack(Teams.import('Mew\nAbility: Synchronize\nLevel: 50\nEVs: 32 Atk / 32 Spe / 2 HP\n- Quick Attack'));
		room = Rooms.createBattle({format: 'superchampionssingles6v6', players: [{user, team}], botTeam: team, isBestOfSubBattle: true});
		assert(room?.battle);
		const battle = room.battle;
		assert.equal(battle.timer.settings.starting, 120);
		assert.equal(battle.timer.settings.maxPerTurn, 60);
		assert.equal(battle.timer.settings.maxFirstTurn, 90);
		assert.equal(battle.timer.settings.addPerTurn, 15);
		assert.equal(battle.p2.name, 'Battle Bot');
		const until = async predicate => {
			for (let i = 0; i < 150; i++) {
				if (predicate()) return;
				await new Promise(resolve => setTimeout(resolve, 50));
			}
			throw new Error('Timed out waiting for battle request: ' + JSON.stringify(battle.p1.request));
		};
		await until(() => !!battle.p1.request.request);
		battle.choose(user, 'team 1');
		await until(() => JSON.parse(battle.p1.request.request || '{}').active);
		battle.choose(user, 'move 1');
		await until(() => battle.turn >= 2 || battle.ended);
	});
	it('validates selected bot teams and generates a legal random team', async () => {
		user = makeUser();
		const packedSets = ['Mew\nAbility: Synchronize\nLevel: 50\nEVs: 32 Atk / 32 Spe / 2 HP\n- Quick Attack', ...Array(5).fill('Magikarp\nAbility: Swift Swim\nLevel: 50\n- Splash')];
		const team = Teams.pack(Teams.import(packedSets.join('\n\n')));
		user.battleSettings.team = team;
		const command = require('../../dist/server/chat-plugins/champions-ai').commands.aibattle;
		const original = Rooms.createBattle;
		let options;
		Rooms.createBattle = data => { options = data; return original.call(Rooms, data); };
		const context = {errorReply(message) { throw new Error(message); }, popupReply(message) { throw new Error(message); }};
		try {
			await command.call(context, 'superchampionssingles6v6', null, user, user.connections[0]);
			assert(options?.botTeam);
			assert.equal(Teams.unpack(options.botTeam).length, 6);
			const dex = Dex.forFormat('superchampionssingles6v6');
			const {championsTeamBST} = require('../../dist/sim/champions-bst');
			assert(championsTeamBST(dex, Teams.unpack(options.botTeam)) >= 2600);
			assert(championsTeamBST(dex, Teams.unpack(options.botTeam)) <= 2700);
			for (const set of Teams.unpack(options.botTeam)) {
				const species = dex.species.get(set.species);
				const category = species.baseStats.atk >= species.baseStats.spa ? 'Physical' : 'Special';
				assert(set.moves.some(id => dex.moves.get(id).category === category), species.name);
				const item = dex.items.get(set.item);
				if (item.megaStone) assert(Object.keys(item.megaStone).includes(species.baseSpecies));
				if (item.zMove) assert(item.zMoveType && set.moves.some(id => dex.moves.get(id).type === item.zMoveType));
			}
			room = Rooms.get('battle-superchampionssingles6v6-' + Rooms.global.lastBattle);
			assert(room?.battle);
			room.destroy(); room = null;
			user.battleSettings.team = team;
			await assert.rejects(command.call(context, 'superchampionssingles6v6,' + team, null, user, user.connections[0]), /at least 2,600/);
			const chosenTeam = Teams.pack(Teams.import(['Pikachu', 'Pikachu', 'Pikachu', 'Mewtwo', 'Lugia', 'Arceus']
				.map(name => `${name}\nAbility: ${dex.species.get(name).abilities[0]}\nLevel: 50\n- Quick Attack`).join('\n\n')));
			assert.equal(championsTeamBST(dex, Teams.unpack(chosenTeam)), 2600);
			user.battleSettings.team = team;
			await command.call(context, 'superchampionssingles6v6,' + chosenTeam, null, user, user.connections[0]);
			assert.equal(Teams.unpack(options.botTeam)[0].species, 'Pikachu');
			room = Rooms.get('battle-superchampionssingles6v6-' + Rooms.global.lastBattle);
			assert(room?.battle);
		} finally {
			Rooms.createBattle = original;
		}
	});
	it('reliably generates legal random teams between 2,600 and 2,700 adjusted BST', function () {
		this.timeout(90000);
		const {randomTeam} = require('../../dist/server/chat-plugins/champions-ai');
		const {championsTeamBST} = require('../../dist/sim/champions-bst');
		const {TeamValidator} = require('../../dist/sim/team-validator');
		const format = 'superchampionssingles6v6';
		const dex = Dex.forFormat(format);
		for (let i = 0; i < 10; i++) {
			const team = Teams.unpack(randomTeam(format));
			const bst = championsTeamBST(dex, team);
			assert(bst >= 2600 && bst <= 2700, `Team BST: ${bst}`);
			assert.equal(new TeamValidator(format).validateTeam(team), null);
		}
	});
	it('makes choices for both active Pokémon in a doubles battle', async () => {
		user = makeUser();
		const team = Teams.pack(Teams.import('Mew\nAbility: Synchronize\nLevel: 50\n- Quick Attack\n\nChansey\nAbility: Natural Cure\nLevel: 50\n- Quick Attack'));
		room = Rooms.createBattle({format: 'superchampionsdoublescustomgame', players: [{user, team}], botTeam: team, isBestOfSubBattle: true});
		const battle = room.battle;
		const until = async predicate => {
			for (let i = 0; i < 150; i++) {
				if (predicate()) return;
				await new Promise(resolve => setTimeout(resolve, 50));
			}
			throw new Error('Timed out waiting for doubles battle');
		};
		await until(() => !!battle.p1.request.request);
		battle.choose(user, 'team 12');
		await until(() => JSON.parse(battle.p1.request.request || '{}').active);
		battle.choose(user, 'move 1 1, move 1 1');
		await until(() => battle.turn >= 2 || battle.ended);
	});
});
