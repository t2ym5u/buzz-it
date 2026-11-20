/**
 * Estimation du décalage entre l'horloge locale et celle du serveur.
 *
 * À chaque ping, on note l'heure locale d'envoi t0 et de réception t1 ;
 * le serveur répond avec son heure S. En supposant un trajet symétrique :
 *   heure serveur ≈ heure locale + (S - (t0 + t1) / 2)
 * On garde l'échantillon au plus petit aller-retour (le moins bruité) parmi
 * les plus récents.
 *
 * L'horloge locale est performance.timeOrigin + performance.now() : monotone,
 * insensible aux changements d'heure du téléphone.
 */
const SAMPLES_KEPT = 8;

export const localNow = () => performance.timeOrigin + performance.now();

export class ServerClock {
	samples = [];

	addSample(t0, t1, server) {
		this.samples.push({ rtt: t1 - t0, offset: server - (t0 + t1) / 2 });
		if (this.samples.length > SAMPLES_KEPT) this.samples.shift();
	}

	get synced() {
		return this.samples.length > 0;
	}

	get offset() {
		if (!this.synced) return 0;
		return this.samples.reduce((best, s) => (s.rtt < best.rtt ? s : best)).offset;
	}

	/** Heure courante estimée sur l'horloge du serveur. */
	now() {
		return localNow() + this.offset;
	}
}
