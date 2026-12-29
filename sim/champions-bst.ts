import type { ModdedDex } from './dex';
import type { PokemonSet } from './teams';

/** Champions team totals use the stronger offensive stat and certain transformed forms. */
export function championsTeamBST(dex: ModdedDex, team: Pick<PokemonSet, 'species' | 'ability' | 'moves'>[]): number {
	return team.reduce((total, set) => {
		const species = dex.species.get(set.species);
		const counted = species.baseSpecies === 'Rayquaza' && set.moves.some(move => dex.moves.get(move).id === 'dragonascent') ?
			dex.species.get('Rayquaza-Mega') :
			species.baseSpecies === 'Palafin' && dex.abilities.get(set.ability).id === 'zerotohero' ?
				dex.species.get('Palafin-Hero') :
				species.baseSpecies === 'Zygarde' && dex.abilities.get(set.ability).id === 'powerconstruct' ?
					dex.species.get('Zygarde-Complete') : species;
		const stats = counted.baseStats;
		const bst = Object.values(stats).reduce((sum, stat) => sum + stat, 0) - Math.min(stats.atk, stats.spa);
		return total + (['Slaking', 'Regigigas', 'Archeops'].includes(species.baseSpecies) ? bst / 2 : bst);
	}, 0);
}
