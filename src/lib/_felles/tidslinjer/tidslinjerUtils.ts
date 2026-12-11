import { TidslinjeResultat } from '~/lib/_felles/tidslinjer/tidslinjeTyper';
import { TimelinePeriodProps } from '@navikt/ds-react';
import { Rammevedtak } from '~/lib/rammebehandling/typer/Rammevedtak';
import { minOgMax, NumberRange } from '~/utils/tall';
import { Periode } from '~/types/Periode';
import { overlappendePeriode, perioderOverlapper, sorterPeriodisering } from '~/utils/periode';

export const erTidslinjeElementInnvilgelse = (r: TidslinjeResultat): boolean => {
    switch (r) {
        case TidslinjeResultat.SØKNADSBEHANDLING_INNVILGELSE:
        case TidslinjeResultat.REVURDERING_INNVILGELSE:
        case TidslinjeResultat.OMGJØRING_INNVILGELSE:
        case TidslinjeResultat.FORLENGELSE:
            return true;
        default:
            return false;
    }
};

export const tidslinjeResultatTekst: Record<TidslinjeResultat, string> = {
    [TidslinjeResultat.STANS]: 'Stanset',
    [TidslinjeResultat.OMGJØRING_OPPHØR]: 'Omgjøring - opphørt',
    [TidslinjeResultat.FORLENGELSE]: 'Forlengelse',
    [TidslinjeResultat.SØKNADSBEHANDLING_INNVILGELSE]: 'Søknadsbehandling - innvilgelse',
    [TidslinjeResultat.REVURDERING_INNVILGELSE]: 'Revurdering - innvilgelse',
    [TidslinjeResultat.OMGJØRING_INNVILGELSE]: 'Omgjøring - innvilgelse',
} as const;

export const tidslinjeResultatStatus: Record<TidslinjeResultat, TimelinePeriodProps['status']> = {
    [TidslinjeResultat.STANS]: 'warning',
    [TidslinjeResultat.OMGJØRING_OPPHØR]: 'danger',
    [TidslinjeResultat.FORLENGELSE]: 'success',
    [TidslinjeResultat.SØKNADSBEHANDLING_INNVILGELSE]: 'success',
    [TidslinjeResultat.REVURDERING_INNVILGELSE]: 'success',
    [TidslinjeResultat.OMGJØRING_INNVILGELSE]: 'success',
} as const;

export type GjeldendeInnvilgelsesperiode = {
    periode: Periode;
    antallDagerPerMeldeperiode: number;
    antallBarn: NumberRange;
};

/**
 * Innvilgelsesperiodene i vedtaket som er gjeldende innenfor tidslinjeperioden, sortert på dato.
 * Backend har allerede slått sammen tilstøtende perioder med samme antall dager per meldeperiode.
 * Antall barn er spennet i de gjeldende barnetilleggsperiodene som overlapper innvilgelsesperioden.
 */
export const hentGjeldendeInnvilgelsesperioder = (
    vedtak: Rammevedtak,
    tidslinjeperiode: Periode,
): GjeldendeInnvilgelsesperiode[] => {
    const antallDagerPerioder = vedtak.innvilgelsesperioder?.antallDagerPerMeldeperiode ?? [];

    return antallDagerPerioder
        .flatMap(({ periode, antallDagerPerMeldeperiode }) =>
            vedtak.gjeldendeInnvilgetPerioder
                .map((gjeldende) => overlappendePeriode(periode, gjeldende))
                .map((overlapp) => overlapp && overlappendePeriode(overlapp, tidslinjeperiode))
                .filter((overlapp) => overlapp !== null)
                .map((overlapp) => ({
                    periode: overlapp,
                    antallDagerPerMeldeperiode,
                    antallBarn: tellAntallBarn(vedtak, overlapp),
                })),
        )
        .toSorted(sorterPeriodisering());
};

const tellAntallBarn = (vedtak: Rammevedtak, periode: Periode): NumberRange => {
    const antallBarn = vedtak.gjeldendeBarnetilleggPerioder
        .filter((bt) => perioderOverlapper(bt.periode, periode))
        .map((bt) => bt.antallBarn);

    return antallBarn.length > 0 ? minOgMax(antallBarn) : { min: 0, max: 0 };
};
