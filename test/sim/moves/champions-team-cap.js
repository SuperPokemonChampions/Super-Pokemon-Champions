'use strict';
const assert = require('assert').strict;
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Champions team BST cap', () => {
	it('accepts an adjusted total of 2,600 and rejects 2,601', () => {
		const validator = new TeamValidator('superchampionssingles6v6');
		const dex = Dex.mod('champions');
		const team = names => names.map(name => ({
			species: name, ability: dex.species.get(name).abilities[0], moves: ['quickattack'], level: 50,
		}));
		assert.equal(validator.validateTeam(team(['Pikachu', 'Pikachu', 'Pikachu', 'Mewtwo', 'Lugia', 'Arceus'])), null);
		const problems = validator.validateTeam(team(['Pikachu', 'Pikachu', 'Gengar', 'Articuno', 'Arceus', 'Kartana']));
		assert(problems?.some(problem => problem.includes('2,600') && problem.includes('2601')), JSON.stringify(problems));
	});
});
