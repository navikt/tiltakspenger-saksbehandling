import { rammebehandlingMedInnvilgelseEllerNull } from '~/lib/rammebehandling/rammebehandlingUtils';
import { Rammebehandling } from '~/lib/rammebehandling/typer/Rammebehandling';
import {
    InnvilgelseForTiltak,
    UgyldigTiltaksdeltakelse,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import { erSammeTiltak } from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { Periode } from '~/types/Periode';
import { perioderErLike, perioderOverlapper, slåSammenPerioder } from '~/utils/periode';
import { Nullable } from '~/types/UtilTypes';
import { formaterPeriode } from '~/utils/date';

// Tiltaksdeltakelsen valideres av backend for de lagrede innvilgelsesperiodene.
// Perioder som er endret i skjemaet, valideres først når de lagres.
// Er de lagrede periodene for tiltaket bare delt opp i skjemaet, som ved forlengelse, gjelder feilen fortsatt for delene.
// Endres bare valget av reversert opphør, er perioden også endret, siden reversert opphør ikke valideres mot tiltaksdeltakelsen.
export const finnUgyldigTiltaksdeltakelse = (
    behandling: Rammebehandling,
    tiltak: InnvilgelseForTiltak,
    periode: Periode,
): Nullable<UgyldigTiltaksdeltakelse> => {
    const lagret =
        rammebehandlingMedInnvilgelseEllerNull(behandling)?.innvilgelsesperioder?.tiltak.find(
            (it) => erSammeTiltak(it, tiltak),
        )?.perioder ?? [];

    const likPeriode = lagret.find((it) => perioderErLike(it.periode, periode));

    if (likPeriode) {
        return likPeriode.ugyldigTiltaksdeltakelse ?? null;
    }

    const erBareDeltOpp = erSammePerioderSammenslått(
        lagret.map((it) => it.periode),
        tiltak.perioder.map((it) => it.periode),
    );

    if (!erBareDeltOpp) {
        return null;
    }

    return (
        lagret.find((it) => it.ugyldigTiltaksdeltakelse && perioderOverlapper(it.periode, periode))
            ?.ugyldigTiltaksdeltakelse ?? null
    );
};

const erSammePerioderSammenslått = (a: Periode[], b: Periode[]): boolean => {
    const sammenslåttA = slåSammenPerioder(a);
    const sammenslåttB = slåSammenPerioder(b);

    return (
        sammenslåttA.length === sammenslåttB.length &&
        sammenslåttA.every((it, index) => perioderErLike(it, sammenslåttB.atNonNull(index)))
    );
};

export const ugyldigTiltaksdeltakelseTekst = (ugyldig: UgyldigTiltaksdeltakelse): string => {
    switch (ugyldig.type) {
        case 'FINNES_IKKE':
            return 'Valgt tiltaksdeltakelse finnes ikke lenger i saksopplysningene';
        case 'KAN_IKKE_INNVILGES':
            return 'Kan ikke innvilge for valgt tiltaksdeltakelse';
        case 'DEKKER_IKKE_PERIODEN':
            return `Innvilgelsesperioden må være innenfor tiltaksdeltakelsens periode (${formaterPeriode(ugyldig.deltakelsesperiode)})`;
    }
};
