export const Conditions: import('../../../sim/dex-conditions').ModdedConditionDataTable = {
	sandstorm: {
		inherit: true,
		onWeather(target) { if (!target.hasMove('sandstorm')) this.damage(target.baseMaxhp / 12); },
	},
	hail: {
		inherit: true,
		onWeather(target) { if (!target.hasMove('hail') && !target.hasMove('snowscape')) this.damage(target.baseMaxhp / 8); },
	},
	focusenergynext: { name: 'focusenergynext', noCopy: true },
	primordialsea: { inherit: true, duration: 5 },
	desolateland: { inherit: true, duration: 5 },
	deltastream: { inherit: true, duration: 5 },
	confusion: {
		inherit: true,
		onStart(target, source, sourceEffect) {
			if (sourceEffect?.id === 'lockedmove') this.add('-start', target, 'confusion', '[fatigue]');
			else if (sourceEffect?.effectType === 'Ability') this.add('-start', target, 'confusion', '[from] ability: ' + sourceEffect.name, `[of] ${source}`);
			else this.add('-start', target, 'confusion');
			this.effectState.time = this.random(5, 7);
		},
	},
	championsguardpriority: {
		name: 'championsguardpriority', duration: 2, noCopy: true,
		onEnd(pokemon) { pokemon.shouldPriority = undefined; },
	},
	howlcrit: {
		name: 'howlcrit', noCopy: true,
		onStart(pokemon) {
			this.effectState.stages = 1;
			this.add('-message', `${pokemon.name}'s critical-hit rate rose by 1 stage!`);
		},
		onRestart(pokemon) {
			if (this.effectState.stages >= 4) return false;
			this.effectState.stages++;
			this.add('-message', `${pokemon.name}'s critical-hit rate rose by 1 stage!`);
		},
		onModifyCritRatio(critRatio) { return critRatio + this.effectState.stages; },
	},
	trapped: {
		inherit: true,
		onStart(target) {
			this.add('-activate', target, 'trapped');
			if (['block', 'meanlook'].includes(this.effectState.sourceEffect?.id)) this.effectState.duration = 5;
		},
		onEnd(target) { this.add('-end', target, 'trapped'); },
	},
	partiallytrapped: {
		inherit: true,
		durationCallback(target, source, effect) {
			if (effect && ['bind', 'infestation', 'sandtomb', 'whirlpool', 'wrap'].includes(effect.id)) return this.random(3, 5);
			if (source?.hasItem('gripclaw')) return 8;
			return this.random(5, 7);
		},
		onStart(pokemon, source) {
			this.add('-activate', pokemon, 'move: ' + this.effectState.sourceEffect, `[of] ${source}`);
			this.effectState.boundDivisor = this.effectState.sourceEffect.id === 'infestation' ? (source.hasItem('bindingband') ? 6 : 12) : source.hasItem('bindingband') ? 6 : 8;
		},
	},
	deepfog: {
		name: 'Deep Fog',
		effectType: 'Weather',
		duration: 5,
		onStart() { this.add('-weather', 'Deep Fog'); },
		onWeather() {},
	},
	brn: {
		inherit: true,
		onResidualOrder: 0,
		onResidual(pokemon) {
			if (this.field.isWeather('raindance')) {
				if (pokemon.cureStatus()) this.add('-message', `${pokemon.name}'s burn was healed by the rain.`);
				return;
			}
			this.damage(pokemon.baseMaxhp / 12);
		},
		onDamagingHit(damage, target, source, move) {
			if (move.type === 'Water' && move.id !== 'scald' && target.cureStatus()) {
				this.add('-message', `${target.name}'s burn was healed by ${move.name}.`);
			}
		},
	},
	flinch: {
		inherit: true,
		duration: 2,
		onBeforeMove(pokemon) {
			this.add('cant', pokemon, 'flinch');
			this.runEvent('Flinch', pokemon);
			pokemon.removeVolatile('flinch');
			return false;
		},
	},
	drowsy: {
		name: 'Drowsy',
		duration: 2,
		onStart(target) {
			this.add('-start', target, 'Drowsy');
		},
		onResidualOrder: 22,
		onResidual(target) {
			if (target.status || !target.isActive) return;
			target.trySetStatus('slp', target, this.dex.moves.get('direclaw') as ActiveMove);
		},
	},
	par: {
		inherit: true,
		onBeforeMove(pokemon) {
			if (this.randomChance(1, 8)) {
				this.add('cant', pokemon, 'par');
				return false;
			}
		},
	},
	slp: {
		inherit: true,
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add('-status', target, 'slp', '[from] ability: ' + sourceEffect.name, `[of] ${source}`);
			} else if (sourceEffect && sourceEffect.effectType === 'Move') {
				this.add('-status', target, 'slp', `[from] move: ${sourceEffect.name}`);
			} else {
				this.add('-status', target, 'slp');
			}

			// 1/3 chance for a Pokemon to wake up on turn 2
			this.effectState.startTime = this.random(2, 5);
			this.effectState.time = this.effectState.startTime;

			if (target.removeVolatile('nightmare')) {
				this.add('-end', target, 'Nightmare', '[silent]');
			}
		},
	},
	frz: {
		inherit: true,
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add('-status', target, 'frz', '[from] ability: ' + sourceEffect.name, `[of] ${source}`);
			} else {
				this.add('-status', target, 'frz');
			}
			if (target.species.name === 'Shaymin-Sky' && target.baseSpecies.baseSpecies === 'Shaymin') {
				target.formeChange('Shaymin', this.effect, true);
			}

			this.effectState.startTime = 4;
			this.effectState.time = this.effectState.startTime;
		},
		onBeforeMove(pokemon, target, move) {
			if (move.flags['defrost'] && !(move.id === 'burnup' && !pokemon.hasType('Fire'))) return;
			pokemon.statusState.time--;
			if (pokemon.statusState.time <= 0 || this.randomChance(1, 4)) {
				pokemon.cureStatus();
				return;
			}
			this.add('cant', pokemon, 'frz');
			return false;
		},
	},
};
