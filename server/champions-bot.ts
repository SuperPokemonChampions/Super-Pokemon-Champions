import { RandomPlayerAI } from '../sim/tools/random-player-ai';
import { Dex } from '../sim/dex';
import type { ChoiceRequest } from '../sim/side';
import type { ObjectReadWriteStream } from '../lib/streams';

/** Chooses based only on the opponent's publicly revealed active species. */
export class ChampionsBot extends RandomPlayerAI {
	private readonly dex;
	private opponent = '';
	constructor(stream: ObjectReadWriteStream<string>, format: string) {
		super(stream, {mega: 1});
		this.dex = Dex.forFormat(format);
	}
	override receiveLine(line: string) {
		const parts = line.split('|');
		if (['switch', 'drag', 'detailschange', '-formechange'].includes(parts[1]) && parts[2]?.startsWith('p1a:')) {
			this.opponent = parts[3]?.split(',')[0] || '';
		}
		super.receiveLine(line);
	}
	override chooseMove(active: AnyObject, moves: {choice: string, move: AnyObject}[]): string {
		const opponent = this.dex.species.get(this.opponent);
		if (!opponent.exists) return super.chooseMove(active, moves);
		const score = (entry: {move: AnyObject}) => {
			const move = this.dex.moves.get(entry.move.move);
			if (!move.exists || move.category === 'Status') return -99;
			return this.dex.getImmunity(move.type, opponent.types) ? this.dex.getEffectiveness(move.type, opponent.types) : -3;
		};
		const best = Math.max(...moves.map(score));
		return this.prng.sample(moves.filter(move => score(move) === best)).choice;
	}
	override receiveRequest(request: ChoiceRequest) {
		if (!request.active || request.active.length !== 1 || !request.side || !this.opponent) return super.receiveRequest(request);
		const active = request.active[0];
		const player = request.side.pokemon.find(p => p.active);
		const opponent = this.dex.species.get(this.opponent);
		if (!player || !opponent.exists) return super.receiveRequest(request);
		const score = (id: string) => {
			const move = this.dex.moves.get(id);
			if (!move.exists || move.category === 'Status') return -99;
			if (!this.dex.getImmunity(move.type, opponent.types)) return -3;
			return this.dex.getEffectiveness(move.type, opponent.types);
		};
		const available = active.moves.map((move, i) => ({move, slot: i + 1, score: score(move.id)})).filter(entry => !entry.move.disabled);
		const best = Math.max(-99, ...available.map(entry => entry.score));
		if (best <= -1 && !active.trapped && !active.maybeTrapped) {
			const swaps = request.side.pokemon.map((pokemon, i) => ({pokemon, slot: i + 1}))
				.filter(entry => !entry.pokemon.active && !entry.pokemon.condition.endsWith(' fnt'))
				.filter(entry => entry.pokemon.moves.some(move => score(move) > 0));
			if (swaps.length) return this.choose(`switch ${this.prng.sample(swaps).slot}`);
		}
		if (!available.length) return super.receiveRequest(request);
		const selected = this.prng.sample(available.filter(entry => entry.score === best));
		let choice = `move ${selected.slot}`;
		if (active.canZMove?.[selected.slot - 1]) choice += ' zmove';
		else if (active.canMegaEvo) choice += ' mega';
		else if (active.canMegaEvoX) choice += ' megax';
		else if (active.canMegaEvoY) choice += ' megay';
		const health = /^(\d+)\/(\d+)/.exec(player.condition);
		if (active.canDodge && !active.dodgeActive && health && Number(health[1]) * 2 <= Number(health[2]) && this.prng.random() < 0.5) choice += ' dodge';
		this.choose(choice);
	}
}
