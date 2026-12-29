import { Dex } from '../../../sim/dex';
import { CHAMPIONS_SECOND_ITEMS } from '../../../sim/teams';

function championsStealItem(this: Battle, target: Pokemon, source: Pokemon, move: ActiveMove) {
	if (!source.hp || source.volatiles['gem']) return;
	const slots = target.removableItemSlots(source, (item, slot) => {
		if (source.itemInSlot(slot)) return false;
		return !!this.singleEvent('TakeItem', item, target.itemState, source, target, move, item);
	});
	if (!slots.length) return;
	const slot = this.sample(slots);
	const item = target.takeItem(source, slot);
	if (!item) return;
	const assign = () => source.setItem(item, target, move);
	if (!source.withItemSlot(slot, assign)) {
		target.withItemSlot(slot, () => target.setItem(item, source, move));
		return;
	}
	this.add('-enditem', target, item, '[silent]', `[from] move: ${move.name}`, `[of] ${source}`);
	this.add('-item', source, item, `[from] move: ${move.name}`, `[of] ${target}`);
}

function championsSwapItems(this: Battle, target: Pokemon, source: Pokemon, move: ActiveMove) {
	const mine = source.removableItemSlots();
	const theirs = target.removableItemSlots(source);
	const slots = ([1, 2] as const).filter(slot => {
		const myId = source.itemInSlot(slot);
		const theirId = target.itemInSlot(slot);
		if (!myId && !theirId) return false;
		if ((myId && !mine.includes(slot)) || (theirId && !theirs.includes(slot))) return false;
		const myItem = this.dex.items.getByID(myId);
		const theirItem = this.dex.items.getByID(theirId);
		return (!myId || !!this.singleEvent('TakeItem', myItem, source.itemState, target, source, move, myItem)) &&
			(!theirId || !!this.singleEvent('TakeItem', theirItem, target.itemState, source, target, move, theirItem));
	});
	if (!slots.length) return false;
	const slot = this.sample(slots);
	const mineTaken = source.takeItem(source, slot);
	const theirsTaken = target.takeItem(source, slot);
	const setSlot = (pokemon: Pokemon, item: Item | false | undefined, from: Pokemon) => {
		if (!item) return;
		const assign = () => pokemon.setItem(item, from, move);
		pokemon.withItemSlot(slot, assign);
		this.add('-item', pokemon, item, `[from] move: ${move.name}`);
	};
	this.add('-activate', source, `move: ${move.name}`, `[of] ${target}`);
	setSlot(source, theirsTaken, target);
	setSlot(target, mineTaken, source);
}

function championsEatBerry(this: Battle, target: Pokemon, source: Pokemon, move: ActiveMove) {
	if (!source.hp) return;
	const slots = target.removableItemSlots(source, item => !!item.isBerry);
	if (!slots.length) return;
	const item = target.takeItem(source, this.sample(slots));
	if (!item) return;
	this.add('-enditem', target, item.name, '[from] stealeat', `[move] ${move.name}`, `[of] ${source}`);
	if (this.singleEvent('Eat', item, this.initEffectState({id: item.id, target: source}), source, source, move)) {
		this.runEvent('EatItem', source, source, move, item);
	}
	if (item.onEat) source.ateBerry = true;
}

export const Moves: import('../../../sim/dex-moves').ModdedMoveDataTable = {
	firefang: { inherit: true, basePower: 70 },
	icefang: { inherit: true, basePower: 70 },
	thunderfang: { inherit: true, basePower: 70 },
	healblock: {
		inherit: true,
		desc: 'Prevents the target from healing for 5 turns. Goes before moves of the same priority.',
		shortDesc: 'Blocks healing for 5 turns; acts earlier within priority.',
	},
	focusenergy: {
		inherit: true, volatileStatus: undefined,
		onHit(pokemon) {
			pokemon.addVolatile('focusenergy');
			let cleared = false;
			for (const stat of Object.keys(pokemon.boosts) as BoostID[]) {
				if (pokemon.boosts[stat] < 0) { pokemon.boosts[stat] = 0; cleared = true; }
			}
			if (cleared) this.add('-clearnegativeboost', pokemon);
			this.boost({accuracy: 1}, pokemon);
			pokemon.addVolatile('focusenergynext');
		},
		desc: 'Raises critical-hit rate by 2 stages, removes negative stat changes, raises accuracy by 1 stage, and makes the next move act before moves of the same priority.',
		shortDesc: '+2 critical-hit rate; clears negative stages; +1 accuracy; next move acts earlier.',
	},
	thief: { inherit: true, onAfterHit: championsStealItem },
	covet: { inherit: true, onAfterHit: championsStealItem },
	trick: { inherit: true, onHit: championsSwapItems },
	switcheroo: { inherit: true, onHit: championsSwapItems },
	bugbite: { inherit: true, onHit: championsEatBerry },
	pluck: { inherit: true, onHit: championsEatBerry },
	poltergeist: {
		inherit: true,
		onTry(source, target) { return !!(target.item || target.item2); },
		onTryHit(target) {
			const ids = [target.item, target.item2].filter(Boolean);
			this.add('-activate', target, 'move: Poltergeist', this.dex.items.getByID(this.sample(ids)).name);
		},
	},
	fling: {
		inherit: true,
		onPrepareHit(target, source, move) {
			if (source.ignoringItem(true)) return false;
			const slots = source.removableItemSlots(source, item => !!item.fling);
			if (!slots.length) return false;
			const slot = this.sample(slots);
			const prepare = Dex.moves.get('fling').onPrepareHit!;
			if (typeof prepare !== 'function') return false;
			const run = () => prepare.call(this, target, source, move);
			const result = slot === 2 ? source.withSecondItem(run) : run();
			if (source.volatiles.fling) source.volatiles.fling.itemSlot = slot;
			return result;
		},
		condition: {
			onUpdate(pokemon) {
				const itemSlot = pokemon.volatiles.fling?.itemSlot;
				const update = Dex.moves.get('fling').condition!.onUpdate!;
				if (itemSlot === 2) pokemon.withSecondItem(() => update.call(this, pokemon));
				else update.call(this, pokemon);
			},
		},
	},
	naturalgift: {
		inherit: true,
		onModifyType(move, pokemon) {
			if (pokemon.ignoringItem()) return;
			const berry = pokemon.item2 ? this.dex.items.getByID(pokemon.item2) : pokemon.getItem();
			if (berry.naturalGift) move.type = berry.naturalGift.type;
		},
		onPrepareHit(target, pokemon, move) {
			if (pokemon.ignoringItem()) return false;
			const prepare = Dex.moves.get('naturalgift').onPrepareHit!;
			if (typeof prepare !== 'function') return false;
			const run = () => prepare.call(this, target, pokemon, move);
			return pokemon.item2 && this.dex.items.getByID(pokemon.item2).naturalGift ? pokemon.withSecondItem(run) : run();
		},
	},
	recycle: {
		inherit: true,
		onHit(pokemon, source, move) {
			if (!pokemon.lastItem) return false;
			const slot2 = CHAMPIONS_SECOND_ITEMS.has(pokemon.lastItem);
			if (slot2 ? pokemon.item2 : pokemon.item) return false;
			const item = pokemon.lastItem;
			pokemon.lastItem = '';
			this.add('-item', pokemon, this.dex.items.get(item), '[from] move: Recycle');
			const set = () => pokemon.setItem(item, source, move);
			if (slot2) pokemon.withSecondItem(set); else set();
		},
	},
	teatime: {
		inherit: true,
		onHitField(target, source, move) {
			const targets: Pokemon[] = [];
			for (const pokemon of this.getAllActive()) {
				if (this.runEvent('Invulnerability', pokemon, source, move) === false) {
					this.add('-miss', source, pokemon);
				} else if (this.runEvent('TryHit', pokemon, source, move) &&
					(pokemon.getItem().isBerry || this.dex.items.getByID(pokemon.item2).isBerry)) {
					targets.push(pokemon);
				}
			}
			this.add('-fieldactivate', 'move: Teatime');
			if (!targets.length) {
				this.add('-fail', source, 'move: Teatime');
				this.attrLastMove('[still]');
				return this.NOT_FAIL;
			}
			for (const pokemon of targets) {
				if (this.dex.items.getByID(pokemon.item2).isBerry) pokemon.withSecondItem(() => pokemon.eatItem(true));
				else pokemon.eatItem(true);
			}
		},
	},
	bestow: {
		inherit: true,
		onHit(target, source, move) {
			const slots = source.removableItemSlots(source, (item, slot) => {
				if (target.itemInSlot(slot)) return false;
				return !!this.singleEvent('TakeItem', item, source.itemState, target, source, move, item);
			});
			if (!slots.length) return false;
			const slot = this.sample(slots);
			const item = source.takeItem(source, slot);
			if (!item) return false;
			const assign = () => target.setItem(item, source, move);
			if (!target.withItemSlot(slot, assign)) {
				source.withItemSlot(slot, () => source.setItem(item, target, move));
				return false;
			}
			this.add('-item', target, item, '[from] move: Bestow', `[of] ${source}`);
		},
	},
	ancientpower: {
		inherit: true, secondary: undefined,
		onAfterMove(source) { if (source && this.randomChance(source.hasAbility('serenegrace') ? 20 : 10, 100)) this.boost({atk: 2, def: 2, spa: 2, spd: 2, spe: 2}, source); },
		desc: 'Has a 10% chance to raise the user’s Attack, Defense, Special Attack, Special Defense, and Speed by 2 stages, even if blocked or missed.',
		shortDesc: '10% chance to raise all stats by 2; can activate on a miss or block.',
	},
	ominouswind: {
		inherit: true, secondary: undefined,
		onAfterMove(source) { if (source && this.randomChance(source.hasAbility('serenegrace') ? 20 : 10, 100)) this.boost({atk: 2, def: 2, spa: 2, spd: 2, spe: 2}, source); },
		desc: 'Has a 10% chance to raise the user’s Attack, Defense, Special Attack, Special Defense, and Speed by 2 stages, even if blocked or missed.',
		shortDesc: '10% chance to raise all stats by 2; can activate on a miss or block.',
	},
	silverwind: {
		inherit: true, secondary: undefined,
		onAfterMove(source) { if (source && this.randomChance(source.hasAbility('serenegrace') ? 20 : 10, 100)) this.boost({atk: 2, def: 2, spa: 2, spd: 2, spe: 2}, source); },
		desc: 'Has a 10% chance to raise the user’s Attack, Defense, Special Attack, Special Defense, and Speed by 2 stages, even if blocked or missed.',
		shortDesc: '10% chance to raise all stats by 2; can activate on a miss or block.',
	},
	refresh: {
		inherit: true, pp: 8, noPPBoosts: true,
		onHit(pokemon) {
			const healed = this.heal(pokemon.baseMaxhp / 5);
			const cured = !['', 'slp', 'frz'].includes(pokemon.status) && pokemon.cureStatus();
			if (!healed && !cured) return false;
		},
		desc: 'Restores 20% of the user’s maximum HP and cures its burn, paralysis, or poison.',
		shortDesc: 'Restores 20% HP; cures burn, paralysis, or poison.',
	},
	submission: { inherit: true, basePower: 110 },
	stealthrock: {
		inherit: true,
		condition: {
			inherit: true,
			onSwitchIn(pokemon) {
				if (pokemon.hasItem('heavydutyboots')) return;
				const mod = this.clampIntRange(pokemon.runEffectiveness(this.dex.getActiveMove('stealthrock')), -2, 2);
				this.damage(pokemon.maxhp * [5, 7, 10, 12, 15][mod + 2] / 100);
			},
		},
		desc: 'Entry hazard: deals 5%, 7%, 10%, 12%, or 15% max HP based on Rock effectiveness.',
		shortDesc: 'Rock hazard: 5/7/10/12/15% HP by effectiveness.',
	},
	hiddenpower: {
		inherit: true, isNonstandard: null,
		onModifyType(move, source) { move.type = source.species.baseSpecies === 'Unown' ? '???' : source.hpType || 'Dark'; },
		onModifyMove(move, source, target) {
			move.category = source.getStat('atk', false, false, target, move) > source.getStat('spa', false, false, target, move) ? 'Physical' : 'Special';
			if (source.species.baseSpecies === 'Unown') { move.forceSTAB = true; move.ignoreImmunity = true; }
		},
		onEffectiveness(typeMod, target, type, move) {
			if (move.type === '???') return target && type === target.getTypes()[0] ? 1 : 0;
		},
		desc: 'Selected type is independent of IVs. Physical if Attack exceeds Special Attack. Unown: typeless, STAB, and always super effective.',
		shortDesc: 'Selected type; uses higher offense. Unown: typeless/STAB/SE.',
	},
	sheercold: {
		inherit: true, accuracy: 30,
		onModifyMove(move, source, target) {
			if (target && target.hp * 100 >= target.maxhp * 51) {
				delete move.ohko; move.category = 'Status'; move.status = 'frz' as ID;
			}
		},
		desc: '30% accurate. Freezes targets at 51% HP or more; otherwise a one-hit KO.',
		shortDesc: '30% accurate; freezes at 51%+ HP; OHKO below.',
	},
	horndrill: {
		inherit: true, accuracy: 30,
		onTryHit(target) { if (target.hp * 100 >= target.maxhp * 51) return false; },
		desc: '30% accurate. Fails against targets with 51% HP or more.',
		shortDesc: '30% accurate; OHKO only below 51% HP.',
	},
	guillotine: {
		inherit: true, accuracy: 30,
		onTryHit(target) { if (target.hp * 100 >= target.maxhp * 51) return false; },
		desc: '30% accurate. Fails against targets with 51% HP or more.',
		shortDesc: '30% accurate; OHKO only below 51% HP.',
	},
	fissure: {
		inherit: true, accuracy: 30,
		onTryHit(target) { if (target.hp * 100 >= target.maxhp * 51) return false; },
		desc: '30% accurate. Fails against targets with 51% HP or more.',
		shortDesc: '30% accurate; OHKO only below 51% HP.',
	},
	minimize: {
		inherit: true, priority: 0, boosts: { evasion: 4 },
		onTry(source) { if (source.boosts.evasion > 0) return false; },
		desc: 'Raises evasion by 4 stages. Fails with any positive evasion boost. Goes before moves of the same priority.',
		shortDesc: '+4 evasion; fails if already boosted; acts first in priority.',
	},
	return: {
		inherit: true, basePower: 92, pp: 8, noPPBoosts: true, basePowerCallback() { return 92; }, isNonstandard: null,
		desc: '92 power; 8 PP. Happiness does not affect its power.',
		shortDesc: '92 power; 8 PP; ignores happiness.',
	},
	seismictoss: {
		inherit: true, accuracy: 60, pp: 8, noPPBoosts: true, damage: undefined,
		damageCallback(source) {
			const damage = 2 * source.level;
			const move = this.activeMove;
			return move?.multihitType === 'parentalbond' && move.hit > 1 ? Math.max(1, Math.floor(damage / 4)) : damage;
		},
		desc: '60% accurate; 8 PP. Deals damage equal to twice the user level. No Guard does not affect this move.',
		shortDesc: 'Deals twice the user level. Not affected by No Guard.',
	},
	dragonrage: {
		inherit: true, accuracy: 95, pp: 8, noPPBoosts: true, damage: undefined,
		damageCallback(source) { return 2 * source.level; },
		onAfterMove(source) { this.damage(source.baseMaxhp / 2, source, source, this.effect); },
		desc: '95% accurate; 8 PP. Deals twice the user level in damage; user loses 50% max HP even on a miss or no damage.',
		shortDesc: '2x level damage; loses 50% HP even on miss.',
	},
	boomburst: {
		inherit: true, basePower: 120, onAfterHit: undefined, onAfterSubDamage: undefined,
		onAfterMove(source) {
			for (const pokemon of this.getAllActive()) if (pokemon.status === 'slp') pokemon.cureStatus();
			this.damage(source.baseMaxhp / 4, source, source, this.effect);
		},
		desc: '120 power. Wakes all active Pokemon and clears all hazards. User loses 25% max HP even on a miss or no damage.',
		shortDesc: 'Wakes all; clears hazards; loses 25% HP even on miss.',
	},
	steelwing: {
		inherit: true, accuracy: 95,
		desc: '95% accurate; 10% chance to raise Defense by 1.',
		shortDesc: '95% accurate; 10% chance to raise Defense by 1.',
	},
	bind: {
		inherit: true, basePower: 35, accuracy: 100, pp: 8, noPPBoosts: true,
		desc: '35 power; 100% accurate; 8 PP; traps the target for 4-5 turns.',
		shortDesc: '35 power; 100% accurate; 8 PP; traps the target for 4-5 turns.',
	},
	airslash: {
		inherit: true, basePower: 90, accuracy: 90, pp: 12, noPPBoosts: true,
		secondary: { chance: 20, volatileStatus: 'flinch' },
		desc: "Has a 20% chance to make the target flinch.",
		shortDesc: "20% chance to make the target flinch.",
	},
	outrage: { inherit: true, accuracy: 90 },
	aquaring: {
		inherit: true,
		target: 'adjacentAllyOrSelf',
		condition: {
			inherit: true,
			onSetStatus(status) { if (status.id === 'brn') return false; },
			onSourceModifyDamage(damage, source, target, move) { if (move.type === 'Fire') return this.chainModify(0.75); },
		},
	},
	bodyslam: {
		inherit: true, basePower: 0, pp: 12, noPPBoosts: true, secondary: undefined,
		basePowerCallback(source, target) {
			const ratio = source.getWeight() / target.getWeight();
			return ratio >= 5 ? 120 : ratio >= 4 ? 100 : ratio >= 3 ? 80 : ratio >= 2 ? 60 : 40;
		},
		onModifyMove(move, source, target) {
			if (target && source.getWeight() >= 3 * target.getWeight()) move.secondaries = [{ chance: 30, status: 'par' }];
		},
		desc: '12 PP. Heavy Slam weight-based power. Has a 30% paralysis chance only at 80, 100, or 120 power.',
		shortDesc: 'Weight-based power; 30% paralysis at 80+ power.',
	},
	ceaselessedge: {
		inherit: true, basePower: 75,
		desc: "75 base power. Sets one layer of Spikes on the opposing side after a hit.",
		shortDesc: "75 base power; sets Spikes after a hit.",
	},
	curse: {
		inherit: true,
		onTryHit(target, source, move) {
			if (!source.hasType('Ghost')) {
				delete move.volatileStatus;
				delete move.onHit;
				move.self = { boosts: { spe: -1, atk: 2, def: 1 } };
			} else if (move.volatileStatus && target.volatiles['curse']) {
				return false;
			}
		},
		desc: 'For non-Ghost users, raises Attack by 2, Defense by 1, and lowers Speed by 1. Ghost users lose half their maximum HP to curse the target. Goes before moves of the same priority.',
		shortDesc: 'Non-Ghost: +2 Atk, +1 Def, -1 Spe. Ghost: curses. Acts earlier.',
	},
	darkpulse: {
		inherit: true, secondary: { chance: 10, volatileStatus: 'flinch' },
		desc: "Has a 10% chance to make the target flinch.",
		shortDesc: "10% chance to make the target flinch.",
	},
	detect: {
		inherit: true,
		desc: "Dodges moves that can miss, including Protect-piercing moves. Always-hit moves can strike. In singles, dodging a contact move lets the user's move act first within its priority next turn.",
		shortDesc: "Dodges moves that can miss; in singles, dodging contact grants earlier action next turn.",
		condition: {
			inherit: true,
			onTryHit(target, source, move) {
				if (move.accuracy === true || move.alwaysHit) return;
				if (this.format.gameType === 'singles' && move.flags['contact']) {
					target.shouldPriority = true;
					target.addVolatile('championsguardpriority');
				}
				if (move.smartTarget) move.smartTarget = false;
				else this.add('-activate', target, 'move: Protect');
				const lockedmove = source.getVolatile('lockedmove');
				if (lockedmove && source.volatiles['lockedmove'].duration === 2) delete source.volatiles['lockedmove'];
				return this.NOT_FAIL;
			},
		},
	},
	destinybond: {
		inherit: true,
		pp: 1, noPPBoosts: true,
		desc: "If the user is knocked out by an opponent's move, that opponent also faints. Expires after an opponent acts. Goes before moves of the same priority.",
		shortDesc: "If knocked out by an opponent, that opponent also faints.",
	},
	disable: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	discharge: {
		inherit: true,
		secondary: { chance: 10, status: 'par' },
		desc: "Removes all entry hazards. Has a 10% chance to paralyze the target.",
		shortDesc: "Removes all entry hazards; 10% chance to paralyze.",
		onHit(target, source) {
			for (const side of [source.side, source.side.foe]) {
				for (const hazard of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge']) {
					if (side.removeSideCondition(hazard)) this.add('-sideend', side, this.dex.conditions.get(hazard).name);
				}
			}
		},
	},
	firespin: {
		inherit: true, accuracy: 100, pp: 8, noPPBoosts: true,
		flags: { protect: 1, mirror: 1, metronome: 1, defrost: 1 },
		desc: "Thaws the user. Goes before moves of the same priority.",
		shortDesc: "100% accurate; thaws the user.",
	},
	flamethrower: {
		inherit: true, secondary: undefined, flags: { protect: 1, mirror: 1, metronome: 1, defrost: 1 },
		desc: "Thaws the user. Has no burn effect.", shortDesc: "Thaws the user; no burn effect.",
	},
	armorcannon: {
		inherit: true, basePower: 110, self: undefined,
		onAfterMove(source) { if (source) this.boost({ def: -2, spd: -2 }, source, source, this.effect); },
		desc: '110 base power. Lowers the user’s Defense and Special Defense by 2 stages even if it misses or deals no damage.',
		shortDesc: '110 power; lowers the user’s Defense and Sp. Def by 2 even if it misses.',
	},
	blastburn: {
		inherit: true, accuracy: 90,
		onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if the move misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	bravebird: { inherit: true, basePower: 100, desc: '100 base power.', shortDesc: '100 base power.' },
	closecombat: {
		inherit: true, basePower: 100, self: undefined,
		onAfterMove(source) { if (source) this.boost({ def: -2, spd: -2 }, source, source, this.effect); },
		desc: '100 base power. Lowers the user’s Defense and Special Defense by 2 stages even if it misses or deals no damage.',
		shortDesc: '100 power; lowers the user’s Defense and Sp. Def by 2 even on a miss.',
	},
	doubleedge: { inherit: true, basePower: 100, desc: '100 base power.', shortDesc: '100 base power.' },
	dracometeor: {
		inherit: true, basePower: 110, target: 'allAdjacentFoes', self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -2 }, source, source, this.effect); },
		desc: '110 base power. Lowers the user’s Special Attack by 2 stages even if it misses or deals no damage. Hits all adjacent foes.',
		shortDesc: '110 power; hits all adjacent foes; lowers Sp. Atk by 2 even on a miss.',
	},
	eternabeam: {
		inherit: true, accuracy: 90, target: 'allAdjacentFoes',
		onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage. Hits all adjacent foes.',
		shortDesc: '90% accurate; hits all adjacent foes; user recharges after use, even on a miss.',
	},
	frenzyplant: {
		inherit: true, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	gigaimpact: {
		inherit: true, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	headcharge: { inherit: true, basePower: 100, desc: '100 base power.', shortDesc: '100 base power.' },
	hydrocannon: {
		inherit: true, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	hyperbeam: {
		inherit: true, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	leafstorm: {
		inherit: true, basePower: 110, self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -2 }, source, source, this.effect); },
		desc: '110 base power. Lowers the user’s Special Attack by 2 stages even if it misses or deals no damage.',
		shortDesc: '110 power; lowers the user’s Sp. Atk by 2 even on a miss.',
	},
	meteorassault: {
		inherit: true, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	rockwrecker: {
		inherit: true, basePower: 160, accuracy: 90, onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '160 base power, 90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '160 power, 90% accurate; user recharges after use, even on a miss.',
	},
	superpower: {
		inherit: true, basePower: 100, self: undefined,
		onAfterMove(source) { if (source) this.boost({ atk: -2, def: -2 }, source, source, this.effect); },
		desc: '100 base power. Lowers the user’s Attack and Defense by 2 stages even if it misses or deals no damage.',
		shortDesc: '100 power; lowers the user’s Attack and Defense by 2 even on a miss.',
	},
	toxic: { inherit: true, accuracy: 100, desc: '100% accurate.', shortDesc: '100% accurate.' },
	wavecrash: { inherit: true, basePower: 100, desc: '100 base power.', shortDesc: '100 base power.' },
	woodhammer: { inherit: true, basePower: 100, desc: '100 base power.', shortDesc: '100 base power.' },
	flareblitz: { inherit: true, basePower: 100, secondary: undefined, desc: '100 base power; no burn effect.', shortDesc: '100 base power; no burn effect.' },
	flipturn: { inherit: true, basePower: 50, pp: 8, noPPBoosts: true, desc: "50 base power; 8 PP.", shortDesc: "50 base power; 8 PP." },
	glare: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	gravity: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	guardswap: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	haze: { inherit: true, desc: "Resets the stat changes of all active Pokémon to zero.", shortDesc: "Resets all active Pokémon's stat changes." },
	heatwave: {
		inherit: true, accuracy: 95, secondary: undefined,
		desc: "Has 95% accuracy and no secondary effect.", shortDesc: "95% accurate; no secondary effect.",
	},
	overheat: {
		inherit: true, basePower: 110, self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -2 }, source, source, this.effect); },
		desc: 'Lowers the user’s Special Attack by 2 stages even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Sp. Atk by 2 even on a miss.',
	},
	hammerarm: {
		inherit: true, self: undefined,
		onAfterMove(source) { if (source) this.boost({ spe: -1 }, source, source, this.effect); },
		desc: 'Lowers the user’s Speed by 1 stage even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Speed by 1 even on a miss.',
	},
	headlongrush: {
		inherit: true, self: undefined,
		onAfterMove(source) { if (source) this.boost({ def: -2, spd: -2 }, source, source, this.effect); },
		desc: 'Lowers the user’s Defense and Special Defense by 2 stages even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Defense and Sp. Def by 2 even on a miss.',
	},
	icehammer: {
		inherit: true, self: undefined,
		onAfterMove(source) { if (source) this.boost({ spe: -1 }, source, source, this.effect); },
		desc: 'Lowers the user’s Speed by 1 stage even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Speed by 1 even on a miss.',
	},
	icebeam: { inherit: true, pp: 16, secondary: undefined, desc: "Has no secondary effect.", shortDesc: "No secondary effect." },
	imprison: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	instruct: {
		inherit: true,
		desc: "Repeats the target's last move immediately after it, but never before moves of higher priority.",
		shortDesc: "Repeats the target's last move immediately after it.",
		onHit(target, source) {
			if (!target.lastMove || target.volatiles['dynamax']) return false;
			const lastMove = target.lastMove;
			const moveSlot = target.getMoveData(lastMove.id);
			if (
				lastMove.flags['failinstruct'] || lastMove.isZ || lastMove.isMax || lastMove.flags['charge'] ||
				lastMove.flags['recharge'] || target.volatiles['beakblast'] || target.volatiles['focuspunch'] ||
				target.volatiles['shelltrap'] || (moveSlot && moveSlot.pp <= 0)
			) return false;
			this.add('-singleturn', target, 'move: Instruct', `[of] ${source}`);
			this.queue.insertChoice({
				choice: 'move', pokemon: target, moveid: lastMove.id,
				targetLoc: target.lastMoveTargetLoc!, subOrder: 1,
			});
		},
	},
	knockoff: {
		inherit: true, basePower: 65, basePowerCallback() { return 65; }, onBasePower: undefined,
		onAfterHit(target, source) {
			const item = target.takeItem(source);
			if (item) this.add('-enditem', target, item.name, '[from] move: Knock Off', `[of] ${source}`);
		},
	},
	lastrespects: {
		inherit: true,
		stallingMove: true,
		basePowerCallback(pokemon) { return 50 + 25 * pokemon.side.totalFainted; },
		onPrepareHit(target, source) {
			if (source.volatiles['lastrespects'] && !this.randomChance(1, 3)) return false;
		},
		onHit(target, source) { source.addVolatile('lastrespects'); },
		condition: {
			duration: 2,
			onRestart() { this.effectState.duration = 2; },
		},
		desc: 'Starts at 50 power and gains 25 power for each fainted ally. If Last Respects hit on the previous turn, it has only a 1 in 3 chance to succeed this turn.',
		shortDesc: 'Gains 25 power per fainted ally. Repeated use can fail.',
	},
	lastresort: {
		inherit: true, basePower: 120, accuracy: 90, pp: 5, noPPBoosts: true,
		desc: 'Can only be used after the user has used all its other moves at least once.',
		shortDesc: '120 power, 90% accurate; must use all other moves first.',
	},
	leaftornado: { inherit: true, basePower: 50, accuracy: 100 },
	magicroom: { inherit: true },
	lavaplume: {
		inherit: true,
		secondary: { chance: 10, status: 'brn' },
		onHit(target, source) {
			for (const side of [source.side, source.side.foe]) {
				for (const hazard of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge']) {
					if (side.removeSideCondition(hazard)) this.add('-sideend', side, this.dex.conditions.get(hazard).name);
				}
			}
		},
	},
	partingshot: {
		inherit: true,
		pp: 8,
		noPPBoosts: true,
		onHit(target, source, move) {
			const success = this.boost({ atk: -2, spa: -2 }, target, source);
			if (!success && !target.hasAbility('mirrorarmor')) delete move.selfSwitch;
		},
		desc: "Lowers the target's Attack and Special Attack by 2 stages, then the user switches out. Fails against Soundproof and is blocked by Protect, but bypasses Substitute.",
		shortDesc: "Lowers target's Atk and Sp. Atk by 2; user switches out.",
	},
	playrough: {
		inherit: true, secondary: { chance: 30, boosts: { atk: -2 } },
		desc: "Has a 30% chance to lower the target's Attack by 2 stages.",
		shortDesc: "30% chance to lower the target's Attack by 2 stages.",
	},
	populationbomb: {
		inherit: true, basePower: 10, accuracy: 85,
		desc: "10 base power; 85% accuracy.", shortDesc: "10 base power; 85% accuracy.",
	},
	psychup: {
		inherit: true,
		desc: "Copies the target's stat changes to the user and its active teammates. Goes before moves of the same priority.",
		shortDesc: "Copies stat changes to the user and active teammates.",
		onHit(target, source) {
			let i: BoostID;
			for (i in target.boosts) source.boosts[i] = target.boosts[i];
			for (const ally of source.side.activeTeam()) {
				if (!ally || ally === source) continue;
				for (i in target.boosts) ally.boosts[i] = target.boosts[i];
			}
			const volatilesToCopy = ['dragoncheer', 'focusenergy', 'gmaxchistrike', 'laserfocus'];
			for (const volatile of volatilesToCopy) source.removeVolatile(volatile);
			for (const volatile of volatilesToCopy) if (target.volatiles[volatile]) source.addVolatile(volatile);
		},
	},
	psychic: {
		inherit: true, secondary: { chance: 10, boosts: { spd: -1 } },
		desc: "Has a 10% chance to lower the target's Special Defense by 1 stage.",
		shortDesc: "10% chance to lower the target's Sp. Def by 1 stage.",
	},
	psychicterrain: { inherit: true },
	quash: { inherit: true, desc: "Goes before moves of the same priority.", shortDesc: "Goes before moves of the same priority." },
	raindance: { inherit: true },
	reflect: { inherit: true },
	safeguard: {
		inherit: true,
		desc: 'Protects the team from status conditions and reduces attack damage by 25% for 5 turns. Acts earlier within the same priority.',
		shortDesc: 'Protects from status; 25% less attack damage; acts earlier.',
		condition: {
			inherit: true,
			onSourceModifyDamage(damage, source, target, move) {
				if (move.category === 'Physical' || move.category === 'Special') return this.chainModify(0.75);
			},
		},
	},
	sandtomb: { inherit: true, accuracy: 100, pp: 8, noPPBoosts: true, },
	scald: { inherit: true, basePower: 70 },
	shellsidearm: { inherit: true, secondary: { chance: 10, status: 'psn' } },
	sludgebomb: { inherit: true, secondary: { chance: 10, status: 'psn' } },
	sludgewave: {
		inherit: true,
		secondary: undefined,
		desc: "Clears all entry hazards from both sides. Has no chance to poison.",
		shortDesc: "Clears entry hazards; no poison chance.",
		onHit(target, source) {
			for (const side of [source.side, source.side.foe]) {
				for (const hazard of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge']) {
					if (side.removeSideCondition(hazard)) this.add('-sideend', side, this.dex.conditions.get(hazard).name);
				}
			}
		},
	},
	skillswap: { inherit: true },
	speedswap: { inherit: true },
	spite: { inherit: true },
	stockpile: {
		inherit: true,
		condition: {
			inherit: true,
			onRestart(target) {
				if (this.effectState.layers >= 3) return false;
				this.effectState.layers++;
				this.add('-start', target, 'stockpile' + this.effectState.layers);
				const curDef = target.boosts.def;
				const curSpD = target.boosts.spd;
				this.boost({ def: 2, spd: 2 }, target, target);
				if (curDef !== target.boosts.def) this.effectState.def--;
				if (curSpD !== target.boosts.spd) this.effectState.spd--;
			},
		},
	},
	stoneaxe: { inherit: true, basePower: 75 },
	supercellslam: {
		inherit: true,
		desc: "If this move fails, the user loses 25% of its maximum HP as crash damage.",
		shortDesc: "User loses 25% of its max HP if this move fails.",
		onMoveFail(target, source) {
			this.damage(source.baseMaxhp / 4, source, source, this.dex.moves.get('supercellslam') as ActiveMove);
		},
	},
	thunderbolt: {
		inherit: true,
		secondary: undefined,
		desc: "Has no paralysis effect.",
		shortDesc: "No paralysis effect.",
	},
	torment: { inherit: true },
	triplearrows: { inherit: true, accuracy: 85, secondaries: [{ chance: 50, boosts: { def: -1 } }, { chance: 10, volatileStatus: 'flinch' }] },
	uturn: { inherit: true, basePower: 50, pp: 8, noPPBoosts: true, },
	voltswitch: { inherit: true, basePower: 50, pp: 8, noPPBoosts: true, },
	waterfall: { inherit: true, secondary: { chance: 10, volatileStatus: 'flinch' } },
	whirlpool: { inherit: true, accuracy: 100 },
	wrap: { inherit: true, accuracy: 100, pp: 12, noPPBoosts: true, },
	absorb: {
		inherit: true,
		isNonstandard: "Past",
	},
	acid: {
		inherit: true,
		isNonstandard: "Past",
	},
	aeroblast: {
		inherit: true,
		isNonstandard: "Past",
	},
	anchorshot: {
		inherit: true,
		basePower: 90,
	},
	appleacid: {
		inherit: true,
		basePower: 90,
	},
	armthrust: {
		inherit: true,
		isNonstandard: "Past",
	},
	astonish: {
		inherit: true,
		isNonstandard: "Past",
	},
	astralbarrage: {
		inherit: true,
		basePower: 110,
		isNonstandard: "Past",
	},
	attackorder: {
		inherit: true,
		isNonstandard: "Past",
	},
	aurorabeam: {
		inherit: true,
		isNonstandard: "Past",
	},
	banefulbunker: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	barbbarrage: {
		inherit: true,
		isNonstandard: "Past",
	},
	beakblast: {
		inherit: true,
		basePower: 120,
		pp: 5, noPPBoosts: true,
	},
	belch: {
		inherit: true,
		onDisableMove: undefined, // no inherit
		desc: "Fails unless the user has eaten a Berry, either by eating one that was held, stealing and eating one off another Pokemon with Bug Bite or Pluck, or eating one that was thrown at it with Fling. Once the condition is met, this move can be selected and used for the rest of the battle even if the user gains or uses another item or switches out. Consuming a Berry with Natural Gift does not count for the purposes of eating one.",
		shortDesc: "Fails unless the user has eaten a Berry.",
	},
	behemothbash: {
		inherit: true,
		isNonstandard: "Past",
	},
	behemothblade: {
		inherit: true,
		isNonstandard: "Past",
	},
	blazingtorque: {
		inherit: true,
		isNonstandard: "Past",
	},
	bleakwindstorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	bloodmoon: {
		inherit: true, basePower: 120, isNonstandard: null,
		onAfterMove(source) { this.damage(source.baseMaxhp / 4, source, source, this.effect); },
		desc: '120 power. Cannot be used twice in a row. User loses 25% max HP even on a miss or no damage.',
		shortDesc: '120 power; no consecutive use; loses 25% HP even on miss.',
	},
	blueflare: {
		inherit: true,
		isNonstandard: "Past",
	},
	boltbeak: {
		inherit: true,
		basePower: 80,
	},
	boltstrike: {
		inherit: true,
		isNonstandard: "Past",
	},
	bonerush: {
		inherit: true,
		basePower: 30,
	},
	branchpoke: {
		inherit: true,
		isNonstandard: "Past",
	},
	brine: {
		inherit: true,
		isNonstandard: "Past",
	},
	bubblebeam: {
		inherit: true,
		isNonstandard: "Past",
	},
	burningbulwark: {
		inherit: true,
		isNonstandard: "Past",
	},
	burnup: {
		inherit: true,
		isNonstandard: null,
	},
	celebrate: {
		inherit: true,
		isNonstandard: "Past",
	},
	chloroblast: {
		inherit: true,
		isNonstandard: "Past",
	},
	clangoroussoul: {
		inherit: true,
		accuracy: true,
	},
	collisioncourse: {
		inherit: true,
		isNonstandard: null,
		basePower: 100,
		desc: 'Deals 5% more damage when super effective.',
		shortDesc: 'Deals 5% more damage when super effective.',
		onBasePower(basePower, attacker, defender, move) {
			if (defender.runEffectiveness(move) > 0) return this.chainModify(1.05);
		},
	},
	combattorque: {
		inherit: true,
		isNonstandard: "Past",
	},
	confide: {
		inherit: true,
		isNonstandard: "Past",
	},
	lowkick: {
		inherit: true, pp: 16, noPPBoosts: true,
		secondary: { chance: 10, volatileStatus: 'flinch' },
		desc: "Power depends on the target's weight. Has a 10% chance to make the target flinch.",
		shortDesc: "Power depends on target's weight. 10% flinch chance.",
	},
	confusion: {
		inherit: true,
		isNonstandard: "Past",
	},
	conversion: {
		inherit: true,
		isNonstandard: "Past",
	},
	conversion2: {
		inherit: true,
		isNonstandard: "Past",
	},
	corrosivegas: {
		inherit: true,
		isNonstandard: null,
	},
	courtchange: {
		inherit: true,
		isNonstandard: "Past",
	},
	crabhammer: {
		inherit: true,
		accuracy: 95,
	},
	crushclaw: {
		inherit: true,
		flags: { contact: 1, protect: 1, mirror: 1, metronome: 1, slicing: 1 },
	},
	crushgrip: {
		inherit: true,
		isNonstandard: "Past",
	},
	cut: {
		inherit: true,
		isNonstandard: "Past",
	},
	darkvoid: {
		inherit: true,
		isNonstandard: "Past",
	},
	defendorder: {
		inherit: true,
		isNonstandard: "Past",
	},
	defensecurl: {
		inherit: true,
		isNonstandard: "Past",
	},
	diamondstorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	direclaw: {
		inherit: true,
		basePower: 70,
		flags: { contact: 1, protect: 1, mirror: 1, metronome: 1, slicing: 1 },
		secondary: {
			chance: 30,
			onHit(target, source) {
				const status = this.sample(['psn', 'par', 'drowsy']);
				// This seems to only happen with Dire Claw
				if (target.status) {
					if (target.status === status) {
						this.add('-fail', target, status);
					} else {
						this.add('-fail', target);
					}
					return;
				}
				if (status === 'drowsy') target.addVolatile('drowsy', source);
				else target.trySetStatus(status, source);
			},
		},
		desc: "Has a 30% chance to make the target drowsy, poison it, or paralyze it.",
		shortDesc: "30% chance to make the target drowsy, poison, or paralyze it.",
	},
	disarmingvoice: {
		inherit: true,
		isNonstandard: "Past",
	},
	doodle: {
		inherit: true,
		isNonstandard: "Past",
	},
	doomdesire: {
		inherit: true,
		isNonstandard: "Past",
	},
	doublekick: {
		inherit: true,
		isNonstandard: "Past",
	},
	doubleshock: {
		inherit: true,
		isNonstandard: "Custom",
	},
	dragonascent: {
		inherit: true,
		isNonstandard: "Past",
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ def: -1, spd: -1 }, source, source, this.effect); },
		desc: 'Lowers the user’s Defense and Special Defense by 1 stage even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Defense and Sp. Def by 1 even on a miss.',
	},
	dragonbreath: {
		inherit: true,
		isNonstandard: "Past",
	},
	dragoncheer: {
		inherit: true,
		flags: { bypasssub: 1, allyanim: 1, metronome: 1, sound: 1 },
	},
	dragonclaw: {
		inherit: true,
		flags: { contact: 1, protect: 1, mirror: 1, metronome: 1, slicing: 1 },
	},
	dragonenergy: {
		inherit: true,
		isNonstandard: "Past",
	},
	dragonhammer: {
		inherit: true,
		basePower: 100,
		isNonstandard: "Past",
	},
	dreameater: {
		inherit: true,
		isNonstandard: "Past",
	},
	drumbeating: {
		inherit: true,
		isNonstandard: "Past",
	},
	dynamaxcannon: {
		inherit: true,
		isNonstandard: "Past",
	},
	echoedvoice: {
		inherit: true,
		isNonstandard: "Past",
	},
	electrify: {
		inherit: true,
		isNonstandard: null,
	},
	electrodrift: {
		inherit: true,
		isNonstandard: null,
		basePower: 100,
		desc: 'Deals 5% more damage when super effective.',
		shortDesc: 'Deals 5% more damage when super effective.',
		onBasePower(basePower, attacker, defender, move) {
			if (defender.runEffectiveness(move) > 0) return this.chainModify(1.05);
		},
	},
	ember: {
		inherit: true,
		isNonstandard: "Past",
	},
	encore: {
		inherit: true,
		desc: "Goes before moves of the same priority.",
		shortDesc: "Goes before moves of the same priority.",
		condition: {
			inherit: true,
			onStart(target) {
				let move: Move | ActiveMove | null = target.lastMove;
				if (!move || target.volatiles['dynamax']) return false;

				// Encore only works on Max Moves if the base move is not itself a Max Move
				if (move.isMax && move.baseMove) move = this.dex.moves.get(move.baseMove);
				const moveSlot = target.getMoveData(move.id);
				if (move.isZ || move.isMax || move.flags['failencore'] || !moveSlot || moveSlot.pp <= 0) {
					// it failed
					return false;
				}
				this.effectState.move = move.id;
				this.add('-start', target, 'Encore');
				const action = this.queue.willMove(target);
				if (!action) {
					this.effectState.duration!++;
					// TODO: this is a quick fix, check if move priority is changed when Mental Herb cures Encore
				} else if (action.moveid !== move.id && !target.hasItem('mentalherb')) {
					const priority = action.priority -
						this.dex.moves.get(action.moveid).priority +
						this.dex.moves.get(move.id).priority;
					this.queue.changeAction(target, {
						choice: 'move',
						// target: undefined,
						// targetLoc: undefined,
						moveid: move.id,
						order: action.order,
					});
					this.queue.willMove(target)!.priority = priority;
				}
			},
		},
	},
	esperwing: {
		inherit: true,
		isNonstandard: "Past",
	},
	fairywind: {
		inherit: true,
		isNonstandard: "Past",
	},
	fakeout: {
		inherit: true,
		onTry(source) {
			if (source.activeMoveActions > 1) {
				this.hint('Fake Out only works on your first turn out.');
				return false;
			}
		},
		onDisableMove(pokemon) {
			if (pokemon.activeMoveActions) {
				pokemon.disableMove('fakeout');
			}
		},
		desc: "Has a 50% chance to make the target flinch. This move can only be used on the user's first turn on the field.",
		shortDesc: "50% flinch; first turn on the field only.",
	},
	falsesurrender: {
		inherit: true,
		isNonstandard: "Past",
	},
	falseswipe: {
		inherit: true,
		isNonstandard: "Past",
	},
	fierywrath: {
		inherit: true,
		isNonstandard: "Past",
	},
	filletaway: {
		inherit: true,
		isNonstandard: "Past",
	},
	firelash: {
		inherit: true,
		basePower: 90,
	},
	firepledge: {
		inherit: true,
		isNonstandard: "Past",
	},
	firstimpression: {
		inherit: true,
		basePower: 100,
		onDisableMove(pokemon) {
			if (pokemon.activeMoveActions) {
				pokemon.disableMove('firstimpression');
			}
		},
		desc: "This move cannot be selected unless it is the user's first turn on the field.",
	},
	fishiousrend: {
		inherit: true,
		basePower: 80,
	},
	flamewheel: {
		inherit: true,
		isNonstandard: "Past",
	},
	fleurcannon: {
		inherit: true, isNonstandard: null, basePower: 120, self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -2 }, source, source, this.effect); },
		desc: '120 base power. Lowers the user’s Special Attack by 2 stages even if it misses or deals no damage.',
		shortDesc: '120 power; lowers the user’s Sp. Atk by 2 even on a miss.',
	},
	floralhealing: {
		inherit: true,
		isNonstandard: "Past",
	},
	forcepalm: {
		inherit: true,
		isNonstandard: "Past",
	},
	freezedry: {
		inherit: true,
		secondary: undefined, // no inherit
		desc: "This move's type effectiveness against Water is changed to be super effective no matter what this move's type is.",
		shortDesc: "Super effective on Water.",
	},
	freezeshock: {
		inherit: true,
		isNonstandard: "Past",
	},
	freezingglare: {
		inherit: true,
		isNonstandard: "Past",
	},
	furyattack: {
		inherit: true,
		isNonstandard: "Past",
	},
	furycutter: {
		inherit: true,
		isNonstandard: "Past",
	},
	furyswipes: {
		inherit: true,
		isNonstandard: "Past",
	},
	fusionbolt: {
		inherit: true,
		isNonstandard: "Past",
	},
	fusionflare: {
		inherit: true,
		isNonstandard: "Past",
	},
	geargrind: {
		inherit: true,
		accuracy: 90,
		basePower: 60,
	},
	glaciallance: {
		inherit: true,
		isNonstandard: "Past",
	},
	glaciate: {
		inherit: true,
		isNonstandard: "Past",
	},
	glaiverush: {
		inherit: true,
		isNonstandard: "Past",
	},
	grasspledge: {
		inherit: true,
		isNonstandard: "Past",
	},
	gravapple: {
		inherit: true,
		basePower: 90,
	},
	growl: {
		inherit: true,
		isNonstandard: "Past",
	},
	growth: {
		inherit: true,
		type: "Grass",
	},
	gust: {
		inherit: true,
		isNonstandard: "Past",
		accuracy: true,
		onHit(target) { target.clearBoosts(); this.add('-clearboost', target); },
		desc: 'Cannot miss. Resets the target’s stat changes. Acts earlier within its priority.',
		shortDesc: 'Cannot miss; resets target’s stat changes; acts earlier.',
	},
	happyhour: {
		inherit: true,
		isNonstandard: "Past",
	},
	harden: {
		inherit: true,
		isNonstandard: "Past",
	},
	headbutt: {
		inherit: true,
		isNonstandard: "Past",
	},
	heartswap: {
		inherit: true,
		isNonstandard: "Past",
	},
	holdback: {
		inherit: true,
		isNonstandard: "Past",
	},
	holdhands: {
		inherit: true,
		isNonstandard: "Past",
	},
	honeclaws: {
		inherit: true,
		isNonstandard: "Past",
	},
	hornattack: {
		inherit: true,
		isNonstandard: "Past",
	},
	howl: {
		inherit: true,
		priority: 0,
		flags: { snatch: 1, sound: 1, bypasssub: 1, metronome: 1 },
		boosts: {atk: 2},
		onHit(target) { target.addVolatile('howlcrit'); },
		desc: 'Raises Attack by 2 stages and critical-hit rate by 1 stage. Goes before moves of the same priority.',
		shortDesc: '+2 Attack and +1 critical-hit rate; acts earlier.',
	},
	hydrosteam: {
		inherit: true,
		isNonstandard: "Past",
	},
	hyperdrill: {
		inherit: true,
		basePower: 120,
		isNonstandard: "Past",
	},
	hyperspacefury: {
		inherit: true,
		isNonstandard: "Past",
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ def: -1 }, source, source, this.effect); },
		desc: 'Lowers the user’s Defense by 1 stage even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Defense by 1 even on a miss.',
	},
	hyperspacehole: {
		inherit: true,
		isNonstandard: "Past",
	},
	iceburn: {
		inherit: true,
		isNonstandard: "Past",
	},
	incinerate: {
		inherit: true,
		isNonstandard: "Past",
		onHit(target, source) {
			const slots = target.removableItemSlots(source, item => !!(item.isBerry || item.isGem));
			if (!slots.length) return;
			const item = target.takeItem(source, this.sample(slots));
			if (item) this.add('-enditem', target, item.name, '[from] move: Incinerate');
		},
	},
	infernalparade: {
		inherit: true,
		basePower: 65,
	},
	ironhead: {
		inherit: true,
		secondary: {
			chance: 10,
			volatileStatus: 'flinch',
		},
		desc: "Has a 10% chance to make the target flinch.",
		shortDesc: "10% chance to make the target flinch.",
	},
	ivycudgel: {
		inherit: true,
		isNonstandard: "Past",
	},
	jawlock: {
		inherit: true,
		isNonstandard: "Past",
	},
	judgment: {
		inherit: true,
		isNonstandard: "Past",
	},
	junglehealing: {
		inherit: true,
		isNonstandard: "Past",
	},
	kingsshield: {
		inherit: true,
		isNonstandard: null,
		pp: 5, noPPBoosts: true,
	},
	leafage: {
		inherit: true,
		isNonstandard: "Past",
	},
	leer: {
		inherit: true,
		isNonstandard: "Past",
	},
	lick: {
		inherit: true,
		isNonstandard: "Past",
	},
	lightofruin: {
		inherit: true,
		isNonstandard: null,
	},
	lunarblessing: {
		inherit: true,
		isNonstandard: "Past",
	},
	lunardance: {
		inherit: true,
		isNonstandard: "Past",
	},
	lusterpurge: {
		inherit: true,
		isNonstandard: "Past",
	},
	magicalleaf: {
		inherit: true,
		isNonstandard: "Past",
	},
	magicaltorque: {
		inherit: true,
		isNonstandard: "Past",
	},
	magmastorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	makeitrain: {
		inherit: true,
		accuracy: 100,
		isNonstandard: null,
		basePower: 110,
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -1 }, source, source, this.effect); },
		desc: '110 base power. Lowers the user’s Special Attack by 1 stage even if it misses or deals no damage.',
		shortDesc: '110 power; lowers the user’s Sp. Atk by 1 even on a miss.',
	},
	malignantchain: {
		inherit: true,
		isNonstandard: "Past",
	},
	megadrain: {
		inherit: true,
		isNonstandard: "Past",
	},
	megapunch: {
		inherit: true,
		isNonstandard: "Past",
	},
	metalclaw: {
		inherit: true, basePower: 90, pp: 16, noPPBoosts: true, isNonstandard: null,
		flags: { contact: 1, protect: 1, mirror: 1, metronome: 1, slicing: 1 },
		desc: '90 power; 16 PP; 10% chance to raise Attack by 1.',
		shortDesc: '90 power; 16 PP; 10% chance to raise Attack by 1.',
	},
	metronome: {
		inherit: true,
		isNonstandard: "Past",
	},
	mightycleave: {
		inherit: true,
		isNonstandard: "Past",
	},
	mimic: {
		inherit: true,
		isNonstandard: "Past",
	},
	mist: {
		inherit: true,
		isNonstandard: "Past",
		condition: {
			inherit: true,
			onModifyAccuracy(accuracy, target, source, move) {
				if (source && target !== source && typeof accuracy === 'number') return accuracy * 0.75;
			},
		},
		desc: 'Protects the team from stat drops and reduces incoming move accuracy by 25% for 5 turns. Acts earlier within the same priority.',
		shortDesc: 'Blocks stat drops; 25% evasion; acts earlier.',
	},
	mistball: {
		inherit: true,
		isNonstandard: "Past",
	},
	moonblast: {
		inherit: true,
		secondary: {
			chance: 10,
			boosts: {
				spa: -1,
			},
		},
		desc: "Has a 10% chance to lower the target's Special Attack by 1 stage.",
		shortDesc: "10% chance to lower the target's Sp. Atk by 1.",
	},
	moongeistbeam: {
		inherit: true,
		isNonstandard: "Past",
	},
	mountaingale: {
		inherit: true,
		accuracy: 80,
		pp: 8, noPPBoosts: true,
		basePower: 120,
	},
	mysticalpower: {
		inherit: true,
		isNonstandard: "Past",
	},
	nightdaze: {
		inherit: true,
		basePower: 95,
		accuracy: 95,
		pp: 8, noPPBoosts: true,
		secondary: { chance: 30, boosts: { accuracy: -1 } },
		desc: "Has a 30% chance to lower the target's accuracy by 1 stage.",
		shortDesc: "95% accurate; 30% chance to lower accuracy.",
	},
	nightslash: {
		inherit: true,
		pp: 20, noPPBoosts: true,
	},
	nihillight: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	noretreat: {
		inherit: true,
		isNonstandard: "Past",
	},
	noxioustorque: {
		inherit: true,
		isNonstandard: "Past",
	},
	obstruct: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	orderup: {
		inherit: true,
		isNonstandard: "Past",
	},
	originpulse: {
		inherit: true,
		isNonstandard: "Past",
	},
	overdrive: {
		inherit: true,
		isNonstandard: "Past",
	},
	payday: {
		inherit: true,
		isNonstandard: "Past",
	},
	peck: {
		inherit: true,
		isNonstandard: "Past",
	},
	photongeyser: {
		inherit: true,
		isNonstandard: "Past",
	},
	playnice: {
		inherit: true,
		isNonstandard: "Past",
	},
	poisongas: {
		inherit: true,
		isNonstandard: "Past",
	},
	poisonsting: {
		inherit: true,
		isNonstandard: "Past",
	},
	poisontail: {
		inherit: true,
		isNonstandard: "Past",
	},
	powdersnow: {
		inherit: true,
		isNonstandard: "Past",
	},
	powershift: {
		inherit: true,
		isNonstandard: null,
	},
	precipiceblades: {
		inherit: true,
		isNonstandard: "Past",
	},
	present: {
		inherit: true,
		isNonstandard: "Past",
	},
	prismaticlaser: {
		inherit: true,
		isNonstandard: null,
		accuracy: 90,
		flags: { recharge: 1, protect: 1, mirror: 1, metronome: 1 },
		onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	protect: {
		inherit: true,
		pp: 5, noPPBoosts: true,
		condition: {
			inherit: true,
			onTryHit(target, source, move) {
				if (this.checkMoveBypassesProtect(move, source, target)) return;
				if (this.format.gameType === 'singles' && move.flags['contact']) {
					target.shouldPriority = true;
					target.addVolatile('championsguardpriority');
				}
				if (move.smartTarget) move.smartTarget = false;
				else this.add('-activate', target, 'move: Protect');
				const locked = source.getVolatile('lockedmove');
				if (locked && source.volatiles['lockedmove'].duration === 2) delete source.volatiles['lockedmove'];
				return this.NOT_FAIL;
			},
		},
		desc: 'Protects the user this turn. In singles, blocking a contact move makes the user act first among moves of the same priority next turn.',
		shortDesc: 'Protects. In singles, blocked contact grants earlier action next turn.',
	},
	psybeam: {
		inherit: true,
		isNonstandard: "Past",
	},
	psyblade: {
		inherit: true,
		isNonstandard: "Past",
	},
	psychoboost: {
		inherit: true,
		isNonstandard: null,
		basePower: 120,
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ spa: -2 }, source, source, this.effect); },
		desc: '120 base power. Lowers the user’s Special Attack by 2 stages even if it misses or deals no damage.',
		shortDesc: '120 power; lowers the user’s Sp. Atk by 2 even on a miss.',
	},
	psyshieldbash: {
		inherit: true,
		basePower: 90,
	},
	psystrike: {
		inherit: true,
		isNonstandard: "Past",
	},
	purify: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	pyroball: {
		inherit: true,
		accuracy: 80,
		isNonstandard: "Past",
		desc: "Has 80% accuracy.",
		shortDesc: "80% accurate.",
	},
	ragefist: {
		inherit: true,
		isNonstandard: "Past",
	},
	razorleaf: {
		inherit: true,
		isNonstandard: "Past",
	},
	relicsong: {
		inherit: true,
		isNonstandard: "Past",
	},
	retaliate: {
		inherit: true,
		isNonstandard: "Past",
	},
	revelationdance: {
		inherit: true,
		basePower: 100,
		isNonstandard: "Past",
	},
	revivalblessing: {
		inherit: true,
		pp: 1, noPPBoosts: true,
		isNonstandard: "Custom",
		desc: "Revives a fainted teammate with 50% HP. The user loses 50% of its max HP.",
		shortDesc: "Revives an ally; the user loses 50% max HP.",
		onHit(source) {
			this.damage(source.baseMaxhp / 2, source, source, this.dex.moves.get('revivalblessing') as ActiveMove);
		},
	},
	roaroftime: {
		inherit: true,
		isNonstandard: null,
		accuracy: 90,
		onAfterMove(source) { if (source) source.addVolatile('mustrecharge'); },
		desc: '90% accurate. The user must recharge after use, even if it misses or deals no damage.',
		shortDesc: '90% accurate; user recharges after use, even on a miss.',
	},
	rocksmash: {
		inherit: true,
		isNonstandard: "Past",
	},
	rockthrow: {
		inherit: true,
		isNonstandard: "Past",
	},
	rollout: {
		inherit: true,
		isNonstandard: "Past",
	},
	ruination: {
		inherit: true,
		isNonstandard: "Past",
	},
	sacredfire: {
		inherit: true,
		isNonstandard: "Past",
	},
	saltcure: {
		inherit: true,
		condition: {
			inherit: true,
			onResidual(pokemon) {
				this.damage(pokemon.baseMaxhp / (pokemon.hasType(['Water', 'Steel']) ? 8 : 16));
			},
		},
		desc: "Causes damage to the target equal to 1/16 of its maximum HP (1/8 if the target is Steel or Water type), rounded down, at the end of each turn during effect. This effect ends when the target is no longer active.",
		shortDesc: "Deals 1/16 max HP each turn; 1/8 on Steel, Water.",
	},
	sandattack: {
		inherit: true,
		isNonstandard: "Past",
	},
	sandsearstorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	sandstorm: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	scratch: {
		inherit: true,
		isNonstandard: "Past",
	},
	secretsword: {
		inherit: true,
		isNonstandard: "Past",
	},
	seedflare: {
		inherit: true,
		isNonstandard: "Past",
	},
	shadowclaw: {
		inherit: true,
		flags: { contact: 1, protect: 1, mirror: 1, metronome: 1, slicing: 1 },
	},
	shadowforce: {
		inherit: true,
		isNonstandard: "Past",
	},
	shelltrap: {
		inherit: true,
		pp: 10, noPPBoosts: true,
	},
	shiftgear: {
		inherit: true,
		isNonstandard: "Past",
	},
	shockwave: {
		inherit: true,
		isNonstandard: "Past",
	},
	shoreup: {
		inherit: true,
		isNonstandard: "Past",
	},
	silktrap: {
		inherit: true,
		isNonstandard: "Past",
	},
	sketch: {
		inherit: true,
		isNonstandard: "Past",
	},
	slam: {
		inherit: true,
		isNonstandard: "Past",
	},
	slash: {
		inherit: true,
		isNonstandard: "Past",
	},
	sludge: {
		inherit: true,
		isNonstandard: "Past",
	},
	smog: {
		inherit: true,
		isNonstandard: "Past",
	},
	smokescreen: {
		inherit: true,
		isNonstandard: "Past",
	},
	snaptrap: {
		inherit: true,
		isNonstandard: null,
		type: "Steel",
	},
	snipeshot: {
		inherit: true,
		basePower: 85,
		isNonstandard: "Past",
	},
	snowscape: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	spacialrend: {
		inherit: true,
		isNonstandard: "Past",
	},
	spark: {
		inherit: true,
		isNonstandard: "Past",
	},
	spikyshield: {
		inherit: true,
		pp: 5, noPPBoosts: true,
	},
	spinout: {
		inherit: true,
		isNonstandard: "Past",
		pp: 10, noPPBoosts: true,
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ spe: -2 }, source, source, this.effect); },
		desc: 'Lowers the user’s Speed by 2 stages even if it misses or deals no damage.',
		shortDesc: 'Lowers the user’s Speed by 2 even on a miss.',
	},
	spiritbreak: {
		inherit: true,
		isNonstandard: "Past",
	},
	spiritshackle: {
		inherit: true,
		basePower: 90,
	},
	splash: {
		inherit: true,
		isNonstandard: "Past",
	},
	springtidestorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	steameruption: {
		inherit: true,
		isNonstandard: "Past",
	},
	stomp: {
		inherit: true,
		isNonstandard: "Past",
	},
	stormthrow: {
		inherit: true,
		isNonstandard: null,
	},
	strangesteam: {
		inherit: true,
		isNonstandard: "Past",
	},
	strength: {
		inherit: true,
		isNonstandard: "Past",
		onEffectiveness(typeMod, target, type) { if (type === 'Rock') return 1; },
		desc: 'Super effective against Rock types.',
		shortDesc: 'Super effective against Rock types.',
	},
	stuffcheeks: {
		inherit: true,
		onDisableMove: undefined, // no inherit
		onTry(source) { return source.getItem().isBerry || !!this.dex.items.getByID(source.item2).isBerry; },
		onHit(pokemon) {
			if (!this.boost({def: 4})) return null;
			if (this.dex.items.getByID(pokemon.item2).isBerry) pokemon.withSecondItem(() => pokemon.eatItem(true));
			else pokemon.eatItem(true);
		},
		desc: "Fails if the user is not holding a Berry. The user eats its Berry and raises its Defense by 2 stages. This effect is not prevented by the Klutz or Unnerve Abilities, or the effects of Embargo or Magic Room.",
		shortDesc: "Fails unless the user has a berry. User eats Berry, Def +2.",
	},
	sunsteelstrike: {
		inherit: true,
		isNonstandard: "Past",
	},
	supersonic: {
		inherit: true,
		isNonstandard: "Past",
	},
	surgingstrikes: {
		inherit: true,
		isNonstandard: "Past",
	},
	swift: {
		inherit: true,
		isNonstandard: "Past",
	},
	syrupbomb: {
		inherit: true,
		accuracy: 90,
	},
	tachyoncutter: {
		inherit: true,
		isNonstandard: "Past",
	},
	tackle: {
		inherit: true,
		isNonstandard: "Past",
	},
	tailglow: {
		inherit: true,
		isNonstandard: "Past",
	},
	tailwhip: {
		inherit: true,
		isNonstandard: "Past",
	},
	takedown: {
		inherit: true,
		isNonstandard: "Past",
	},
	takeheart: {
		inherit: true,
		isNonstandard: "Past",
	},
	tarshot: {
		inherit: true,
		isNonstandard: "Past",
	},
	teleport: {
		inherit: true,
		isNonstandard: "Past",
	},
	terablast: {
		inherit: true,
		isNonstandard: "Past",
	},
	terastarstorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	thundercage: {
		inherit: true,
		isNonstandard: "Past",
	},
	thunderclap: {
		inherit: true,
		isNonstandard: "Past",
	},
	thunderouskick: {
		inherit: true,
		isNonstandard: "Past",
	},
	thundershock: {
		inherit: true,
		isNonstandard: "Past",
	},
	topsyturvy: {
		inherit: true,
		isNonstandard: "Past",
	},
	toxicthread: {
		inherit: true,
		boosts: {
			spe: -2,
		},
		desc: "Lowers the target's Speed by 2 stages and poisons it.",
		shortDesc: "Lowers the target's Speed by 2 and poisons it.",
	},
	trickortreat: {
		inherit: true,
		isNonstandard: null,
	},
	tripledive: {
		inherit: true,
		basePower: 35,
		isNonstandard: "Past",
	},
	triplekick: {
		inherit: true,
		isNonstandard: "Past",
	},
	tropkick: {
		inherit: true,
		basePower: 85,
	},
	twister: {
		inherit: true,
		isNonstandard: "Past",
		basePower: 60,
	},
	vcreate: {
		inherit: true,
		accuracy: 80,
		isNonstandard: null,
		self: undefined,
		onAfterMove(source) { if (source) this.boost({ spe: -1, def: -1, spd: -1 }, source, source, this.effect); },
		desc: '80% accurate. Lowers the user’s Speed, Defense, and Special Defense by 1 stage even if it misses or deals no damage.',
		shortDesc: '80% accurate; lowers Speed, Defense, and Sp. Def by 1 even on a miss.',
	},
	victorydance: {
		inherit: true,
		isNonstandard: "Past",
	},
	vinewhip: {
		inherit: true,
		isNonstandard: "Past",
	},
	visegrip: {
		inherit: true,
		isNonstandard: "Past",
	},
	watergun: {
		inherit: true,
		isNonstandard: "Past",
	},
	waterpledge: {
		inherit: true,
		isNonstandard: "Past",
	},
	wickedblow: {
		inherit: true,
		isNonstandard: "Past",
	},
	wickedtorque: {
		inherit: true,
		isNonstandard: "Past",
	},
	wildboltstorm: {
		inherit: true,
		isNonstandard: "Past",
	},
	wingattack: {
		inherit: true,
		isNonstandard: "Past",
	},
	withdraw: {
		inherit: true,
		isNonstandard: "Past",
	},
	workup: {
		inherit: true,
		pp: 20, noPPBoosts: true,
		isNonstandard: null,
	},
	zingzap: {
		inherit: true,
		secondary: { chance: 20, volatileStatus: 'flinch' },
		isNonstandard: "Past",
	},
};
