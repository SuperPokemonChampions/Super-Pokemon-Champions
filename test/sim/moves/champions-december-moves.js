'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Champions move and format update', () => {
	const dex = Dex.mod('champions');
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function make(first = {}, second = {}, formatid = 'superchampionssingles6v6') {
		battle = common.mod('champions').createBattle({formatid}, [[
			{species: 'Mew', ability: 'Synchronize', moves: ['splash'], ...first},
			{species: 'Chansey', ability: 'Natural Cure', moves: ['splash']},
		], [
			{species: 'Mew', ability: 'Synchronize', moves: ['splash'], ...second},
			{species: 'Chansey', ability: 'Natural Cure', moves: ['splash']},
		]]);
		battle.makeChoices('team 12', 'team 12');
		return battle;
	}
	it('uses all requested move powers, accuracy values and PP', () => {
		for (const [id, pp] of Object.entries({aromatherapy:5, aurasphere:12, bind:12, clearsmog:16, disarmingvoice:20, falsesurrender:16, feintattack:12, healbell:5, healorder:5, highhorsepower:16, magicalleaf:12, magnetbomb:12, milkdrink:5, moonlight:5, morningsun:5, nightdaze:8, recover:5, rest:5, return:16, roost:5, sandtomb:12, shadowpunch:12, shockwave:12, shoreup:5, slackoff:5, softboiled:5, strengthsap:5, synthesis:5, vitalthrow:12, whirlpool:12, wish:5, wrap:16})) {
			assert.equal(dex.moves.get(id).pp, pp, id);
			assert(dex.moves.get(id).noPPBoosts, id);
		}
		for (const [id, bp] of Object.entries({aurasphere:80, bind:35, bubble:20, disarmingvoice:60, fakeout:60, falsesurrender:80, feintattack:80, magicalleaf:80, magnetbomb:80, nightdaze:95, poisonsting:20, scald:70, shadowpunch:80, shockwave:80, vitalthrow:90, watergun:40})) assert.equal(dex.moves.get(id).basePower, bp, id);
		for (const [id, accuracy] of Object.entries({bind:100, electroweb:100, irontail:90, sandtomb:100, whirlpool:100, wrap:100})) assert.equal(dex.moves.get(id).accuracy, accuracy, id);
		assert.equal(dex.moves.get('imprison').priority, 1);
		assert(!dex.moves.get('shadowpunch').flags.contact);
	});
	it('requires six Pokémon and caps a turn at 60 seconds', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const pokemon = () => ({species: 'Magikarp', ability: 'Swift Swim', moves: ['splash'], level: 50});
		assert(validator.validateTeam(Array.from({length: 5}, pokemon)));
		assert.equal(validator.validateTeam(Array.from({length: 6}, pokemon)), null);
		assert(validator.validateTeam(Array.from({length: 7}, pokemon)));
		assert.equal(validator.ruleTable.timer[0].maxPerTurn, 60);
	});
	it('adds Aromatherapy to Grass types and Poison Sting when either qualifying move is learnable', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		for (const [name, move] of [['Treecko', 'aromatherapy'], ['Gengar', 'poisonsting'], ['Oddish', 'poisonsting'], ['Venusaur', 'poisonsting']]) {
			const species = dex.species.get(name);
			assert.deepEqual(validator.validateMoves(species, [move], validator.allSources(species), {level: 50}), [], name);
		}
		const gengar = dex.species.get('Gengar');
		for (const id of ['infestation', 'poisonjab']) {
			assert.equal(validator.checkCanLearn(dex.moves.get(id), gengar, validator.allSources(gengar), {level:50}), null);
		}
		for (const [name, known, unknown] of [['Oddish', 'infestation', 'poisonjab'], ['Venusaur', 'poisonjab', 'infestation']]) {
			const species = dex.species.get(name);
			assert.equal(validator.checkCanLearn(dex.moves.get(known), species, validator.allSources(species), {level:50}), null);
			assert(validator.checkCanLearn(dex.moves.get(unknown), species, validator.allSources(species), {level:50}));
		}
		const magikarp = dex.species.get('Magikarp');
		assert(validator.validateMoves(magikarp, ['poisonsting'], validator.allSources(magikarp), {level:50}).length);
		assert.equal(dex.species.get('pikachu').baseStats.spe, 100);
	});
	it('applies 10% recoil against Protect to ordinary recoil attacks', () => {
		make({moves: ['protect']}, {moves: ['bravebird']});
		const source = battle.p2.active[0];
		const hp = source.hp;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(hp - source.hp, Math.floor(source.maxhp / 10));
	});
	for (const noGuardSide of ['attacker', 'defender']) {
		it('Seismic Toss can miss when No Guard is on the ' + noGuardSide, () => {
			make({ability: noGuardSide === 'attacker' ? 'No Guard' : 'Synchronize', moves: ['seismictoss']},
				{ability: noGuardSide === 'defender' ? 'No Guard' : 'Synchronize', moves: ['splash']});
			const target = battle.p2.active[0];
			const hp = target.hp;
			battle.randomChance = (numerator, denominator) => numerator >= denominator;
			battle.makeChoices('move 1', 'move 1');
			assert.equal(target.hp, hp);
			assert(battle.log.some(line => line.includes('|-miss|p1a: Mew')));
		});
	}
	it('No Guard still makes other inaccurate moves hit', () => {
		make({ability:'No Guard', moves:['fireblast']}, {moves:['splash']});
		const target = battle.p2.active[0];
		const hp = target.hp;
		battle.randomChance = (numerator, denominator) => numerator >= denominator;
		battle.makeChoices('move 1', 'move 1');
		assert(target.hp < hp);
	});
	it('Detect dodges contact moves even through Unseen Fist and passes always-hit moves', () => {
		make({moves: ['detect']}, {species:'Urshifu', ability:'Unseen Fist', moves: ['wickedblow']});
		const target = battle.p1.active[0];
		const hp = target.hp;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(target.hp, hp);
		assert(target.shouldPriority);
		battle.destroy(); battle = null;
		make({moves: ['detect']}, {moves: ['aurasphere']});
		const target2 = battle.p1.active[0];
		const hp2 = target2.hp;
		battle.makeChoices('move 1', 'move 1');
		assert(target2.hp < hp2);
	});
	it('Protect grants same-priority precedence on the next turn in singles', () => {
		make({species:'Chansey', moves:['protect','tackle']}, {species:'Mewtwo', ability:'Pressure', moves:['tackle','splash']});
		battle.makeChoices('move 1', 'move 1');
		assert(battle.p1.active[0].shouldPriority);
		const start = battle.log.length;
		battle.makeChoices('move 2', 'move 1');
		const moves = battle.log.slice(start).filter(line => line.startsWith('|move|'));
		assert(moves[0].includes('p1a: Chansey'), moves.join('\n'));
		assert(!battle.p1.active[0].shouldPriority);
	});
	it('Protect timing does not outrank a genuinely higher priority attack', () => {
		make({species:'Chansey', moves:['protect','tackle']}, {species:'Mew', moves:['tackle','quickattack']});
		battle.makeChoices('move 1', 'move 1');
		const start = battle.log.length;
		battle.makeChoices('move 2', 'move 2');
		const moves = battle.log.slice(start).filter(line => line.startsWith('|move|'));
		assert(moves[0].includes('p2a: Mew'), moves.join('\n'));
	});
	it('ends the Protect timing bonus if the user cannot act on the next turn', () => {
		make({moves:['protect','splash']}, {moves:['tackle','splash']});
		battle.makeChoices('move 1', 'move 1');
		const user = battle.p1.active[0];
		assert(user.shouldPriority);
		user.addVolatile('flinch');
		battle.makeChoices('move 2', 'move 2');
		assert(!user.shouldPriority);
	});
	for (const id of ['bind', 'infestation', 'sandtomb', 'whirlpool', 'wrap']) {
		it(id + ' traps and damages for two or three turns', () => {
			make({moves:[id, 'splash']}, {species:'Chansey', ability:'Natural Cure'});
			battle.makeChoices('move 1', 'move 1');
			const target = battle.p2.active[0];
			assert(target.volatiles.partiallytrapped, battle.log.join('\n'));
			if (id === 'infestation') assert.equal(target.volatiles.partiallytrapped.boundDivisor, 12);
			for (let turn = 0; turn < 4 && target.volatiles.partiallytrapped; turn++) battle.makeChoices('move 2', 'move 1');
			assert(!target.volatiles.partiallytrapped);
			const ticks = battle.log.filter(line => line.includes('|-damage|p2a: Chansey|') && line.includes('[partiallytrapped]')).length / 2;
			assert(ticks === 2 || ticks === 3, id + ': ' + ticks + '\n' + battle.log.join('\n'));
		});
	}
	for (const id of ['block', 'meanlook']) {
		it(id + ' traps for four subsequent turns', () => {
			make({moves:[id, 'splash']}, {species:'Chansey', ability:'Natural Cure'});
			battle.makeChoices('move 1', 'move 1');
			const target = battle.p2.active[0];
			for (let turn = 0; turn < 4; turn++) {
				assert(target.trapped, id + ' turn ' + turn);
				battle.makeChoices('move 2', 'move 1');
			}
			assert(!target.trapped);
		});
	}
	it('Scald does not cure burn', () => {
		make({moves:['scald']}, {species:'Chansey', ability:'Natural Cure'});
		const target = battle.p2.active[0];
		target.setStatus('brn');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(target.status, 'brn');
	});
	it('Howl adds two Attack stages and one critical-hit stage', () => {
		make({moves:['howl']});
		battle.makeChoices('move 1', 'move 1');
		const pokemon = battle.p1.active[0];
		assert.equal(pokemon.boosts.atk, 2);
		assert.equal(battle.runEvent('ModifyCritRatio', pokemon, null, null, 0), 1);
	});
	it('Curse raises non-Ghost Attack by two stages', () => {
		make({moves:['curse']});
		battle.makeChoices('move 1', 'move 1');
		assert.equal(battle.p1.active[0].boosts.atk, 2);
		assert.equal(battle.p1.active[0].boosts.def, 1);
		assert.equal(battle.p1.active[0].boosts.spe, -1);
	});
});
