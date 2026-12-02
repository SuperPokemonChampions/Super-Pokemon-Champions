export const Conditions: import('../../../sim/dex-conditions').ModdedConditionDataTable = {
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
			if (move.type === 'Water' && target.cureStatus()) {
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
			this.effectState.startTime = this.sample([2, 3, 3]);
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

			this.effectState.startTime = 3;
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
