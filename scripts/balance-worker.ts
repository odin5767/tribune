// Fil d'exécution parallèle du banc : simule un monde et renvoie ses mesures.
import { parentPort, workerData } from 'node:worker_threads';
import { runWorld } from './balance-world.ts';

const { seed, seasons, offres } = workerData as { seed: number; seasons: number; offres: boolean };
parentPort!.postMessage(runWorld(seed, seasons, offres));
