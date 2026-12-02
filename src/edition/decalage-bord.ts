// Décaler tout un bord (une limite courbe de plusieurs points) d'une distance, en gardant sa forme.
//
// Chaque point du bord se décale le long de la bissectrice (comme les lignes de guidage courbes) ;
// les deux bouts glissent le long des limites voisines, hors du bord, pour que celles-ci gardent
// leur direction (comme « Décaler » une limite, règle 2). Un point du bord commun avec une autre
// parcelle bouge aussi chez elle (règle 1).

import { courbeDecalee } from '../geometrie/guidage';
import { aireSignee, intersection, planLocal, type XY } from '../geometrie/plan';
import { latLon, sommetsEn, type Etat } from './etat';
import { appliquer, ErreurEdition, sommetsDuBord, type Bord, type Deplacement } from './operations';

/** En dessous de cet angle (degrés), la limite voisine coupe mal le bord décalé : on ne la suit pas. */
const ANGLE_MIN_DEG = 10;

/**
 * Décale le bord de `distance` mètres : positive vers l'extérieur de la parcelle (elle
 * s'agrandit), négative vers l'intérieur.
 */
export function decalerBord(etat: Etat, bord: Bord, distance: number): Etat {
  const x = etat.anneaux[bord.anneau]!;
  const n = x.sommets.length;
  const ids = sommetsDuBord(etat, bord);
  if (ids.length < 2) throw new ErreurEdition('Choisis un bord d’au moins deux points.');
  if (ids.length >= n) throw new ErreurEdition('Le bord ne peut pas faire tout le tour.');
  const plan = planLocal(latLon(x.sommets[bord.debut]!));
  const xy = (i: number): XY => plan.versXY(latLon(x.sommets[i]!));
  const pts = ids.map(xy);

  // L'intérieur de la parcelle est-il à gauche du sens de parcours du bord ?
  const antihoraire = aireSignee(x.sommets.map((_, i) => xy(i))) > 0;
  const interieurAGauche = (antihoraire !== bord.aRebours) !== (x.type === 2);
  const nouveaux = courbeDecalee(pts, interieurAGauche ? -distance : distance);

  // Bouts : à l'intersection du premier (dernier) segment décalé et de la limite voisine.
  const pas = (i: number, sens: 1 | -1) => (i + (bord.aRebours ? -sens : sens) + n) % n;
  const sinMin = Math.sin((ANGLE_MIN_DEG * Math.PI) / 180);
  const bout = (k: number, voisinDuBord: number, dehors: number): XY => {
    const E = pts[k]!;
    const O = xy(dehors);
    const a = nouveaux[k]!;
    const b = nouveaux[voisinDuBord]!;
    const p = intersection(a, [b[0] - a[0], b[1] - a[1]], O, [E[0] - O[0], E[1] - O[1]], sinMin);
    return p ?? a;
  };
  const m = ids.length - 1;
  nouveaux[0] = bout(0, 1, pas(bord.debut, -1));
  nouveaux[m] = bout(m, m - 1, pas(bord.fin, 1));

  const deplacements: Deplacement[] = [];
  ids.forEach((i, k) => {
    const ll = plan.versLatLon(nouveaux[k]!);
    for (const r of sommetsEn(etat, latLon(x.sommets[i]!))) {
      deplacements.push({ anneau: r.anneau, sommet: r.sommet, ll });
    }
  });
  return appliquer(etat, deplacements, []);
}
