'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const {Dex} = require('../../../dist/sim');

describe('Champions trapping, burn and fixed damage', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function make(first = {}, second = {}) {
		battle = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [[
			{species: 'Chansey', ability: 'Natural Cure', moves: ['splash'], ...first},
			{species: 'Mew', ability: 'Synchronize', moves: ['splash']},
		], [
			{species: 'Mew', ability: 'Synchronize', moves: ['splash'], ...second},
			{species: 'Chansey', ability: 'Natural Cure', moves: ['splash']},
		]]);
		battle.makeChoices('team 12', 'team 12');
		return battle;
	}
	const clearingMoves = ['earthquake', 'bulldoze', 'magnitude', 'surf', 'sparklingaria', 'discharge', 'paraboliccharge', 'lavaplume', 'searingshot', 'mindblown', 'boomburst', 'explosion', 'selfdestruct', 'sludgewave', 'brutalswing', 'petalblizzard'];
	it('does not inherit Rapid Spin trapping or Leech Seed removal for any clearing move', () => {
		const dex = Dex.mod('champions');
		for (const id of clearingMoves) {
			const move = dex.moves.get(id);
			for (const event of ['onAfterHit', 'onAfterSubDamage']) {
				assert(!String(move[event]).includes('partiallytrapped'), id + ' ' + event);
				assert(!String(move[event]).includes('leechseed'), id + ' ' + event);
			}
		}
	});
	for (const move of clearingMoves.filter(id => id !== 'explosion' && id !== 'selfdestruct')) {
		it(move + ' clears hazards while Wrap continues', () => {
			make({moves: ['splash', move]}, {moves: ['wrap', 'splash']});
			battle.makeChoices('move 1', 'move 1');
			const trapped = battle.p1.active[0];
			assert(trapped.volatiles.partiallytrapped, battle.log.join('\n'));
			battle.p1.addSideCondition('stealthrock', battle.p2.active[0]);
			battle.p2.addSideCondition('spikes', trapped);
			battle.makeChoices('move 2', 'move 2');
			assert(trapped.volatiles.partiallytrapped, battle.log.join('\n'));
			assert(!battle.p1.sideConditions.stealthrock && !battle.p2.sideConditions.spikes);
		});
	}
	it('keeps Wrap when the cleared target has a Substitute', () => {
		make({moves: ['splash', 'earthquake']}, {moves: ['wrap', 'substitute']});
		battle.makeChoices('move 1', 'move 1');
		assert(battle.p1.active[0].volatiles.partiallytrapped);
		battle.makeChoices('move 2', 'move 2');
		assert(battle.p1.active[0].volatiles.partiallytrapped, battle.log.join('\n'));
	});
	it('keeps Wrap on both sides when Earthquake clears hazards', () => {
		make({moves: ['wrap', 'earthquake']}, {moves: ['wrap', 'splash']});
		battle.makeChoices('move 1', 'move 1');
		assert(battle.p1.active[0].volatiles.partiallytrapped);
		assert(battle.p2.active[0].volatiles.partiallytrapped);
		battle.p1.addSideCondition('stealthrock', battle.p2.active[0]);
		battle.p2.addSideCondition('spikes', battle.p1.active[0]);
		battle.makeChoices('move 2', 'move 2');
		assert(battle.p1.active[0].volatiles.partiallytrapped);
		assert(battle.p2.active[0].volatiles.partiallytrapped);
		assert(!battle.p1.sideConditions.stealthrock && !battle.p2.sideConditions.spikes);
	});
	for (const hp of [120, 121]) {
		it('Ruination removes half current HP at level 55: ' + hp, () => {
			make({species:'Ting-Lu', ability:'Vessel of Ruin', moves:['ruination']}, {species:'Charizard', ability:'Blaze', level:55});
			const charizard = battle.p2.active[0];
			charizard.hp = hp;
			battle.randomChance = () => true;
			battle.makeChoices('move 1', 'move 1');
			assert.equal(hp - charizard.hp, Math.floor(hp / 2));
		});
	}
	it('shows Standardite when it halves Ruination damage', () => {
		make({species:'Ting-Lu', ability:'Vessel of Ruin', moves:['ruination']}, {species:'Charizard', ability:'Blaze', item:'Standardite', level:55});
		const charizard = battle.p2.active[0];
		charizard.hp = 120;
		battle.randomChance = () => true;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(charizard.hp, 90);
		assert(battle.log.some(line => line.includes('|-activate|') && line.includes('item: Standardite')));
		assert(battle.log.some(line => line.includes("Standardite reduced the damage")));
	});
	it('burn does not cure itself without a curing effect', () => {
		make();
		const target = battle.p2.active[0];
		target.setStatus('brn');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(target.status, 'brn');
	});
	it('announces rain curing burn as specified by the format', () => {
		make();
		const target = battle.p2.active[0];
		target.setStatus('brn');
		battle.field.setWeather('raindance', battle.p1.active[0]);
		battle.makeChoices('move 1', 'move 1');
		assert.equal(target.status, '');
		assert(battle.log.some(line => line.includes("burn was healed by the rain")));
	});
	it('announces a damaging Water move curing burn', () => {
		make({moves:['surf']});
		const target = battle.p2.active[0];
		target.setStatus('brn');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(target.status, '');
		assert(battle.log.some(line => line.includes('burn was healed by Surf')));
	});
});
