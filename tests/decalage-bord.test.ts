import { describe, expect, it } from 'vitest';
import { surfaceEtat } from '../src/edition/etat';
import { decalerBord } from '../src/edition/decalage-bord';
import { enMetres, preparer } from './outils';

const arrondi = (pts: number[][]) => pts.map((p) => p.map((v) => Math.round(v * 100) / 100 + 0));

// Rectangle dont le côté est est une courbe de trois segments.
const A = [
  [0, 0],
  [100, 0],
  [103, 20],
  [103, 30],
  [100, 50],
  [0, 50],
] as [number, number][];

describe('décaler tout un bord', () => {
  it('vers l’extérieur : chaque point s’éloigne de 1 m, les bouts restent sur les côtés voisins', () => {
    const { etat } = preparer({ A });
    const bord = { anneau: 0, debut: 1, fin: 4, aRebours: false };
    const e = decalerBord(etat, bord, 1);
    const p = arrondi(enMetres(e, 0));
    // Les bouts glissent le long des côtés nord et sud (y = 0 et y = 50).
    expect(p[1]![1]).toBe(0);
    expect(p[4]![1]).toBe(50);
    expect(p[1]![0]).toBeGreaterThan(100.9);
    // Les points du milieu s'écartent de 1 m vers l'est.
    expect(p[2]![0]).toBeGreaterThan(103.9);
    expect(p[3]![0]).toBeGreaterThan(103.9);
    // Le reste ne bouge pas.
    expect(p[0]).toEqual([0, 0]);
    expect(p[5]).toEqual([0, 50]);
    // Environ 1 m × 50 m de plus.
    expect(surfaceEtat(e, 0) - surfaceEtat(etat, 0)).toBeGreaterThan(48);
    expect(surfaceEtat(e, 0) - surfaceEtat(etat, 0)).toBeLessThan(54);
  });

  it('bord choisi à rebours et vers l’intérieur : la parcelle rétrécit', () => {
    const { etat } = preparer({ A });
    const bord = { anneau: 0, debut: 4, fin: 1, aRebours: true };
    const e = decalerBord(etat, bord, -1);
    expect(surfaceEtat(etat, 0) - surfaceEtat(e, 0)).toBeGreaterThan(48);
  });

  it('bord commun : le voisin suit, mêmes points', () => {
    const { etat } = preparer({
      A,
      B: [
        [100, 0],
        [200, 0],
        [200, 50],
        [100, 50],
        [103, 30],
        [103, 20],
      ],
    });
    const e = decalerBord(etat, { anneau: 0, debut: 1, fin: 4, aRebours: false }, 1);
    const total = surfaceEtat(etat, 0) + surfaceEtat(etat, 1);
    expect(surfaceEtat(e, 0) + surfaceEtat(e, 1)).toBeCloseTo(total, 0);
    expect(arrondi(enMetres(e, 1)).slice(4)).toEqual(arrondi(enMetres(e, 0)).slice(2, 4).reverse());
  });
});
