import { CHAMPIONS_SECOND_ITEMS } from '../../../sim/teams';

function stealHeldItem(this: Battle, owner: Pokemon, receiver: Pokemon, ability: string) {
	const slots = owner.removableItemSlots(receiver, (_item, slot) => !receiver.itemInSlot(slot));
	if (!slots.length) return false;
	const slot = this.sample(slots);
	const item = owner.takeItem(receiver, slot);
	if (!item) return false;
	const set = () => receiver.setItem(item, owner);
	if (!receiver.withItemSlot(slot, set)) {
		owner.withItemSlot(slot, () => owner.setItem(item, receiver));
		return false;
	}
	this.add('-enditem', owner, item, '[silent]', `[from] ability: ${ability}`, `[of] ${receiver}`);
	this.add('-item', receiver, item, `[from] ability: ${ability}`, `[of] ${owner}`);
	return true;
}

export const Abilities: import('../../../sim/dex-abilities').ModdedAbilityDataTable = {
	adaptability: {
		inherit: true,
		onModifySTAB(stab, source, target, move) {
			if (move.forceSTAB || source.hasType(move.type)) return stab === 2 ? 2.1 : 1.6;
		},
		desc: 'Increases the same-type attack bonus to 1.6×.',
		shortDesc: 'This Pokémon’s same-type attack bonus is 1.6×.',
	},
	beadsofruin: {
		inherit: true,
		onAnyModifySpD(spd, target, source, move) {
			const holder = this.effectState.target;
			if (target.hasAbility('Beads of Ruin')) return;
			if (!move.ruinedSpD?.hasAbility('Beads of Ruin')) move.ruinedSpD = holder;
			if (move.ruinedSpD === holder) return this.chainModify(0.9);
		},
		desc: 'Multiplies other Pokémon’s Special Defense by 0.9.',
		shortDesc: 'Other Pokémon’s Special Defense is 0.9×.',
	},
	swordofruin: {
		inherit: true,
		onAnyModifyDef(def, target, source, move) {
			const holder = this.effectState.target;
			if (target.hasAbility('Sword of Ruin')) return;
			if (!move.ruinedDef?.hasAbility('Sword of Ruin')) move.ruinedDef = holder;
			if (move.ruinedDef === holder) return this.chainModify(0.9);
		},
		desc: 'Multiplies other Pokémon’s Defense by 0.9.',
		shortDesc: 'Other Pokémon’s Defense is 0.9×.',
	},
	frisk: {
		inherit: true,
		onStart(pokemon) {
			for (const target of pokemon.foes()) {
				for (const id of [target.item, target.item2]) {
					if (id) this.add('-item', target, this.dex.items.getByID(id).name, '[from] ability: Frisk', `[of] ${pokemon}`);
				}
			}
		},
	},
	harvest: {
		inherit: true,
		onResidual(pokemon) {
			const item = this.dex.items.get(pokemon.lastItem);
			const slot = CHAMPIONS_SECOND_ITEMS.has(item.id) ? 2 : 1;
			if (!pokemon.hp || !item.isBerry || pokemon.itemInSlot(slot)) return;
			if (!this.field.isWeather(['sunnyday', 'desolateland']) && !this.randomChance(1, 2)) return;
			const assign = () => pokemon.setItem(item);
			pokemon.withItemSlot(slot, assign);
			pokemon.lastItem = '';
			this.add('-item', pokemon, item, '[from] ability: Harvest');
		},
	},
	magician: {
		inherit: true,
		onAfterMoveSecondarySelf(source, target, move) {
			if (!move || source.switchFlag === true || !move.hitTargets || source.volatiles['gem'] || move.id === 'fling' || move.category === 'Status') return;
			const targets = move.hitTargets;
			this.speedSort(targets);
			for (const pokemon of targets) if (pokemon !== source && stealHeldItem.call(this, pokemon, source, 'Magician')) return;
		},
	},
	pickpocket: {
		inherit: true,
		onAfterMoveSecondary(target, source, move) {
			if (!source || source === target || !move?.flags['contact'] || target.switchFlag || target.forceSwitchFlag || source.switchFlag === true) return;
			stealHeldItem.call(this, source, target, 'Pickpocket');
		},
	},
	pickup: {
		inherit: true,
		onResidual(pokemon) {
			const targets = this.getAllActive().filter(target => {
				if (!target.lastItem || !target.usedItemThisTurn || !pokemon.isAdjacent(target)) return false;
				const slot = CHAMPIONS_SECOND_ITEMS.has(target.lastItem) ? 2 : 1;
				return !pokemon.itemInSlot(slot);
			});
			if (!targets.length) return;
			const target = this.sample(targets);
			const item = target.lastItem;
			target.lastItem = '';
			const slot = CHAMPIONS_SECOND_ITEMS.has(item) ? 2 : 1;
			this.add('-item', pokemon, this.dex.items.get(item), '[from] ability: Pickup');
			pokemon.withItemSlot(slot, () => pokemon.setItem(item));
		},
	},
	symbiosis: {
		inherit: true,
		onAllyAfterUseItem(item, pokemon) {
			if (pokemon.switchFlag) return;
			stealHeldItem.call(this, this.effectState.target, pokemon, 'Symbiosis');
		},
	},
	noguard: {
		inherit: true,
		onAnyInvulnerability(target, source, move) {
			if (move && move.id !== 'seismictoss' && (source === this.effectState.target || target === this.effectState.target)) return 0;
		},
		onAnyAccuracy(accuracy, target, source, move) {
			if (move && move.id !== 'seismictoss' && (source === this.effectState.target || target === this.effectState.target)) return true;
			return accuracy;
		},
		desc: 'Moves used by or against this Pokémon cannot miss, except Seismic Toss.',
		shortDesc: 'Moves used by or against this Pokémon cannot miss, except Seismic Toss.',
	},
	chlorophyll: {
		inherit: true,
		onModifySpe(spe, pokemon) {
			if (['sunnyday', 'desolateland'].includes(pokemon.effectiveWeather())) return this.chainModify(1.5);
		},
		desc: 'Speed is 1.5x in sun.', shortDesc: '1.5x Speed in sun.',
	},
	swiftswim: {
		inherit: true,
		onModifySpe(spe, pokemon) {
			if (['raindance', 'primordialsea'].includes(pokemon.effectiveWeather())) return this.chainModify(1.5);
		},
		desc: 'Speed is 1.5x in rain.', shortDesc: '1.5x Speed in rain.',
	},
	unburden: {
		inherit: true,
		onTakeItem(item, pokemon) {
			if (!pokemon.checkingItemRemoval) pokemon.addVolatile('unburden');
		},
		condition: {
			inherit: true,
			onModifySpe(spe, pokemon) {
				if (!pokemon.item && !pokemon.item2 && !pokemon.ignoringAbility()) return this.chainModify(1.5);
			},
		},
		desc: 'Speed is 1.5x after losing a held item.', shortDesc: '1.5x Speed after losing its item.',
	},
	shadowtag: {
		inherit: true,
		onStart(source) {
			for (const foe of source.foes()) {
				const state = foe.volatiles['shadowtag'];
				if (state?.sources) state.sources = state.sources.filter((entry: { source: Pokemon }) => entry.source !== source);
			}
		},
		onFoeTrapPokemon(pokemon) {
			const source = this.effectState.target;
			if (pokemon.hasAbility('shadowtag') || !pokemon.isAdjacent(source)) return;
			pokemon.addVolatile('shadowtag', source, this.effect);
			const state = pokemon.volatiles['shadowtag'];
			if (!state) return;
			const sources: { source: Pokemon, startTurn: number }[] = state.sources ||= [];
			let entry = sources.find(trap => trap.source === source);
			if (!entry) sources.push(entry = { source, startTurn: this.turn });
			if (this.turn < entry.startTurn + 2) pokemon.tryTrap(true);
		},
		onFoeMaybeTrapPokemon(pokemon, source) {
			source ||= this.effectState.target;
			if (!source || pokemon.hasAbility('shadowtag') || !pokemon.isAdjacent(source)) return;
			const entry = pokemon.volatiles['shadowtag']?.sources?.find((trap: { source: Pokemon }) => trap.source === source);
			if (!entry || this.turn < entry.startTurn + 2) pokemon.maybeTrapped = true;
		},
		condition: { noCopy: true },
		desc: "Traps each adjacent opponent for 2 turns after it faces this Pokemon. The timer resets when either Pokemon switches out. Ghost types and Pokemon with Shadow Tag can escape.",
		shortDesc: "Traps adjacent foes for 2 turns; Ghosts and Shadow Tag users can escape.",
	},
	drought: {
		inherit: true,
		onStart(source) {
			if (source.species.id === 'groudon' && source.item === 'redorb') return;
			if (this.field.setWeather('sunnyday', source, this.effect)) this.field.weatherState.duration = source.hasItem('heatrock') ? 8 : 5;
		},
		desc: 'Summons sun for 5 turns, or 8 with Heat Rock.', shortDesc: 'Sun for 5 turns (8 with Heat Rock).',
	},
	powerconstruct: {
		inherit: true,
		onResidual(pokemon) {
			if (pokemon.baseSpecies.baseSpecies !== 'Zygarde' || pokemon.transformed || !pokemon.hp) return;
			if (pokemon.species.id === 'zygardecomplete' || pokemon.hp > pokemon.maxhp / 2) return;
			this.add('-activate', pokemon, 'ability: Power Construct');
			pokemon.formeChange('Zygarde-Complete', this.effect, true);
			pokemon.formeRegression = true;
			this.heal(pokemon.maxhp * 0.18, pokemon, pokemon, this.effect);
		},
		desc: 'Below half HP, becomes Zygarde-Complete and heals 18% max HP. Counts Complete BST for team limits.',
		shortDesc: 'Transforms below half HP and heals 18% max HP.',
	},
	serenegrace: {
		inherit: true,
		onModifyMove(move) {
			for (const secondary of move.secondaries || []) if (secondary.chance) secondary.chance = Math.min(100, secondary.chance + 10);
			if (move.self?.chance) move.self.chance = Math.min(100, move.self.chance + 10);
		},
		desc: 'Adds 10 percentage points to secondary effect chances.', shortDesc: 'Adds 10% to secondary effect chances.',
	},
	supremeoverlord: {
		inherit: true,
		onBasePower() { return this.chainModify(1 + 0.05 * (this.effectState.fallen || 0)); },
		desc: 'Attacks gain 5% power per fainted teammate, up to 25%.', shortDesc: '5% power per fainted ally; maximum 25%.',
	},
	zerotohero: {
		inherit: true,
		onSwitchIn(pokemon) {
			if (pokemon.baseSpecies.baseSpecies !== 'Palafin') return;
			if (!pokemon.heroMessageDisplayed && pokemon.species.forme === 'Hero') {
				this.add('-activate', pokemon, 'ability: Zero to Hero');
				const healed = pokemon.heal(pokemon.maxhp);
				if (healed) this.add('-heal', pokemon, pokemon.getHealth, '[from] ability: Zero to Hero');
				pokemon.heroMessageDisplayed = true;
			}
		},
	},
	sheerforce: {
		inherit: true,
		desc: "Removes move secondary effects to increase power, but does not prevent Life Orb recoil or Shell Bell recovery.",
		shortDesc: "Boosts moves with secondary effects; Life Orb recoil and Shell Bell recovery still apply.",
	},
	sharpness: {
		inherit: true,
		isNonstandard: null,
		desc: "Increases the power of slicing moves by 25%.",
		shortDesc: "Increases slicing move power by 25%.",
		onBasePower(basePower, attacker, defender, move) {
			if (move.flags['slicing']) return this.chainModify(1.25);
		},
	},
	angershell: {
		inherit: true,
		onDamage(damage, target, source, effect) {
			this.effectState.checkedAngerShell = !(effect.effectType === "Move" && !effect.multihit);
		},
	},
	berserk: {
		inherit: true,
		onDamage(damage, target, source, effect) {
			this.effectState.checkedBerserk = !(effect.effectType === "Move" && !effect.multihit);
		},
	},
	disguise: {
		inherit: true,
		onEffectiveness(typeMod, target, type, move) {
			if (!target || move.category === 'Status') return;

			if (move.hit === 1) delete this.effectState.neutral;
			if (this.effectState.neutral) return 0;

			if (!['mimikyu', 'mimikyutotem'].includes(target.species.id)) {
				return;
			}

			const hitSub = target.volatiles['substitute'] && !move.flags['bypasssub'] && !(move.infiltrates && this.gen >= 6);
			if (hitSub) return;

			if (!target.runImmunity(move)) return;
			this.effectState.neutral = true;
			return 0;
		},
	},
	dragonize: {
		inherit: true,
		isNonstandard: null,
	},
	healer: {
		inherit: true,
		onResidual(pokemon) {
			for (const allyActive of pokemon.adjacentAllies()) {
				if (allyActive.status && this.randomChance(1, 2)) {
					this.add('-activate', pokemon, 'ability: Healer');
					allyActive.cureStatus();
				}
			}
		},
	},
	megasol: {
		inherit: true,
		isNonstandard: null,
	},
	hadronengine: {
		inherit: true,
		desc: 'When this Pokémon enters battle, Electric Terrain begins for 2 turns, or 5 turns with Terrain Extender. While Electric Terrain is active, this Pokémon\'s Special Attack is multiplied by 1.15.',
		shortDesc: 'Sets Electric Terrain for 2 turns (5 with Terrain Extender); boosts Sp. Atk by 15% in Electric Terrain.',
		onStart(pokemon) {
			if (!this.field.setTerrain('electricterrain', pokemon, this.effect) && this.field.isTerrain('electricterrain')) {
				this.add('-activate', pokemon, 'ability: Hadron Engine');
			}
			if (this.field.isTerrain('electricterrain')) this.field.terrainState.duration = pokemon.hasItem('terrainextender') ? 5 : 2;
		},
		onModifySpAPriority: 5,
		onModifySpA(spa, pokemon) {
			if (this.field.isTerrain('electricterrain')) return this.chainModify(1.15);
		},
	},
	orichalcumpulse: {
		inherit: true,
		desc: 'When this Pokémon enters battle, the sunlight turns harsh for 2 turns, or 5 turns with Heat Rock. While the sun is active, this Pokémon\'s Attack is multiplied by 1.15.',
		shortDesc: 'Sets sun for 2 turns (5 with Heat Rock); boosts Attack by 15% in sun.',
		onStart(pokemon) {
			if (this.field.setWeather('sunnyday', pokemon, this.effect)) this.add('-activate', pokemon, 'Orichalcum Pulse', '[source]');
			else if (this.field.isWeather('sunnyday')) this.add('-activate', pokemon, 'ability: Orichalcum Pulse');
			if (this.field.isWeather('sunnyday')) this.field.weatherState.duration = pokemon.hasItem('heatrock') ? 5 : 2;
		},
		onModifyAtkPriority: 5,
		onModifyAtk(atk, pokemon) {
			if (this.field.isWeather(['sunnyday', 'desolateland'])) return this.chainModify(1.15);
		},
	},
	naturalcure: {
		inherit: true,
		onCheckShow: undefined, // no inherit
		onSwitchOut(pokemon) {
			if (!pokemon.status || pokemon.status === 'fnt') return;

			this.add('-curestatus', pokemon, pokemon.status, '[from] ability: Natural Cure', '[silent]');
			pokemon.clearStatus();
		},
	},
	piercingdrill: {
		inherit: true,
		isNonstandard: null,
	},
	regenerator: {
		inherit: true,
		onSwitchOut(pokemon) {
			if (pokemon.heal(pokemon.baseMaxhp / 6)) {
				this.add('-heal', pokemon, pokemon.getHealth, '[from] ability: Regenerator', '[silent]');
			}
		},
	},
	spicyspray: {
		inherit: true,
		isNonstandard: null,
	},
	unseenfist: {
		onModifyMove: undefined, // no inherit
		onHitProtect(source, target, move) {
			if (move.flags['contact'] && !target.volatiles['detect']) {
				target.getMoveHitData(move).bypassProtect = this.effect;
				return false;
			}
		},
		inherit: true,
		shortDesc: "This Pokemon's contact moves ignore a target's protection and deal 1/4 the usual damage.",
	},
};
