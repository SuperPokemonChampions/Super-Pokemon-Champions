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
	it('starts a room and the bot responds through team preview and a turn', async () => {
		user = makeUser();
		const team = Teams.pack(Teams.import('Mew\nAbility: Synchronize\nLevel: 50\nEVs: 32 Atk / 32 Spe / 2 HP\n- Quick Attack'));
		room = Rooms.createBattle({format: 'superchampionssingles6v6', players: [{user, team}], botTeam: team, isBestOfSubBattle: true});
		assert(room?.battle);
		const battle = room.battle;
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
			room = Rooms.get('battle-superchampionssingles6v6-' + Rooms.global.lastBattle);
			assert(room?.battle);
			room.destroy(); room = null;
			user.battleSettings.team = team;
			await command.call(context, 'superchampionssingles6v6,' + team, null, user, user.connections[0]);
			assert.equal(Teams.unpack(options.botTeam)[0].species, 'Mew');
			room = Rooms.get('battle-superchampionssingles6v6-' + Rooms.global.lastBattle);
			assert(room?.battle);
		} finally {
			Rooms.createBattle = original;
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
