'use strict';

const assert = require('assert').strict;
const common = require('../../common');

describe('Champions Hidden Power stat checks', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function make(ability, item = '') {
		battle = common.mod('champions').createBattle({formatid:'superchampionssingles6v6'}, [[
			{species:'Serperior', ability, item, moves:['hiddenpower'], hpType:'Fire', level:45},
		], [
			{species:'Ditto', ability:'Limber', moves:['splash']},
			{species:'Ninetales-Alola', ability:'Snow Warning', moves:['splash']},
		]]);
		battle.makeChoices('team 1', 'team 12');
	}
	for (const ability of ['Overgrow', 'Blaze', 'Torrent', 'Swarm', "Dragon's Maw", 'Transistor']) {
		it('handles ' + ability + ' when Hidden Power is used during a switch', () => {
			make(ability);
			battle.makeChoices('move 1', 'switch 2');
			assert(battle.log.some(line => line.includes('|move|p1a: Serperior|Hidden Power')));
			assert(!battle.ended);
		});
	}
	it('includes item modifiers while choosing the higher offensive stat', () => {
		make('Overgrow', 'Choice Band');
		const pokemon = battle.p1.active[0];
		pokemon.storedStats.atk = 100;
		pokemon.storedStats.spa = 120;
		const move = battle.dex.getActiveMove('hiddenpower');
		move.onModifyType.call(battle, move, pokemon);
		move.onModifyMove.call(battle, move, pokemon, battle.p2.active[0]);
		assert.equal(move.category, 'Physical');
	});
	it('uses a special attack on a tie', () => {
		make('Overgrow');
		const pokemon = battle.p1.active[0];
		pokemon.storedStats.atk = pokemon.storedStats.spa = 100;
		const move = battle.dex.getActiveMove('hiddenpower');
		move.onModifyType.call(battle, move, pokemon);
		move.onModifyMove.call(battle, move, pokemon, battle.p2.active[0]);
		assert.equal(move.category, 'Special');
	});
});
