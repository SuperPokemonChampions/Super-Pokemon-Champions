'use strict';
const assert = require('assert').strict;
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Champions team BST cap', () => {
	it('accepts an adjusted total of 2,700 and rejects 2,701', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const dex = Dex.mod('champions');
		const team = names => names.map(name => ({
			species: name, ability: dex.species.get(name).abilities[0], moves: ['quickattack'], level: 50,
		}));
		assert.equal(validator.validateTeam(team(['Tangela', 'Pikachu', 'Pikachu', 'Mewtwo', 'Lugia', 'Arceus'])), null);
		const problems = validator.validateTeam(team(['Tangela', 'Pikachu', 'Gengar', 'Togekiss', 'Arceus', 'Kartana']));
		assert(problems?.some(problem => problem.includes('2,700') && problem.includes('2701')), JSON.stringify(problems));
	});
});
