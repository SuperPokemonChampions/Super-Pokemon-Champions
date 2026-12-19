'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const {Dex, Teams, TeamValidator} = require('../../../dist/sim');

describe('Champions move updates', () => {
	it('preserves the second item across team serialization and validates the slot rules', () => {
		const set = {species: 'Mew', name: 'Mew', item: 'Leftovers', item2: 'Sitrus Berry', ability: 'Synchronize', moves: ['splash']};
		const unpacked = Teams.unpack(Teams.pack([set]));
		assert.equal(unpacked[0].item2, 'Sitrus Berry');
		assert.equal(Teams.import(Teams.export(unpacked))[0].item2, 'Sitrus Berry');
		const validator = TeamValidator.get('superchampionssingles6v6');
		assert(!(validator.validateSet(unpacked[0], {}) || []).some(p => p.includes('item slot')));
		assert(validator.validateSet({...set, item: 'Focus Band'}, {}).some(p => p.includes('only be held in item slot 2')));
		assert(validator.validateSet({...set, item2: 'Life Orb'}, {}).some(p => p.includes('not legal in item slot 2')));
	});
	it('validates a full Singles 6v6 team with two items', () => {
		const team = Array.from({length: 6}, (_, i) => ({
			species: 'Magikarp', name: 'Magikarp', item: i ? '' : 'Leftovers', item2: i ? '' : 'Sitrus Berry',
			ability: 'Swift Swim', moves: ['Splash'], level: 50,
		}));
		const problems = TeamValidator.get('superchampionssingles6v6').validateTeam(team);
		assert.equal(problems, null, JSON.stringify(problems));
	});
	it('accepts each listed item in slot 2 and rejects it in slot 1', () => {
		const validator = TeamValidator.get('superchampionssingles6v6');
		for (const item of ['Cheri Berry', 'Chesto Berry', 'Pecha Berry', 'Rawst Berry', 'Aspear Berry', 'Persim Berry', 'Sitrus Berry', 'Focus Band', 'Bright Powder', 'Lax Incense', 'Berserk Gene', 'Master Belt', 'Shine Powder', 'Standardite']) {
			const set = {species: 'Mew', name: 'Mew', item: 'Leftovers', item2: item, ability: 'Synchronize', moves: ['Splash']};
			assert(!(validator.validateSet({...set}, {}) || []).some(p => p.includes('item slot')), item);
			assert(validator.validateSet({...set, item, item2: ''}, {}).some(p => p.includes('only be held in item slot 2')), item);
		}
	});
	it('applies a slot 2 Sitrus Berry without consuming slot 1', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Sitrus Berry', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		p.hp = Math.floor(p.maxhp / 2);
		b.runEvent('Update', p);
		assert.equal(p.item, 'leftovers');
		assert.equal(p.item2, '');
		assert(p.hp > p.maxhp / 2);
		b.destroy();
	});
	it('Berserk Gene in slot 2 activates without removing slot 1', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Berserk Gene', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		assert.equal(p.item, 'leftovers');
		assert.equal(p.item2, '');
		assert.equal(p.boosts.atk, 2);
		assert(p.volatiles.confusion);
		b.destroy();
	});
	it('Focus Band in slot 2 can prevent a knockout', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Focus Band', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['tackle']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		p.hp = 1;
		b.randomChance = () => true;
		b.makeChoices('move 1', 'move 1');
		assert(p.hp > 0, b.log.join('\n'));
		assert.equal(p.item, 'leftovers');
		assert.equal(p.item2, 'focusband');
		b.destroy();
	});
	it('Symbiosis replaces a consumed second-slot berry in the same slot', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionsdoublescustomgame'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Sitrus Berry', moves: ['splash']},
				{species: 'Mew', ability: 'Symbiosis', item: 'Life Orb', item2: 'Cheri Berry', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}, {species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 12', 'team 12');
		const p = b.p1.active[0], ally = b.p1.active[1];
		p.hp = Math.floor(p.maxhp / 2);
		b.runEvent('Update', p);
		assert.equal(p.item, 'leftovers');
		assert.equal(p.item2, 'cheriberry');
		assert.equal(ally.item, 'lifeorb');
		assert.equal(ally.item2, '');
		b.destroy();
	});
	it('Harvest restores an eaten berry to slot 2', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Harvest', item: 'Leftovers', item2: 'Cheri Berry', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		p.setStatus('par');
		b.runEvent('Update', p);
		assert.equal(p.item2, '');
		b.randomChance = () => true;
		b.runEvent('Residual', p);
		assert.equal(p.item, 'leftovers');
		assert.equal(p.item2, 'cheriberry');
		b.destroy();
	});
	it('removes one eligible slot and protects Standardite', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Standardite', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		assert.deepEqual(p.removableItemSlots(b.p2.active[0]), [1]);
		assert.equal(p.takeItem(b.p2.active[0]).id, 'leftovers');
		assert.equal(p.item2, 'standardite');
		b.destroy();
	});
	it('checking removable slots does not activate Unburden', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Unburden', item: 'Leftovers', item2: 'Bright Powder', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const p = b.p1.active[0];
		assert.deepEqual(p.removableItemSlots(b.p2.active[0]), [1, 2]);
		assert(!p.volatiles.unburden);
		p.takeItem(b.p2.active[0], 1);
		assert(p.volatiles.unburden);
		b.destroy();
	});
	it('Thief can steal from slot 2 when slot 1 is occupied', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', moves: ['thief']}],
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Bright Powder', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p1.active[0].item, 'leftovers');
		assert.equal(b.p1.active[0].item2, 'brightpowder');
		assert.equal(b.p2.active[0].item, 'leftovers');
		assert.equal(b.p2.active[0].item2, '');
		b.destroy();
	});
	it('Knock Off can select the second susceptible item', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'No Guard', moves: ['knockoff']}],
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Bright Powder', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const sample = b.sample;
		b.sample = function (items) { return items.length === 2 && items[0] === 1 && items[1] === 2 ? 2 : sample.call(this, items); };
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p2.active[0].item, 'leftovers');
		assert.equal(b.p2.active[0].item2, '');
		b.destroy();
	});
	it('Bug Bite takes the berry from slot 2, leaving slot 1 alone', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', moves: ['bugbite']}],
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Sitrus Berry', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p2.active[0].item, 'leftovers');
		assert.equal(b.p2.active[0].item2, '');
		b.destroy();
	});
	it('Trick does not exchange an unremovable second item', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Life Orb', item2: 'Bright Powder', moves: ['trick']}],
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Standardite', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p1.active[0].item, 'leftovers');
		assert.equal(b.p2.active[0].item, 'lifeorb');
		assert.equal(b.p1.active[0].item2, 'brightpowder');
		assert.equal(b.p2.active[0].item2, 'standardite');
		b.destroy();
	});
	it('Fling can throw a second-slot berry while keeping the first item', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', item: 'Leftovers', item2: 'Cheri Berry', moves: ['fling']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash']}],
		]);
		b.makeChoices('team 1', 'team 1');
		const sample = b.sample;
		b.sample = function (items) { return items.length === 2 && items[0] === 1 && items[1] === 2 ? 2 : sample.call(this, items); };
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p1.active[0].item, 'leftovers');
		assert.equal(b.p1.active[0].item2, '');
		b.destroy();
	});
	function battle(move, foeMove = 'splash', species = 'Mew') {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', moves: [move]}, {species: 'Chansey', moves: ['splash']}],
			[{species, ability: 'Synchronize', moves: [foeMove]}, {species: 'Chansey', moves: ['splash']}],
		]);
		b.makeChoices('team 12', 'team 12');
		return b;
	}
	for (const move of ['ancientpower', 'ominouswind', 'silverwind']) {
		it(`${move} boosts through Protect`, () => {
			const b = battle(move, 'protect');
			b.randomChance = () => true;
			b.makeChoices('move 1', 'move 1');
			assert.equal(b.p1.active[0].boosts.atk, 2, b.log.join('\n'));
			assert.equal(b.p1.active[0].boosts.spa, 2);
			b.destroy();
		});
		it(`${move} can boost after missing`, () => {
			const b = battle(move);
			b.boost({accuracy: -12}, b.p1.active[0]);
			b.boost({evasion: 12}, b.p2.active[0]);
			b.randomChance = (numerator, denominator) => numerator === 10 && denominator === 100;
			b.makeChoices('move 1', 'move 1');
			assert(b.log.some(line => line.includes('|-miss|')), b.log.join('\n'));
			assert.equal(b.p1.active[0].boosts.atk, 2, b.log.join('\n'));
			b.destroy();
		});
		it(`${move} applies its boost only once when it hits`, () => {
			const b = battle(move);
			b.randomChance = () => true;
			b.makeChoices('move 1', 'move 1');
			assert.equal(b.p1.active[0].boosts.atk, 2, b.log.join('\n'));
			b.destroy();
		});
	}
	it('Gust resets target boosts', () => {
		const b = battle('gust');
		b.boost({def: 3, spa: -2}, b.p2.active[0]);
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p2.active[0].boosts.def, 0);
		assert.equal(b.p2.active[0].boosts.spa, 0);
		b.destroy();
	});
	it('Refresh heals and cures', () => {
		const b = battle('refresh');
		const p = b.p1.active[0];
		p.hp = Math.floor(p.maxhp / 2);
		p.setStatus('brn');
		const oldHP = p.hp;
		b.makeChoices('move 1', 'move 1');
		assert(p.hp > oldHP);
		assert.equal(p.status, '');
		assert.equal(p.moveSlots[0].maxpp, 8);
		b.destroy();
	});
	it('updates move values', () => {
		const dex = Dex.mod('champions');
		assert.equal(dex.moves.get('submission').basePower, 110);
		assert.equal(dex.moves.get('twister').basePower, 60);
		assert.equal(dex.moves.get('gust').accuracy, true);
	});
	it('Strength is super effective against Rock', () => {
		const b = battle('strength', 'splash', 'Golem');
		b.makeChoices('move 1', 'move 1');
		assert(b.log.some(line => line.includes('|-supereffective|')), b.log.join('\n'));
		b.destroy();
	});
	it('confusion lasts four or five action attempts', () => {
		const b = battle('splash');
		const p = b.p1.active[0];
		for (let i = 0; i < 20; i++) {
			p.addVolatile('confusion');
			assert([5, 6].includes(p.volatiles.confusion.time));
			p.removeVolatile('confusion');
		}
		b.destroy();
	});
});
