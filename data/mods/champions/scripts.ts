export const Scripts: ModdedBattleScriptsData = {
	gen: 9,
	init() {
		const statUpdates: Record<string, Partial<StatsTable>> = {
			articuno: {spa: 115}, articunogalar: {spd: 110, spe: 105}, zapdos: {spd: 110}, zapdosgalar: {spe: 120},
			moltres: {spd: 105}, moltresgalar: {spa: 120}, dragonite: {def: 75}, dragonitemega: {def: 95},
			raikou: {spe: 135}, entei: {def: 95, spa: 100}, suicune: {spa: 100, spe: 95},
			tyranitar: {spa: 75}, tyranitarmega: {spa: 85, spd: 110}, salamence: {spa: 100, spe: 90},
			salamencemega: {def: 110}, metagross: {spd: 70}, metagrossmega: {spd: 90},
			regirock: {hp: 100}, regice: {hp: 100}, registeel: {hp: 100},
			garchomp: {spa: 70, spd: 75}, garchompmega: {spa: 110, spd: 85}, garchompmegaz: {def: 75, spd: 75},
			uxie: {spa: 95}, mesprit: {spa: 115, spd: 115}, azelf: {spe: 135}, hydreigon: {def: 80, spd: 80},
			cobalion: {atk: 100, spa: 100}, terrakion: {def: 100, spd: 100}, virizion: {atk: 100, spa: 100},
			tornadus: {atk: 125, spa: 135}, tornadustherian: {atk: 110, spa: 120},
			thundurus: {atk: 125, spa: 135}, thundurustherian: {spe: 121}, landorus: {atk: 135, spa: 125}, landorustherian: {spa: 125},
			goodra: {spe: 60}, goodrahisui: {spd: 140, spe: 50}, kommoo: {def: 115, spd: 95},
			tapukoko: {atk: 125, spa: 105}, tapulele: {def: 85, spd: 125}, tapubulu: {def: 125, spd: 105}, tapufini: {spa: 115},
			dragapult: {def: 65, spd: 65}, regieleki: {atk: 110, spa: 110}, regidrago: {atk: 110, spa: 110},
			glastrier: {spe: 50}, spectrier: {spe: 150}, enamorus: {spa: 145, spd: 90}, enamorustherian: {def: 120, spa: 145},
			baxcalibur: {spd: 76, spe: 77}, baxcaliburmega: {spd: 91, spe: 77}, wochien: {hp: 105}, chienpao: {atk: 140},
			tinglu: {atk: 120, def: 135}, chiyu: {spa: 145, spe: 110}, archaludon: {spd: 55, spe: 75},
		};
		for (const [id, stats] of Object.entries(statUpdates)) {
			const species = this.modData('Pokedex', id);
			species.baseStats = {...species.baseStats, ...stats};
		}
		const zapdos = this.modData('Pokedex', 'zapdos');
		zapdos.abilities = {...zapdos.abilities, 1: 'Lightning Rod'};
		for (const id in this.data.Pokedex) {
			const species = this.data.Pokedex[id];
			if (species.tags?.includes('Paradox') || ['Protosynthesis', 'Quark Drive'].includes(species.abilities?.[0] || '') || ['koraidon', 'miraidon'].includes(id)) {
				const modded = this.modData('Pokedex', id);
				modded.abilities = {...modded.abilities, 1: 'Pressure'};
			}
		}
		this.data.Moves.hiddenpowerfairy = { ...this.data.Moves.hiddenpowergrass, name: 'Hidden Power Fairy', type: 'Fairy', isNonstandard: null };
		const ppTiers: Record<number, number> = { 5: 8, 10: 12, 15: 16 };
		for (const id in this.data.Moves) {
			const move = this.modData('Moves', id);
			move.pp = ppTiers[move.pp] ?? Math.min(move.pp, 20);
			move.noPPBoosts = true;
		}
		for (const id of ['aromatherapy', 'healbell', 'healorder', 'milkdrink', 'moonlight', 'morningsun', 'recover', 'rest', 'roost', 'shoreup', 'slackoff', 'softboiled', 'strengthsap', 'synthesis', 'wish']) {
			const move = this.modData('Moves', id);
			move.pp = 5;
			move.noPPBoosts = true;
		}
		this.modData('Moves', 'aromatherapy').isNonstandard = null;
		this.modData('Moves', 'refresh').pp = 8;
		for (const [id, pp] of Object.entries({aurasphere:12, bind:12, clearsmog:16, disarmingvoice:20, falsesurrender:16, feintattack:12, highhorsepower:16, magicalleaf:12, magnetbomb:12, return:16, sandtomb:12, shadowpunch:12, shockwave:12, vitalthrow:12, whirlpool:12, wrap:16})) {
			const move = this.modData('Moves', id);
			move.pp = pp;
			move.noPPBoosts = true;
		}
		for (const id of ['aurasphere', 'falsesurrender', 'feintattack', 'magicalleaf', 'magnetbomb', 'shadowpunch', 'shockwave']) this.modData('Moves', id).basePower = 80;
		this.modData('Moves', 'disarmingvoice').basePower = 60;
		this.modData('Moves', 'fakeout').basePower = 60;
		this.modData('Moves', 'fakeout').secondary = {chance: 50, volatileStatus: 'flinch'};
		this.modData('Moves', 'mudslap').pp = 20;
		this.modData('Moves', 'psybeam').basePower = 85;
		this.modData('Moves', 'psybeam').pp = 16;
		this.modData('Moves', 'razorleaf').basePower = 65;
		this.modData('Moves', 'razorleaf').accuracy = 100;
		this.modData('Moves', 'signalbeam').secondary = {chance: 30, volatileStatus: 'confusion'};
		this.modData('Moves', 'confusion').secondary = {chance: 30, volatileStatus: 'confusion'};
		this.modData('Moves', 'sweetkiss').accuracy = 100;
		this.modData('Moves', 'kinesis').accuracy = 100;
		this.modData('Moves', 'kinesis').boosts = {accuracy: -2};
		this.modData('Moves', 'kinesis').desc = 'Lowers the target’s accuracy by 2 stages. Acts earlier within the same priority.';
		this.modData('Moves', 'kinesis').shortDesc = 'Lowers accuracy by 2; acts earlier.';
		this.modData('Moves', 'confusion').desc = 'Has a 30% chance to confuse. Acts earlier within the same priority.';
		this.modData('Moves', 'confusion').shortDesc = '30% confusion; acts earlier.';
		this.modData('Moves', 'signalbeam').desc = 'Has a 30% chance to confuse.';
		this.modData('Moves', 'signalbeam').shortDesc = '30% chance to confuse.';

		this.modData('Moves', 'vitalthrow').basePower = 90;
		for (const id of ['electroweb', 'sandtomb', 'whirlpool', 'wrap']) this.modData('Moves', id).accuracy = 100;
		this.modData('Moves', 'irontail').accuracy = 90;
		const bubble = this.modData('Moves', 'bubble');
		bubble.basePower = 20;
		bubble.secondary = undefined;
		bubble.secondaries = [{chance: 100, boosts: {spe: -1}}, {chance: 20, volatileStatus: 'flinch'}];
		bubble.desc = 'Lowers the target’s Speed by 1 stage and has a 20% chance to flinch. Goes before moves of the same priority.';
		bubble.shortDesc = 'Lowers Speed by 1; 20% flinch; acts earlier.';
		this.modData('Moves', 'bubblebeam').secondary = {chance: 30, boosts: {spe: -2}};
		this.modData('Moves', 'bubblebeam').desc = 'Has a 30% chance to lower the target’s Speed by 2 stages.';
		this.modData('Moves', 'bubblebeam').shortDesc = '30% chance to lower Speed by 2.';
		this.modData('Moves', 'defensecurl').boosts = {def: 2};
		this.modData('Moves', 'defensecurl').desc = 'Raises Defense by 2 stages. Goes before moves of the same priority.';
		this.modData('Moves', 'defensecurl').shortDesc = '+2 Defense; acts earlier within priority.';
		this.modData('Moves', 'ember').secondary = {chance: 50, status: 'brn'};
		this.modData('Moves', 'ember').desc = 'Has a 50% chance to burn. Goes before moves of the same priority.';
		this.modData('Moves', 'ember').shortDesc = '50% burn; acts earlier within priority.';
		this.modData('Moves', 'thundershock').secondary = {chance: 50, status: 'par'};
		this.modData('Moves', 'thundershock').desc = 'Has a 50% chance to paralyze. Goes before moves of the same priority.';
		this.modData('Moves', 'thundershock').shortDesc = '50% paralysis; acts earlier within priority.';
		this.modData('Moves', 'watergun').basePower = 40;
		this.modData('Moves', 'watergun').secondary = {chance: 20, volatileStatus: 'flinch'};
		this.modData('Moves', 'watergun').desc = 'Has a 20% chance to flinch. Goes before moves of the same priority.';
		this.modData('Moves', 'watergun').shortDesc = '20% flinch; acts earlier within priority.';
		const nightDaze = this.modData('Moves', 'nightdaze');
		nightDaze.basePower = 95;
		nightDaze.pp = 8;
		nightDaze.secondary = {chance: 60, boosts: {accuracy: -2}};
		nightDaze.desc = 'Has a 60% chance to lower the target’s accuracy by 2 stages.';
		nightDaze.shortDesc = '60% chance to lower accuracy by 2.';
		const poisonSting = this.modData('Moves', 'poisonsting');
		poisonSting.basePower = 20;
		poisonSting.secondary = {chance: 50, status: 'tox'};
		poisonSting.desc = 'Has a 50% chance to badly poison the target.';
		poisonSting.shortDesc = '50% chance to badly poison.';
		this.modData('Moves', 'shadowpunch').flags = {...this.data.Moves.shadowpunch.flags, contact: undefined};
		this.modData('Moves', 'imprison').priority = 1;
		this.modData('Moves', 'imprison').desc = 'Prevents foes from using moves the user knows. Has +1 priority.';
		this.modData('Moves', 'imprison').shortDesc = 'Prevents foes from using the user’s moves; +1 priority.';
		this.modData('Moves', 'return').desc = 'Has 92 base power; happiness does not affect power.';
		this.modData('Moves', 'return').shortDesc = '92 power; ignores happiness.';
		for (const id of ['bind', 'sandtomb', 'whirlpool', 'wrap']) {
			const move = this.modData('Moves', id);
			move.desc = 'Traps and damages the target for 2–3 turns.';
			move.shortDesc = 'Traps and damages the target for 2–3 turns.';
		}
		this.modData('Moves', 'infestation').desc = 'Traps the target for 2–3 turns, dealing 1/12 of its maximum HP each turn, or 1/6 with Binding Band.';
		this.modData('Moves', 'infestation').shortDesc = 'Traps for 2–3 turns; 1/12 max HP, 1/6 with Binding Band.';
		for (const id of ['block', 'meanlook']) {
			const move = this.modData('Moves', id);
			move.desc = 'Prevents the target from switching for 4 turns while the user remains active.';
			move.shortDesc = 'Prevents switching for 4 turns.';
		}
		this.modData('Moves', 'scald').desc = 'Has a 30% chance to burn. Does not cure an existing burn.';
		this.modData('Moves', 'scald').shortDesc = '30% burn; does not cure burn.';
		for (const id of ['protect', 'spikyshield', 'banefulbunker', 'kingsshield', 'obstruct', 'silktrap', 'burningbulwark', 'wideguard', 'quickguard', 'matblock']) {
			const move = this.modData('Moves', id);
			if (!move.condition?.onTryHit) continue;
			const original = move.condition.onTryHit;
			move.condition = {
				...move.condition,
				onTryHit(this: Battle, target: Pokemon, source: Pokemon, incomingMove: ActiveMove) {
					const result = original.call(this, target, source, incomingMove);
					if (result === this.NOT_FAIL && incomingMove.recoil && !(incomingMove as any).championsBlockedRecoil) {
						(incomingMove as any).championsBlockedRecoil = true;
						this.damage(source.baseMaxhp / 10, source, source, 'recoil');
					}
					return result;
				},
			};
		}
		for (const [id, accuracy] of Object.entries({darkvoid: 90, grasswhistle: 90, hypnosis: 90, lovelykiss: 90, sleeppowder: 90, sing: 90, spore: 95, yawn: 95})) {
			const move = this.modData('Moves', id);
			move.accuracy = accuracy;
			move.pp = 8;
			move.noPPBoosts = true;
			move.isNonstandard = null;
			if (id !== 'darkvoid' && id !== 'grasswhistle') {
				move.status = undefined;
				move.volatileStatus = id === 'yawn' ? 'yawn' : 'drowsy';
				move.desc = id === 'yawn' ? 'Makes the target drowsy; it falls asleep at the end of the next turn.' : 'Makes the target drowsy; it falls asleep at the end of the turn.';
				move.shortDesc = id === 'yawn' ? 'Makes target drowsy; sleep next turn.' : 'Makes target drowsy; sleep at end of turn.';
			}
		}
		this.modData('Moves', 'lovelykiss').type = 'Ice';
		this.modData('Moves', 'sing').target = 'allAdjacent';
		this.modData('Moves', 'sing').desc = 'Makes all adjacent Pokemon drowsy, including allies; they fall asleep at the end of the turn.';
		this.modData('Moves', 'acrobatics').basePower = 50;
		this.modData('Moves', 'powerwhip').basePower = 110;
		this.modData('Moves', 'icywind').accuracy = 100;
		this.modData('Moves', 'quickattack').secondary = { chance: 10, volatileStatus: 'flinch' };
		this.modData('Moves', 'quickattack').desc = 'Usually moves first. Has a 10% chance to make the target flinch.';
		this.modData('Moves', 'quickattack').shortDesc = 'Usually moves first; 10% chance to flinch.';
		this.modData('Moves', 'memento').boosts = { atk: -4, spa: -4 };
		this.modData('Moves', 'memento').desc = 'Lowers the target’s Attack and Special Attack by 4 stages and makes the user faint. Goes before moves of the same priority.';
		this.modData('Moves', 'memento').shortDesc = 'Lowers target Atk/SpA by 4; user faints. Acts earlier within priority.';
		for (const moveId of ['earthquake', 'bulldoze', 'magnitude', 'surf', 'sparklingaria', 'discharge', 'paraboliccharge', 'lavaplume', 'searingshot', 'mindblown', 'boomburst', 'explosion', 'selfdestruct', 'sludgewave', 'brutalswing', 'petalblizzard']) {
			const move = this.modData('Moves', moveId);
			// These inherited Rapid Spin handlers also remove Wrap and Leech Seed.
			// Super Champions clears hazards separately after the move instead.
			if (['earthquake', 'bulldoze', 'surf', 'discharge', 'explosion', 'selfdestruct', 'sludgewave', 'brutalswing', 'petalblizzard'].includes(moveId)) {
				move.onAfterHit = undefined;
				move.onAfterSubDamage = undefined;
			}
			const text = this.getDescs('Moves', moveId as ID, move);
			move.desc = (move.desc || text?.desc || '') + ' Clears all entry hazards from both sides even if it misses or deals no damage.';
			move.shortDesc = (move.shortDesc || text?.shortDesc || '') + ' Clears all hazards even on miss.';
		}
		const auraSphereExclusions = new Set([
			'aerodactyl', 'alakazam', 'mukalola', 'exeggutoralola', 'amoonguss', 'bewear', 'blacephalon',
			'braviary', 'chandelure', 'cloyster', 'diggersby', 'dragonite', 'druddigon', 'electrode', 'eternatus',
			'excadrill', 'exeggutor', 'feraligatr', 'forretress', 'furret', 'weezinggalar', 'garbodor', 'gengar',
			'gholdengo', 'golurk', 'grapploct', 'guzzlord', 'krookodile', 'magmortar', 'malamar', 'melmetal',
			'mudsdale', 'muk', 'noivern', 'omastar', 'palossand', 'parasect', 'pinsir', 'polteageist', 'rampardos',
			'relicanth', 'reuniclus', 'rhydon', 'rhyperior', 'runerigus', 'shuckle', 'slaking', 'snorlax',
			'spiritomb', 'starmie', 'stonjourner', 'swampert', 'talonflame', 'toxtricity', 'tyranitar', 'vileplume', 'weezing',
		]);
		const endeavorExclusions = new Set([
			'shedinja', 'metapod', 'kakuna', 'silcoon', 'cascoon', 'spewpa', 'unown', 'porygon', 'porygon2',
			'porygonz', 'magearna', 'cosmog', 'cosmoem', 'togedemaru', 'ditto', 'grimer', 'muk', 'slugma',
			'magcargo', 'gulpin', 'swalot', 'castform', 'milcery', 'alcremie', 'magnemite', 'magneton', 'magnezone',
			'voltorb', 'electrode', 'baltoy', 'claydol', 'bronzor', 'bronzong', 'klink', 'klang', 'klinklang',
			'klefki', 'orthworm', 'sunkern', 'seedot', 'parasect', 'bounsweet', 'slakoth', 'slaking', 'komala',
		]);
		const workUpExclusions = new Set([
			'aegislash', 'alcremie', 'bronzong', 'bronzor', 'chandelure', 'cofagrigus', 'cosmoem', 'cosmog', 'ditto',
			'doublade', 'duosion', 'grimer', 'honedge', 'klang', 'klink', 'klinklang', 'komala', 'lampent', 'litwick',
			'magnemite', 'magneton', 'magnezone', 'milcery', 'minior', 'muk', 'polteageist', 'poltchageist',
			'pyukumuku', 'reuniclus', 'runerigus', 'shuckle', 'sinistcha', 'sinistea', 'slaking', 'solosis', 'wynaut', 'wobbuffet',
		]);
		const signatureMoves: Record<string, string[]> = {
			mewtwo: ['psystrike'], lugia: ['aeroblast'], hooh: ['sacredfire'], deoxys: ['psychoboost'],
			groudon: ['precipiceblades'], jirachi: ['doomdesire'], kyogre: ['originpulse'],
			latias: ['mistball'], latios: ['lusterpurge'], rayquaza: ['dragonascent'],
			arceus: ['judgment'], dialga: ['roaroftime'], giratina: ['shadowforce'], palkia: ['spacialrend'],
			bouffalant: ['headcharge'], reshiram: ['fusionflare', 'blueflare'], victini: ['vcreate', 'searingshot'],
			zekrom: ['fusionbolt', 'boltstrike'], xerneas: ['geomancy'], yveltal: ['oblivionwing'],
			zygarde: ['thousandwaves', 'thousandarrows', 'landswrath', 'coreenforcer'],
			magearna: ['fleurcannon'], lunala: ['moongeistbeam'], solgaleo: ['sunsteelstrike'],
			necrozma: ['prismaticlaser'], zeraora: ['plasmafists'], eternatus: ['dynamaxcannon', 'eternabeam'],
			zacian: ['behemothblade'], zamazenta: ['behemothbash'], koraidon: ['collisioncourse'],
			miraidon: ['electrodrift'], calyrex: ['astralbarrage'],
		};
		for (const [speciesId, moveIds] of Object.entries(signatureMoves)) {
			const learnset = this.data.Learnsets[speciesId]?.learnset as Record<string, string[]> | undefined;
			if (!learnset) continue;
			for (const moveId of moveIds) {
				learnset[moveId] = ['9M'];
				this.modData('Moves', moveId).isNonstandard = null;
			}
		}
		for (const speciesId in this.data.Learnsets) {
			const learnset = this.modData('Learnsets', speciesId).learnset;
			if (!learnset) continue;
			// Learning levels do not restrict moves in Champions.
			for (const moveId in learnset) {
				learnset[moveId as ID] = learnset[moveId as ID]!.map((source: string) => source.replace(/^(\d+)L\d+$/, '$1L1'));
			}
			const species = this.data.Pokedex[speciesId];
			for (const moveId of ['taunt', 'hiddenpower', 'quickattack', 'refresh', 'return', 'toxic']) {
				learnset[moveId as ID] = ['9M']; this.modData('Moves', moveId).isNonstandard = null;
			}
			if (learnset.dragonpulse || speciesId === 'charizard') learnset.dragonrage = ['9M'];
			if (learnset.dynamicpunch || speciesId === 'charizard') learnset.seismictoss = ['9M'];
			if (species?.types?.includes('Fairy') && learnset.dazzlinggleam) learnset.moonblast = ['9M'];
			if (speciesId === 'ursalunabloodmoon') learnset.bloodmoon = ['9M'];
			if (auraSphereExclusions.has(speciesId)) {
				delete learnset.aurasphere;
			} else if (learnset.focusblast) {
				learnset.aurasphere = [...learnset.focusblast];
			}
			if (endeavorExclusions.has(speciesId) || species?.types?.includes('Ghost')) {
				delete learnset.endeavor;
			}
			if (workUpExclusions.has(speciesId)) {
				delete learnset.workup;
			}
		}
		for (const species of this.species.all()) {
			if (!species.types.includes('Fairy')) continue;
			const baseId = this.toID(species.baseSpecies);
			if (!this.data.Learnsets[species.id]?.learnset?.dazzlinggleam && !this.data.Learnsets[baseId]?.learnset?.dazzlinggleam) continue;
			const learnset = this.data.Learnsets[species.id]?.learnset || this.data.Learnsets[baseId]?.learnset;
			if (learnset) learnset.moonblast = ['9M'];
		}

		for (const id of ['aquaring', 'courtchange', 'curse', 'destinybond', 'disable', 'encore', 'glare', 'gravity', 'guardswap', 'hail', 'haze', 'memento', 'minimize', 'magicroom', 'psychup', 'psychicterrain', 'quash', 'raindance', 'reflect', 'skillswap', 'speedswap', 'spite', 'torment', 'topsyturvy', 'bubble', 'defensecurl', 'ember', 'howl', 'thundershock', 'watergun', 'attract', 'confuseray', 'confusion', 'confide', 'flash', 'growl', 'gust', 'healblock', 'kinesis', 'leer', 'mist', 'safeguard', 'smokescreen', 'supersonic', 'sweetkiss', 'tailwhip', 'vinewhip']) {
			const move = this.modData('Moves', id);
			const text = this.getDescs('Moves', id as ID, move);
			move.desc = `${move.desc || text?.desc || ''} Timing priority +0.5 within its normal priority; not blocked as a priority move.`.trim();
			move.shortDesc = `${move.shortDesc || text?.shortDesc || ''} Timing: +0.5.`.trim();
		}
	},
	statModify(baseStats, set, statName) {
		const tr = this.trunc;
		let stat = baseStats[statName];
		const evs = set.evs[statName];
		if (statName === 'hp') {
			return stat + evs + 75;
		}
		stat = stat + evs + 20;
		const nature = this.dex.natures.get(set.nature);
		// Natures are calculated with 16-bit truncation.
		// This only affects Eternatus-Eternamax in Pure Hackmons.
		if (nature.plus === statName) {
			stat = this.ruleTable.has('overflowstatmod') ? Math.min(stat, 595) : stat;
			stat = tr(tr(stat * 110, 16) / 100);
		} else if (nature.minus === statName) {
			stat = this.ruleTable.has('overflowstatmod') ? Math.min(stat, 728) : stat;
			stat = tr(tr(stat * 90, 16) / 100);
		}
		return stat;
	},
	calculatePP(move, ppUps = 3) {
		if (move.noPPBoosts) return move.pp;
		return Math.floor(move.pp * (5 + ppUps) / 5);
	},
	pokemon: {
		// Don't revert Mega Evolutions after fainting
		// TODO: confirm interaction with Revival Blessing
		formeChange(speciesId, source, isPermanent, abilitySlot = '0', message) {
			const rawSpecies = this.battle.dex.species.get(speciesId);
			if (['charizardmegax', 'beedrillmega', 'steelixmega'].includes(rawSpecies.id)) {
				const base = this.battle.dex.species.get(rawSpecies.baseSpecies);
				const chosen = this.battle.toID(this.set.ability);
				if (rawSpecies.id === 'steelixmega' ? chosen === 'sheerforce' : Object.entries(base.abilities).some(([slot, ability]) => slot !== '0' && this.battle.toID(ability) === chosen)) abilitySlot = '1';
			}

			const species = this.setSpecies(rawSpecies, source);
			if (!species) return false;

			if (this.battle.gen <= 2) return true;

			// The species the opponent sees
			const apparentSpecies =
				this.illusion ? this.illusion.species.name : species.baseSpecies;
			if (isPermanent) {
				this.baseSpecies = rawSpecies;
				this.details = this.getUpdatedDetails();
				let details = (this.illusion || this).details;
				if (this.terastallized) details += `, tera:${this.terastallized}`;
				this.battle.add('detailschange', this, details);
				this.updateMaxHp();
				if (!source) {
					// Tera forme
					// Ogerpon/Terapagos text goes here
					this.formeRegression = true;
				} else if (source.effectType === 'Item') {
					this.canTerastallize = null; // National Dex behavior
					if (source.zMove) {
						this.battle.add('-burst', this, apparentSpecies, species.requiredItem);
						this.moveThisTurnResult = true; // Ultra Burst counts as an action for Truant
					} else if (source.isPrimalOrb) {
						if (this.illusion) {
							this.ability = '';
							this.battle.add('-primal', this.illusion, species.requiredItem);
						} else {
							this.battle.add('-primal', this, species.requiredItem);
						}
					} else {
						this.battle.add('-mega', this, apparentSpecies, species.requiredItem);
						this.moveThisTurnResult = true; // Mega Evolution counts as an action for Truant
					}
				} else if (source.effectType === 'Status') {
					// Shaymin-Sky -> Shaymin
					this.battle.add('-formechange', this, species.name, message);
				}
			} else {
				if (source?.effectType === 'Ability') {
					this.battle.add('-formechange', this, species.name, message, `[from] ability: ${source.name}`);
				} else {
					this.battle.add('-formechange', this, this.illusion ? this.illusion.species.name : species.name, message);
				}
			}
			if (isPermanent && (!source || !['disguise', 'iceface'].includes(source.id))) {
				if (this.illusion && source) {
					// Tera forme by Ogerpon or Terapagos breaks the Illusion
					this.ability = ''; // Don't allow Illusion to wear off
				}
				const ability = species.abilities[abilitySlot] || species.abilities['0'];
				// Ogerpon's forme change doesn't override permanent abilities
				if (source || !this.getAbility().flags['cantsuppress']) this.setAbility(ability, null, null, true);
				// However, its ability does reset upon switching out
				this.baseAbility = this.battle.toID(ability);
			}
			if (this.terastallized) {
				this.knownType = true;
				this.apparentType = this.terastallized;
			}
			return true;
		},
	},
	actions: {
		// Announce 4x and 0.25x effectiveness
		modifyDamage(baseDamage, pokemon, target, move, suppressMessages) {
			const tr = this.battle.trunc;
			if (!move.type) move.type = '???';
			const type = move.type;

			baseDamage += 2;

			if (move.spreadHit) {
				// multi-target modifier (doubles only)
				const spreadModifier = this.battle.gameType === 'freeforall' ? 0.5 : 0.75;
				this.battle.debug(`Spread modifier: ${spreadModifier}`);
				baseDamage = this.battle.modify(baseDamage, spreadModifier);
			} else if (move.multihitType === 'parentalbond' && move.hit > 1) {
				// Parental Bond modifier
				const bondModifier = this.battle.gen > 6 ? 0.25 : 0.5;
				this.battle.debug(`Parental Bond modifier: ${bondModifier}`);
				baseDamage = this.battle.modify(baseDamage, bondModifier);
			}

			// weather modifier
			baseDamage = this.battle.priorityEvent('WeatherModifyDamage', pokemon, target, move, baseDamage);

			// crit - not a modifier
			const isCrit = target.getMoveHitData(move).crit;
			if (isCrit) {
				baseDamage = tr(baseDamage * (move.critModifier || (this.battle.gen >= 6 ? 1.5 : 2)));
			}

			// random factor - also not a modifier
			baseDamage = this.battle.randomizer(baseDamage);

			// STAB
			// The "???" type never gets STAB
			// Not even if you Roost in Gen 4 and somehow manage to use
			// Struggle in the same turn.
			// (On second thought, it might be easier to get a MissingNo.)
			if (type !== '???' || (move.id === 'hiddenpower' && pokemon.species.baseSpecies === 'Unown')) {
				let stab: number | [number, number] = 1;

				const isSTAB = move.forceSTAB || pokemon.hasType(type) || pokemon.getTypes(false, true).includes(type);
				if (isSTAB) {
					stab = 1.5;
				}

				// The Stellar tera type makes this incredibly confusing
				// If the move's type does not match one of the user's base types,
				// the Stellar tera type applies a one-time 1.2x damage boost for that type.
				//
				// If the move's type does match one of the user's base types,
				// then the Stellar tera type applies a one-time 2x STAB boost for that type,
				// and then goes back to using the regular 1.5x STAB boost for those types.
				if (pokemon.terastallized === 'Stellar') {
					if (!pokemon.stellarBoostedTypes.includes(type) || move.stellarBoosted) {
						stab = isSTAB ? 2 : [4915, 4096];
						move.stellarBoosted = true;
						if (pokemon.species.name !== 'Terapagos-Stellar') {
							pokemon.stellarBoostedTypes.push(type);
						}
					}
				} else {
					if (pokemon.terastallized === type && pokemon.getTypes(false, true).includes(type)) {
						stab = 2;
					}
					stab = this.battle.runEvent('ModifySTAB', pokemon, target, move, stab);
				}

				baseDamage = this.battle.modify(baseDamage, stab);
			}

			// types
			let typeMod = target.runEffectiveness(move);
			typeMod = this.battle.clampIntRange(typeMod, -6, 6);
			target.getMoveHitData(move).typeMod = typeMod;
			if (typeMod > 0) {
				if (!suppressMessages) this.battle.add('-supereffective', target, Math.min(typeMod, 2));

				for (let i = 0; i < typeMod; i++) {
					baseDamage *= 2;
				}
			}
			if (typeMod < 0) {
				if (!suppressMessages) this.battle.add('-resisted', target, Math.min(-typeMod, 2));

				for (let i = 0; i > typeMod; i--) {
					baseDamage = tr(baseDamage / 2);
				}
			}

			if (isCrit && !suppressMessages) this.battle.add('-crit', target);

			if (pokemon.status === 'brn' && move.category === 'Physical' && !pokemon.hasAbility('guts')) {
				if (this.battle.gen < 6 || move.id !== 'facade') {
					baseDamage = this.battle.modify(baseDamage, 0.5);
				}
			}

			// Generation 5, but nothing later, sets damage to 1 before the final damage modifiers
			if (this.battle.gen === 5 && !baseDamage) baseDamage = 1;

			// Final modifier. Modifiers that modify damage after min damage check, such as Life Orb.
			baseDamage = this.battle.runEvent('ModifyDamage', pokemon, target, move, baseDamage);

			const bypassProtect = target.getMoveHitData(move).bypassProtect;
			if (bypassProtect) {
				baseDamage = this.battle.modify(baseDamage, 0.25);
				if (bypassProtect !== true && bypassProtect.effectType === 'Ability') {
					this.battle.add('-ability', pokemon, bypassProtect.name);
				}
				this.battle.add('-zbroken', target);
			}

			// Generation 6-7 moves the check for minimum 1 damage after the final modifier...
			if (this.battle.gen !== 5 && !baseDamage) return 1;

			// ...but 16-bit truncation happens even later, and can truncate to 0
			return tr(baseDamage, 16);
		},
		// Run `AfterHit` events even if the source fainted
		spreadMoveHit(targets, pokemon, moveOrMoveName, hitEffect?, isSecondary?, isSelf?) {
			// Hardcoded for single-target purposes
			// (no spread moves have any kind of onTryHit handler)
			const target = targets[0];
			let damage: (number | boolean | undefined)[] = [];
			for (const i of targets.keys()) {
				damage[i] = true;
			}
			const move = this.dex.getActiveMove(moveOrMoveName);
			let hitResult: boolean | number | null = true;
			let moveData = hitEffect!;
			if (!moveData) moveData = move;
			if (!moveData.flags) moveData.flags = {};
			if (move.target === 'all' && !isSelf) {
				hitResult = this.battle.singleEvent('TryHitField', moveData, {}, target || null, pokemon, move);
			} else if ((move.target === 'foeSide' || move.target === 'allySide' || move.target === 'allyTeam') && !isSelf) {
				hitResult = this.battle.singleEvent('TryHitSide', moveData, {}, target || null, pokemon, move);
			} else if (target) {
				hitResult = this.battle.singleEvent('TryHit', moveData, {}, target, pokemon, move);
			}
			if (!hitResult) {
				if (hitResult === false) {
					this.battle.add('-fail', pokemon);
					this.battle.attrLastMove('[still]');
				}
				return [[false], targets]; // single-target only
			}

			// 0. check for substitute
			if (!isSecondary && !isSelf) {
				if (move.target !== 'all' && move.target !== 'allyTeam' && move.target !== 'allySide' && move.target !== 'foeSide') {
					damage = this.tryPrimaryHitEvent(damage, targets, pokemon, move, moveData, isSecondary);
				}
			}

			for (const i of targets.keys()) {
				if (damage[i] === this.battle.HIT_SUBSTITUTE) {
					damage[i] = true;
					targets[i] = null;
				}
				if (targets[i] && isSecondary && !moveData.self) {
					damage[i] = true;
				}
				if (!damage[i]) targets[i] = false;
			}
			// 1. call to this.battle.getDamage
			damage = this.getSpreadDamage(damage, targets, pokemon, move, moveData, isSecondary, isSelf);

			for (const i of targets.keys()) {
				if (damage[i] === false) targets[i] = false;
			}

			// 2. call to this.battle.spreadDamage
			damage = this.battle.spreadDamage(damage, targets, pokemon, move);

			for (const i of targets.keys()) {
				if (damage[i] === false) targets[i] = false;
			}

			// 3. onHit event happens here
			damage = this.runMoveEffects(damage, targets, pokemon, move, moveData, isSecondary, isSelf);

			for (const i of targets.keys()) {
				if (!damage[i] && damage[i] !== 0) targets[i] = false;
			}

			// steps 4 and 5 can mess with this.battle.activeTarget, which needs to be preserved for Dancer
			const activeTarget = this.battle.activeTarget;

			// 4. self drops (start checking for targets[i] === false here)
			if (moveData.self && !move.selfDropped) this.selfDrops(targets, pokemon, move, moveData, isSecondary);

			// 5. secondary effects
			if (moveData.secondaries) this.secondaries(targets, pokemon, move, moveData, isSelf);

			this.battle.activeTarget = activeTarget;

			// 6. force switch
			if (moveData.forceSwitch) damage = this.forceSwitch(damage, targets, pokemon, move);

			for (const i of targets.keys()) {
				if (!damage[i] && damage[i] !== 0) targets[i] = false;
			}

			const damagedTargets: Pokemon[] = [];
			const damagedDamage = [];
			for (const [i, t] of targets.entries()) {
				if (typeof damage[i] === 'number' && t) {
					damagedTargets.push(t);
					damagedDamage.push(damage[i]);
				}
			}
			const pokemonOriginalHP = pokemon.hp;
			if (damagedDamage.length && !isSecondary && !isSelf) {
				if (this.battle.gen >= 5) {
					this.battle.runEvent('DamagingHit', damagedTargets, pokemon, move, damagedDamage);
				}
				if (moveData.onAfterHit) {
					for (const t of damagedTargets) {
						this.battle.singleEvent('AfterHit', moveData, {}, t, pokemon, move);
					}
				}
				if (this.battle.gen < 5) {
					this.battle.runEvent('DamagingHit', damagedTargets, pokemon, move, damagedDamage);
				}
				if (pokemon.hp && pokemon.hp <= pokemon.maxhp / 2 && pokemonOriginalHP > pokemon.maxhp / 2) {
					this.battle.runEvent('EmergencyExit', pokemon);
				}
			}

			return [damage, targets];
		},
		// Parental Bond shouldn't announce hit count if it only hits once
		hitStepMoveHitLoop(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) { // Temporary name
			let damage: (number | boolean | undefined)[] = [];
			for (const i of targets.keys()) {
				damage[i] = 0;
			}
			move.totalDamage = 0;
			pokemon.lastDamage = 0;
			let targetHits = move.multihit || 1;
			if (Array.isArray(targetHits)) {
				// yes, it's hardcoded... meh
				if (targetHits[0] === 2 && targetHits[1] === 5) {
					if (this.battle.gen >= 5) {
						// 35-35-15-15 out of 100 for 2-3-4-5 hits
						targetHits = this.battle.sample([2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5]);
						if (targetHits < 4 && pokemon.hasItem('loadeddice')) {
							targetHits = 5 - this.battle.random(2);
						}
					} else {
						targetHits = this.battle.sample([2, 2, 2, 3, 3, 3, 4, 5]);
					}
				} else {
					targetHits = this.battle.random(targetHits[0], targetHits[1] + 1);
				}
			}
			if (targetHits === 10 && pokemon.hasItem('loadeddice')) targetHits -= this.battle.random(7);
			targetHits = Math.floor(targetHits);
			let nullDamage = true;
			let moveDamage: (number | boolean | undefined)[] = [];
			// There is no need to recursively check the ´sleepUsable´ flag as Sleep Talk can only be used while asleep.
			const isSleepUsable = move.sleepUsable || this.dex.moves.get(move.sourceEffect).sleepUsable;

			let targetsCopy: (Pokemon | false | null)[] = targets.slice(0);
			let hit: number;
			for (hit = 1; hit <= targetHits; hit++) {
				if (damage.includes(false)) break;
				if (hit > 1 && pokemon.status === 'slp' && (!isSleepUsable || this.battle.gen === 4)) break;
				if (targets.every(target => !target?.hp)) break;
				move.hit = hit;
				move.lastHit = move.hit === targetHits;
				if (move.smartTarget && targets.length > 1) {
					targetsCopy = [targets[hit - 1]];
					damage = [damage[hit - 1]];
				} else {
					targetsCopy = targets.slice(0);
				}
				const target = targetsCopy[0]; // some relevant-to-single-target-moves-only things are hardcoded
				if (target && typeof move.smartTarget === 'boolean') {
					if (hit > 1) {
						this.battle.addMove('-anim', pokemon, move.name, target);
					} else {
						this.battle.retargetLastMove(target);
					}
				}

				// like this (Triple Kick)
				if (target && move.multiaccuracy && hit > 1) {
					let accuracy = move.accuracy;
					const boostTable = Array.from({ length: 13 }, (_, i) => 1 + i / 3);
					if (accuracy !== true) {
						if (!move.ignoreAccuracy) {
							const boosts = this.battle.runEvent('ModifyBoost', pokemon, null, null, { ...pokemon.boosts });
							const boost = this.battle.clampIntRange(boosts['accuracy'], this.battle.dex.currentMod === 'champions' ? -12 : -6, this.battle.dex.currentMod === 'champions' ? 12 : 6);
							if (boost > 0) {
								accuracy *= boostTable[boost];
							} else {
								accuracy /= boostTable[-boost];
							}
						}
						if (!move.ignoreEvasion) {
							const boosts = this.battle.runEvent('ModifyBoost', target, null, null, { ...target.boosts });
							const boost = this.battle.clampIntRange(boosts['evasion'], this.battle.dex.currentMod === 'champions' ? -12 : -6, this.battle.dex.currentMod === 'champions' ? 12 : 6);
							if (boost > 0) {
								accuracy /= boostTable[boost];
							} else if (boost < 0) {
								accuracy *= boostTable[-boost];
							}
						}
					}
					accuracy = this.battle.runEvent('ModifyAccuracy', target, pokemon, move, accuracy);
					if (!move.alwaysHit) {
						accuracy = this.battle.runEvent('Accuracy', target, pokemon, move, accuracy);
						if (accuracy !== true && !this.battle.randomChance(accuracy, 100)) break;
					}
				}

				const moveData = move;
				if (!moveData.flags) moveData.flags = {};

				let moveDamageThisHit;
				// Modifies targetsCopy (which is why it's a copy)
				[moveDamageThisHit, targetsCopy] = this.spreadMoveHit(targetsCopy, pokemon, move, moveData);
				// When Dragon Darts targets two different pokemon, targetsCopy is a length 1 array each hit
				// so spreadMoveHit returns a length 1 damage array
				if (move.smartTarget) {
					moveDamage.push(...moveDamageThisHit);
				} else {
					moveDamage = moveDamageThisHit;
				}

				if (!moveDamage.some(val => val !== false)) break;
				nullDamage = false;

				for (const [i, md] of moveDamage.entries()) {
					if (move.smartTarget && i !== hit - 1) continue;
					// Damage from each hit is individually counted for the
					// purposes of Counter, Metal Burst, and Mirror Coat.
					damage[i] = md === true || !md ? 0 : md;
					// Total damage dealt is accumulated for the purposes of recoil (Parental Bond).
					move.totalDamage += damage[i];
				}
				if (move.mindBlownRecoil) {
					const hpBeforeRecoil = pokemon.hp;
					this.battle.damage(Math.round(pokemon.maxhp / 2), pokemon, pokemon, this.dex.conditions.get(move.id), true);
					move.mindBlownRecoil = false;
					if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
						this.battle.runEvent('EmergencyExit', pokemon, pokemon);
					}
				}
				this.battle.eachEvent('Update');
				if (!pokemon.hp && targets.length === 1) {
					hit++; // report the correct number of hits for multihit moves
					break;
				}
			}
			// hit is 1 higher than the actual hit count
			if (hit === 1) return damage.fill(false);
			if (nullDamage) damage.fill(false);
			this.battle.faintMessages(false, false, !pokemon.hp);
			if (move.multihit && typeof move.smartTarget !== 'boolean' &&
				!(move.hit === 1 && move.multihitType === 'parentalbond')) {
				this.battle.add('-hitcount', targets[0], hit - 1);
			}

			if ((move.recoil || move.id === 'chloroblast') && move.totalDamage) {
				const hpBeforeRecoil = pokemon.hp;
				this.battle.damage(this.calcRecoilDamage(move.totalDamage, move, pokemon), pokemon, pokemon, 'recoil');
				if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
					this.battle.runEvent('EmergencyExit', pokemon, pokemon);
				}
			}

			if (move.struggleRecoil) {
				const hpBeforeRecoil = pokemon.hp;
				let recoilDamage;
				if (this.dex.gen >= 5) {
					recoilDamage = this.battle.clampIntRange(Math.round(pokemon.baseMaxhp / 4), 1);
				} else {
					recoilDamage = this.battle.clampIntRange(this.battle.trunc(pokemon.maxhp / 4), 1);
				}
				this.battle.directDamage(recoilDamage, pokemon, pokemon, { id: 'strugglerecoil' } as Condition);
				if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
					this.battle.runEvent('EmergencyExit', pokemon, pokemon);
				}
			}

			// smartTarget messes up targetsCopy, but smartTarget should in theory ensure that targets will never fail, anyway
			if (move.smartTarget) {
				targetsCopy = targets.slice(0);
			}

			for (const [i, target] of targetsCopy.entries()) {
				if (target && pokemon !== target) {
					target.gotAttacked(move, moveDamage[i] as number | false | undefined, pokemon);
					if (typeof moveDamage[i] === 'number') {
						target.timesAttacked += move.smartTarget ? 1 : hit - 1;
					}
				}
			}

			if (move.ohko && !targets[0].hp) this.battle.add('-ohko');

			if (!damage.some(val => !!val || val === 0)) return damage;

			this.battle.eachEvent('Update');

			this.afterMoveSecondaryEvent(targetsCopy.filter(val => !!val), pokemon, move);

			if (!(move.hasSheerForce && pokemon.hasAbility('sheerforce'))) {
				for (const [i, d] of damage.entries()) {
					// There are no multihit spread moves, so it's safe to use move.totalDamage for multihit moves
					// The previous check was for `move.multihit`, but that fails for Dragon Darts
					const curDamage = targets.length === 1 ? move.totalDamage : d;
					if (typeof curDamage === 'number' && targets[i].hp) {
						const targetHPBeforeDamage = (targets[i].hurtThisTurn || 0) + curDamage;
						if (targets[i].hp <= targets[i].maxhp / 2 && targetHPBeforeDamage > targets[i].maxhp / 2) {
							this.battle.runEvent('EmergencyExit', targets[i], pokemon);
						}
					}
				}
			}

			return damage;
		},
	},
};
