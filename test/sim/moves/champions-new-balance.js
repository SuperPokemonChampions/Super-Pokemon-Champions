'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const {Dex, TeamValidator} = require('../../../dist/sim');
const dex = Dex.mod('champions');

describe('Champions balance and weather update', () => {
	function make(left = {}, right = {}) {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash'], ...left}, {species: 'Chansey', moves: ['splash']}],
			[{species: 'Mew', ability: 'Synchronize', moves: ['splash'], ...right}, {species: 'Chansey', moves: ['splash']}],
		]);
		b.makeChoices('team 12', 'team 12');
		return b;
	}
	it('updates the requested Pokémon stats without replacing other stats', () => {
		const changes = {
			articuno:{spa:115}, articunogalar:{spd:110,spe:105}, zapdos:{spd:110}, zapdosgalar:{spe:120},
			moltres:{spd:105}, moltresgalar:{spa:120}, dragonite:{def:75}, dragonitemega:{def:95}, raikou:{spe:135},
			entei:{def:95,spa:100}, suicune:{spa:100,spe:95}, tyranitar:{spa:75}, tyranitarmega:{spa:85,spd:110},
			salamence:{spa:100,spe:90}, salamencemega:{def:110}, metagross:{spd:70}, metagrossmega:{spd:90},
			regirock:{hp:100}, regice:{hp:100}, registeel:{hp:100}, garchomp:{spa:70,spd:75},
			garchompmega:{spa:110,spd:85}, garchompmegaz:{def:75,spd:75}, uxie:{spa:95}, mesprit:{spa:115,spd:115},
			azelf:{spe:135}, hydreigon:{def:80,spd:80}, cobalion:{atk:100,spa:100}, terrakion:{def:100,spd:100},
			virizion:{atk:100,spa:100}, tornadus:{atk:125,spa:135}, tornadustherian:{atk:110,spa:120},
			thundurus:{atk:125,spa:135}, thundurustherian:{spe:121}, landorus:{atk:135,spa:125}, landorustherian:{spa:125},
			goodra:{spe:60}, goodrahisui:{spd:140,spe:50}, kommoo:{def:115,spd:95}, tapukoko:{atk:125,spa:105},
			tapulele:{def:85,spd:125}, tapubulu:{def:125,spd:105}, tapufini:{spa:115}, dragapult:{def:65,spd:65},
			regieleki:{atk:110,spa:110}, regidrago:{atk:110,spa:110}, glastrier:{spe:50}, spectrier:{spe:150},
			enamorus:{spa:145,spd:90}, enamorustherian:{def:120,spa:145}, baxcalibur:{spd:76,spe:77},
			baxcaliburmega:{spd:91,spe:77}, wochien:{hp:105}, chienpao:{atk:140}, tinglu:{atk:120,def:135},
			chiyu:{spa:145,spe:110}, archaludon:{spd:55,spe:75},
		};
		for (const [id, updates] of Object.entries(changes)) {
			const species = dex.species.get(id);
			assert(species.exists, id);
			for (const [stat, value] of Object.entries(updates)) assert.equal(species.baseStats[stat], value, `${id} ${stat}`);
		}
		assert(Object.values(dex.species.get('zapdos').abilities).includes('Lightning Rod'));
		assert(Object.values(dex.species.get('dragapult').abilities).includes('Levitate'));
		const validator = TeamValidator.get('superchampionssingles6v6');
		for (const [species, ability] of [['Zapdos','Lightning Rod'], ['Dragapult','Levitate']]) {
			const problems = validator.validateSet({species, name:species, ability, moves:['protect'], level:50}, {}) || [];
			assert(!problems.some(p => /ability|levitate|lightning rod/i.test(p)), problems.join('\n'));
		}
	});
	for (const [weather, move, damage] of [['sandstorm', 'sandstorm', 12], ['hail', 'hail', 8], ['hail', 'snowscape', 8]]) {
		it(`${weather} damages by 1/${damage}, but not a Pokémon with ${move}`, () => {
			const b = make({moves:['splash', move]});
			const a = b.p1.active[0], foe = b.p2.active[0], hp = foe.hp;
			b.field.setWeather(weather, a);
			b.makeChoices('move 1', 'move 1');
			assert.equal(a.hp, a.maxhp);
			assert.equal(hp - foe.hp, Math.floor(foe.baseMaxhp / damage));
			b.destroy();
		});
	}
	it('applies Binding Band to Infestation', () => {
		const b = make({item:'Binding Band', moves:['infestation']});
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p2.active[0].volatiles.partiallytrapped.boundDivisor, 6);
		b.destroy();
	});
	it('Refresh heals 20% with 8 PP', () => {
		const b = make({moves:['refresh']}); const p = b.p1.active[0];
		p.hp = Math.floor(p.maxhp / 2); const before = p.hp;
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.hp - before, Math.floor(p.baseMaxhp / 5));
		assert.equal(p.moveSlots[0].maxpp, 8);
		b.destroy();
	});
	it('Haze describes and clears stat changes on all active Pokémon', () => {
		const haze = dex.moves.get('haze');
		assert.match(haze.desc, /stat changes of all active Pokémon/i);
		assert.match(haze.shortDesc, /stat changes/i);
		const b = make({moves:['haze']});
		b.p1.active[0].boosts.atk = 2;
		b.p2.active[0].boosts.def = -2;
		b.makeChoices('move 1', 'move 1');
		assert.equal(b.p1.active[0].boosts.atk, 0);
		assert.equal(b.p2.active[0].boosts.def, 0);
		b.destroy();
	});
	it('uses Confide before a faster Pokémon at the same normal priority', () => {
		assert.match(dex.moves.get('confide').shortDesc, /\+0\.5/);
		assert.equal(dex.moves.get('confide').priority, 0);
		const b = make({moves:['confide']}, {species:'Deoxys-Speed', moves:['splash']});
		const start = b.log.length;
		b.makeChoices('move 1', 'move 1');
		assert.match(b.log.slice(start).filter(line => line.startsWith('|move|'))[0], /p1a:.*Confide/);
		b.destroy();
	});
	it('uses Hail before a faster Pokémon at the same normal priority', () => {
		assert.match(dex.moves.get('hail').shortDesc, /\+0\.5/);
		assert.equal(dex.moves.get('hail').priority, 0);
		const b = make({moves:['hail']}, {species:'Deoxys-Speed', moves:['splash']});
		const start = b.log.length;
		b.makeChoices('move 1', 'move 1');
		assert.match(b.log.slice(start).filter(line => line.startsWith('|move|'))[0], /p1a:.*Hail/);
		b.destroy();
	});
	it('gives Low Kick 16 PP and a 10% flinch chance and allows Psychic Fangs on Zoroark', () => {
		const move = dex.moves.get('lowkick');
		assert.equal(move.pp, 16);
		assert.equal(move.secondary.chance, 10);
		assert.equal(move.secondary.volatileStatus, 'flinch');
		const validator = TeamValidator.get('superchampionssingles6v6');
		const problems = validator.validateSet({species:'Zoroark', name:'Zoroark', ability:'Illusion', moves:['Psychic Fangs'], level:50}, {}) || [];
		assert(!problems.some(problem => /psychic fangs/i.test(problem)), problems.join('\n'));
		const b = make({moves:['lowkick']});
		assert.equal(b.p1.active[0].moveSlots[0].maxpp, 16);
		b.destroy();
	});
	it('Focus Energy clears negative stages, raises accuracy and prioritizes the next move', () => {
		const b = make({moves:['focusenergy','splash']}, {species:'Deoxys-Speed', moves:['splash']});
		const p = b.p1.active[0]; b.boost({atk:-2, accuracy:-3, def:2}, p);
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.boosts.atk, 0); assert.equal(p.boosts.accuracy, 1); assert.equal(p.boosts.def, 2);
		assert(p.volatiles.focusenergy); assert(p.volatiles.focusenergynext);
		const start = b.log.length;
		b.makeChoices('move 2', 'move 1');
		const moves = b.log.slice(start).filter(line => line.startsWith('|move|'));
		assert.match(moves[0], /p1a:/); assert(!p.volatiles.focusenergynext);
		b.destroy();
	});
	it('reveals the specified items in either slot', () => {
		const b = make({item:'Choice Scarf', item2:'Standardite'});
		assert(b.log.some(line => line.includes('Choice Scarf') && line.includes('Standardite')), b.log.join('\n'));
		b.destroy();
	});
	it('reveals the selected items at team preview even on benched Pokémon', () => {
		const b = common.mod('champions').createBattle({formatid: 'superchampionssingles6v6'}, [
			[{species:'Mew', ability:'Synchronize', moves:['splash']}, {species:'Chansey', item:'Choice Scarf', item2:'Shine Powder', moves:['splash']}],
			[{species:'Mew', ability:'Synchronize', moves:['splash']}],
		]);
		assert(b.log.some(line => line.includes('Chansey') && line.includes('Choice Scarf') && line.includes('Shine Powder')), b.log.join('\n'));
		b.destroy();
	});
	it('updates fang powers and the requested abilities', () => {
		for (const id of ['firefang', 'icefang', 'thunderfang']) assert.equal(dex.moves.get(id).basePower, 70);
		assert.match(dex.moves.get('healblock').shortDesc, /\+0\.5/);
		const adaptability = dex.abilities.get('adaptability');
		assert.equal(adaptability.onModifySTAB.call({}, 1.5, {hasType: () => true}, null, {type:'Fire'}), 1.6);
		for (const [id, method, marker] of [['beadsofruin','onAnyModifySpD','ruinedSpD'], ['swordofruin','onAnyModifyDef','ruinedDef']]) {
			const holder = {hasAbility: () => true}, target = {hasAbility: () => false}, move = {};
			const value = dex.abilities.get(id)[method].call({effectState: {target:holder}, chainModify: x => x}, 100, target, null, move);
			assert.equal(value, 0.9); assert.equal(move[marker], holder);
		}
	});
	it('Combo Belt boosts only the 0 EV offense when the other has exactly 32', () => {
		const b = make({item:'Combo Belt', evs:{hp:0,atk:32,def:0,spa:0,spd:0,spe:0}});
		const p = b.p1.active[0]; const withBelt = p.getStat('spa');
		p.item = ''; const withoutBelt = p.getStat('spa');
		assert.equal(withBelt, Math.floor(withoutBelt * 1.3));
		b.destroy();
	});
});
