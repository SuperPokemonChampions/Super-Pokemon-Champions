'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Champions December battle update', () => {
	const dex = Dex.mod('champions');
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	it('updates moves, Paradox abilities and the Master Belt', () => {
		for (const [id, power, accuracy, pp] of [['fakeout',60,100,undefined], ['psybeam',85,100,16], ['razorleaf',65,100,undefined], ['mudslap',20,100,20]]) {
			const move = dex.moves.get(id); assert.equal(move.basePower, power, id); assert.equal(move.accuracy, accuracy, id); if (pp) assert.equal(move.pp, pp, id);
		}
		assert.equal(dex.moves.get('fakeout').secondary.chance, 50);
		assert.equal(dex.moves.get('kinesis').boosts.accuracy, -2);
		assert.equal(dex.species.get('ironbundle').abilities[1], 'Pressure');
		assert(dex.items.get('masterbelt').exists);
	});
	it('allows an Eternamax alone but rejects it with a teammate', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const boss = () => ({species:'Eternatus-Eternamax', ability:'Pressure', moves:['Dynamax Cannon'], level:50});
		assert.equal(validator.validateTeam([boss()]), null);
		assert(validator.validateTeam([boss(), {species:'Magikarp', ability:'Swift Swim', moves:['Splash'], level:50}]));
	});
	it('allows Rayquaza to learn Dragon Ascent', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const species = dex.species.get('Rayquaza');
		assert.deepEqual(validator.validateMoves(species, ['dragonascent'], validator.allSources(species), {level:50}), []);
	});
	it('applies the three held-item ability exceptions and keeps the items protected', () => {
		const context = {chainModify: value => value, add() {}};
		const weak = {species:{bst:500}, hasAbility: () => false};
		for (const immune of [false, true]) {
			const strong = {species:{bst:600}, hasAbility: () => immune};
			assert.equal(dex.items.get('standardite').onSourceModifyDamage.call(context, 100, strong, weak), immune ? undefined : 0.5);
			assert.equal(dex.items.get('shinepowder').onModifyAccuracy.call(context, 100, weak, strong, {category:'Physical'}), immune ? undefined : 50);
			assert.equal(dex.items.get('masterbelt').onModifyDamage.call(context, 100, weak, strong), immune ? undefined : 2);
			assert.equal(dex.items.get('masterbelt').onSourceDamage.call(context, 100, strong, weak, {effectType:'Move', damageCallback() {}}), immune ? undefined : 2);
		}
		for (const id of ['standardite', 'shinepowder', 'masterbelt']) assert.equal(dex.items.get(id).onTakeItem(), false);
	});
	it('sets each primal weather to five turns', () => {
		for (const id of ['primordialsea', 'desolateland', 'deltastream']) assert.equal(dex.conditions.get(id).duration, 5, id);
	});
	for (const [ability, weather] of [['Primordial Sea','primordialsea'], ['Desolate Land','desolateland'], ['Delta Stream','deltastream']]) {
		it(ability + ' ends after five turns while its user remains active', () => {
			battle = common.mod('champions').createBattle({formatid:'superchampionssingles6v6'}, [[
				{species:'Mew', ability, moves:['splash']},
			], [{species:'Mew', moves:['splash']}]]);
			battle.makeChoices('team 1', 'team 1');
			assert.equal(battle.field.weather, weather);
			for (let turn = 0; turn < 4; turn++) battle.makeChoices('move 1', 'move 1');
			assert.equal(battle.field.weather, weather);
			battle.makeChoices('move 1', 'move 1');
			assert.notEqual(battle.field.weather, weather);
		});
	}
	it('does not make a target permanently immune to Fake Out', () => {
		battle = common.mod('champions').createBattle({formatid:'superchampionssingles6v6'}, [[
			{species:'Mew', moves:['fakeout']}, {species:'Chansey', moves:['splash']},
		], [{species:'Mew', moves:['splash']}]]);
		battle.makeChoices('team 12', 'team 1');
		battle.makeChoices('move 1', 'move 1');
		battle.makeChoices('switch 2', 'move 1');
		battle.makeChoices('switch 2', 'move 1');
		const hp = battle.p2.active[0].hp;
		battle.makeChoices('move 1', 'move 1');
		assert(battle.p2.active[0].hp < hp, battle.log.join('\n'));
	});
	it('keeps same-priority timing moves usable through Psychic Terrain', () => {
		battle = common.mod('champions').createBattle({formatid:'superchampionssingles6v6'}, [[{species:'Mew', moves:['growl']}], [{species:'Mew', moves:['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		battle.field.setTerrain('psychicterrain', battle.p1.active[0]);
		battle.makeChoices('move 1', 'move 1');
		assert.equal(battle.p2.active[0].boosts.atk, -1);
	});
	it('does not let evasion make always-hit status moves miss', () => {
		battle = common.mod('champions').createBattle({formatid:'superchampionssingles6v6'}, [[{species:'Mew', moves:['roar']}], [{species:'Mew', moves:['splash']}, {species:'Chansey', moves:['splash'] }]]);
		battle.makeChoices('team 1', 'team 12');
		battle.p2.active[0].boosts.evasion = 12;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(battle.p2.active[0].species.name, 'Chansey');
	});
});
