import { describe, expect, test } from '@jest/globals';
import {
    erTidslinjeElementInnvilgelse,
    hentGjeldendeInnvilgelsesperioder,
} from '~/lib/_felles/tidslinjer/tidslinjerUtils';
import { TidslinjeResultat } from '~/lib/_felles/tidslinjer/tidslinjeTyper';
import {
    antallDager,
    barnetilleggPeriode,
    innvilgelsesperiode,
    periode,
    rammevedtak,
} from '~test/rammebehandling';

const vedtaksperiode = periode('2025-01-01', '2025-06-30');

describe('erTidslinjeElementInnvilgelse', () => {
    test('innvilgelser fra søknadsbehandling, revurdering og omgjøring regnes som innvilgelse', () => {
        expect(erTidslinjeElementInnvilgelse(TidslinjeResultat.SØKNADSBEHANDLING_INNVILGELSE)).toBe(
            true,
        );
        expect(erTidslinjeElementInnvilgelse(TidslinjeResultat.REVURDERING_INNVILGELSE)).toBe(true);
        expect(erTidslinjeElementInnvilgelse(TidslinjeResultat.OMGJØRING_INNVILGELSE)).toBe(true);
    });

    test('stans og opphør regnes ikke som innvilgelse', () => {
        expect(erTidslinjeElementInnvilgelse(TidslinjeResultat.STANS)).toBe(false);
        expect(erTidslinjeElementInnvilgelse(TidslinjeResultat.OMGJØRING_OPPHØR)).toBe(false);
    });
});

describe('hentGjeldendeInnvilgelsesperioder', () => {
    const innvilgelse = {
        tiltak: [innvilgelsesperiode(vedtaksperiode)],
        antallDagerPerMeldeperiode: [
            antallDager(periode('2025-01-01', '2025-03-31'), 6),
            antallDager(periode('2025-04-01', '2025-06-30'), 10),
        ],
    };

    test('gir hver innvilgelsesperiode med sitt antall dager og antall barn', () => {
        const vedtak = rammevedtak('vedtak_1', vedtaksperiode, {
            innvilgelsesperioder: innvilgelse,
            gjeldendeBarnetilleggPerioder: [
                barnetilleggPeriode(2, periode('2025-01-01', '2025-02-28')),
                barnetilleggPeriode(1, periode('2025-03-01', '2025-03-31')),
                barnetilleggPeriode(0, periode('2025-04-01', '2025-06-30')),
            ],
        });

        expect(hentGjeldendeInnvilgelsesperioder(vedtak, vedtaksperiode)).toEqual([
            {
                periode: periode('2025-01-01', '2025-03-31'),
                antallDagerPerMeldeperiode: 6,
                antallBarn: { min: 1, max: 2 },
            },
            {
                periode: periode('2025-04-01', '2025-06-30'),
                antallDagerPerMeldeperiode: 10,
                antallBarn: { min: 0, max: 0 },
            },
        ]);
    });

    test('krymper til tidslinjeperioden og de gjeldende innvilgede periodene', () => {
        const vedtak = rammevedtak('vedtak_1', vedtaksperiode, {
            innvilgelsesperioder: innvilgelse,
            gjeldendeInnvilgetPerioder: [
                periode('2025-01-01', '2025-01-31'),
                periode('2025-03-01', '2025-06-30'),
            ],
            gjeldendeBarnetilleggPerioder: [],
        });

        expect(
            hentGjeldendeInnvilgelsesperioder(vedtak, periode('2025-01-15', '2025-04-30')),
        ).toEqual([
            {
                periode: periode('2025-01-15', '2025-01-31'),
                antallDagerPerMeldeperiode: 6,
                antallBarn: { min: 0, max: 0 },
            },
            {
                periode: periode('2025-03-01', '2025-03-31'),
                antallDagerPerMeldeperiode: 6,
                antallBarn: { min: 0, max: 0 },
            },
            {
                periode: periode('2025-04-01', '2025-04-30'),
                antallDagerPerMeldeperiode: 10,
                antallBarn: { min: 0, max: 0 },
            },
        ]);
    });

    test('vedtak uten innvilgelsesperioder (f.eks. stans) gir ingen perioder', () => {
        expect(
            hentGjeldendeInnvilgelsesperioder(
                rammevedtak('vedtak_1', vedtaksperiode, { innvilgelsesperioder: null }),
                vedtaksperiode,
            ),
        ).toEqual([]);
    });
});
