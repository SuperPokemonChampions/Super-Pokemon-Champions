'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Champions December patch', () => {
	const dex = Dex.mod('champions');
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function make(first, second = {}) {
		battle = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [[
			{species: 'Mewtwo', ability: 'Pressure', moves: ['splash'], ...first},
			{species: 'Mew', ability: 'Synchronize', moves: ['splash']},
		], [
			{species: 'Chansey', ability: 'Natural Cure', moves: ['splash'], ...second},
			{species: 'Mew', ability: 'Synchronize', moves: ['splash']},
		]]);
		battle.makeChoices('team 12', 'team 12');
		return battle;
	}
	it('uses the requested move properties and drowsy condition', () => {
		for (const [id, accuracy, condition] of [['darkvoid',90,null], ['grasswhistle',90,null], ['hypnosis',90,'drowsy'], ['lovelykiss',90,'drowsy'], ['sleeppowder',90,'drowsy'], ['sing',90,'drowsy'], ['spore',95,'drowsy'], ['yawn',95,'yawn']]) {
			const move = dex.moves.get(id);
			assert.equal(move.accuracy, accuracy, id);
			assert.equal(move.pp, 8, id);
			if (condition) assert.equal(move.volatileStatus, condition, id);
			else assert.equal(move.status, 'slp', id);
		}
		assert.equal(dex.moves.get('sing').target, 'allAdjacent');
		assert.equal(dex.moves.get('lovelykiss').type, 'Ice');
		assert.equal(dex.moves.get('acrobatics').basePower, 50);
		assert.equal(dex.moves.get('powerwhip').basePower, 110);
		assert.equal(dex.moves.get('icywind').accuracy, 100);
		assert.equal(dex.moves.get('quickattack').secondary.chance, 10);
	});
	it('halves eligible BST when validating a team', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const team = ['Slaking', 'Regigigas', 'Archeops', 'Mew', 'Mew', 'Mew'].map(name => ({species: name, ability: dex.species.get(name).abilities[0], level: 50, moves: ['quickattack']}));
		const errors = validator.validateTeam(team);
		assert(!errors?.some(error => error.includes('base stat total')), JSON.stringify(errors));
	});
	it('selects Sheer Force on Mega Steelix when the base form has Sheer Force', () => {
		make({species: 'Steelix', ability: 'Sheer Force', item: 'Steelixite'});
		battle.makeChoices('move 1 mega', 'move 1');
		assert.equal(battle.p1.active[0].ability, 'sheerforce');
	});
	it('gives Memento precedence within the same priority and lets Sing miss an ally', () => {
		const rules = dex.formats.get('superchampions');
		const source = {isAlly: () => true};
		assert.equal(rules.onFractionalPriority(0, source, null, {id: 'memento'}), 0.5);
		const sing = {id: 'sing'};
		rules.onAnyAccuracy(90, {}, source, sing);
		assert(!sing.ignoreAccuracy);
	});
	it('applies Shine Powder to damaging moves and protects both items against removal', () => {
		make({}, {item: 'Shine Powder'});
		const attacker = battle.p1.active[0], holder = battle.p2.active[0];
		const move = dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyAccuracy', holder, attacker, move, 100), 50);
		assert.equal(battle.runEvent('ModifyAccuracy', holder, attacker, move, true), 50);
		assert.equal(holder.takeItem(attacker), false);
		assert.equal(battle.runEvent('ModifyAccuracy', holder, attacker, dex.getActiveMove('toxic'), 90), 90);
		holder.setItem('standardite');
		assert.equal(holder.takeItem(attacker), false);
		assert.equal(battle.runEvent('ModifyDamage', attacker, holder, move, 100), 50);
		assert.equal(battle.runEvent('ModifyDamage', attacker, holder, dex.getActiveMove('breakneckblitz'), 100), 50);
	});
	it('halves fixed damage from an eligible attacker', () => {
		make({species: 'Mewtwo', ability: 'Pressure', moves: ['seismictoss'], level: 50}, {item: 'Standardite'});
		const holder = battle.p2.active[0];
		const before = holder.hp;
		battle.randomChance = () => true;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(before - holder.hp, 50);
	});
	it('allows Shine Powder to make a Z-Move miss', () => {
		make({species: 'Mewtwo', ability: 'Pressure', item: 'Normalium Z', moves: ['hyperbeam']}, {item: 'Shine Powder'});
		const before = battle.p2.active[0].hp;
		const roll = battle.randomChance.bind(battle);
		const accuracyRolls = [];
		battle.randomChance = (n, d) => {
			if (d === 100) { accuracyRolls.push(n); return false; }
			return roll(n, d);
		};
		battle.makeChoices('move 1 zmove', 'move 1');
		assert(accuracyRolls.includes(50));
		assert.equal(battle.p2.active[0].hp, before);
	});
	it('uses 1.5x speed for sun, rain, and Unburden', () => {
		for (const [ability, weather] of [['Chlorophyll', 'sunnyday'], ['Swift Swim', 'raindance']]) {
			make({species: 'Mew', ability});
			const pokemon = battle.p1.active[0];
			const base = pokemon.getStat('spe');
			battle.field.setWeather(weather, pokemon);
			assert.equal(pokemon.getStat('spe'), Math.floor(base * 1.5), ability);
			battle.destroy(); battle = null;
		}
		make({species: 'Mew', ability: 'Unburden', item: 'Sitrus Berry'});
		const pokemon = battle.p1.active[0];
		const base = pokemon.getStat('spe');
		pokemon.useItem();
		assert.equal(pokemon.getStat('spe'), Math.floor(base * 1.5));
	});
	it('does not start random deep fog', () => {
		make();
		const roll = battle.randomChance.bind(battle);
		battle.randomChance = (n, d) => n === 1 && d === 20 ? true : roll(n, d);
		battle.makeChoices('move 1', 'move 1');
		assert.notEqual(battle.field.weather, 'deepfog');
	});
});
