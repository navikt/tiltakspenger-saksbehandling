import { ValideringResultat } from '~/lib/rammebehandling/typer/Validering';
import { RevurderingForlengelse } from '~/lib/rammebehandling/typer/Revurdering';
import { RevurderingForlengelseContext } from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { validerInnvilgelse } from '~/lib/rammebehandling/felles/validering/validerInnvilgelse';
import {
    hentInnvilgedePerioder,
    Innvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import { erVidereførtFraVedtaket } from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { formaterDatotekst, formaterPeriode, forrigeDag, nesteDag } from '~/utils/date';
import { hentLagretV1SomIkkeKanEndres } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { periodiserBarnetilleggFraBarn } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggBarnUtils';
import { barnetilleggFørBehandlingIPeriode } from '~/lib/rammebehandling/felles/barnetillegg/utils/hentBarnetilleggFraVedtakTidslinje';
import { BarnetilleggPeriode } from '~/lib/rammebehandling/typer/Barnetillegg';
import { erDatoIPeriode } from '~/utils/periode';
import { MedPeriode, Periode } from '~/types/Periode';
import { Dato } from '~/types/DatoTid';
import { Nullable } from '~/types/UtilTypes';

export const revurderingForlengelseValidering = (
    behandling: RevurderingForlengelse,
    skjema: RevurderingForlengelseContext,
    sak: SakProps,
): ValideringResultat => {
    const { innvilgelse, forlengesFraOgMed } = skjema;

    if (!innvilgelse.harValgtPeriode) {
        return {
            errors: ['Du må velge hvilke tiltak vedtaket skal forlenges for.'],
            warnings: [],
        };
    }

    if (
        innvilgelse.innvilgelsesperioder.tiltak.some(
            (it) =>
                it.erReversertOpphør ||
                !behandling.tiltaksdeltakelserIVedtaket.some(
                    (iVedtaket) => iVedtaket.internDeltakelseId === it.internDeltakelseId,
                ),
        )
    ) {
        return {
            errors: ['Vedtaket kan bare forlenges for tiltakene i vedtaket.'],
            warnings: [],
        };
    }

    // Hvert tiltak forlenges sammenhengende fra dagen etter at det sist var innvilget, se hentPerioderSomForlenges.
    // Forlengelsen samlet må også være sammenhengende, og starte senest dagen etter vedtaket.
    // Starter den tidligere, videreføres tiltakene i vedtaket fra samme dag, se medVidereførteTiltaksperioder.
    const innvilgedePerioder = hentInnvilgedePerioder(innvilgelse.innvilgelsesperioder);
    const errors: string[] = [];

    if ((innvilgedePerioder.at(0)?.periode.fraOgMed ?? forlengesFraOgMed) > forlengesFraOgMed) {
        errors.push(
            `Forlengelsen må starte senest ${formaterDatotekst(forlengesFraOgMed)}, dagen etter vedtaket som forlenges.`,
        );
    }

    if (innvilgedePerioder.length > 1) {
        errors.push('Forlengelsen kan ikke ha hull. Minst ett tiltak må dekke hver dag.');
    }

    if (forlengerTiltakSomIkkeKanForlenges(behandling, innvilgelse.innvilgelsesperioder)) {
        errors.push(
            'Forlengelsen gjelder et tiltak som ikke varer lenger enn det er innvilget i vedtaket. Velg bort tiltaket, eller oppdater saksopplysningene.',
        );
    }

    const videreførtPeriode = hentVidereførtPeriode(innvilgedePerioder, forlengesFraOgMed);

    if (
        skjema.harEndretBarnetillegg &&
        videreførtPeriode &&
        !hentLagretV1SomIkkeKanEndres(behandling, skjema.erReadonly) &&
        !erLiktVedtaket(
            innvilgelse.harBarnetillegg
                ? periodiserBarnetilleggFraBarn(
                      innvilgelse.valgteBarn,
                      innvilgedePerioder.map((it) => it.periode),
                  )
                : [],
            barnetilleggFørBehandlingIPeriode(sak, behandling, videreførtPeriode),
            videreførtPeriode,
        )
    ) {
        errors.push(
            `Barnetillegget i ${formaterPeriode(videreførtPeriode)} videreføres fra vedtaket som forlenges, og kan ikke endres.`,
        );
    }

    // Barnetillegget saksbehandler ikke har valgt selv, utleder backend på nytt når behandlingen lagres.
    const validering = validerInnvilgelse(sak, behandling, skjema, {
        validerBarnetillegg: skjema.harEndretBarnetillegg,
    });

    return { ...validering, errors: [...errors, ...validering.errors] };
};

// Delen av forlengelsen før dagen etter vedtaket, der vedtaket videreføres.
const hentVidereførtPeriode = (
    innvilgedePerioder: MedPeriode[],
    forlengesFraOgMed: Dato,
): Nullable<Periode> => {
    const fraOgMed = innvilgedePerioder.at(0)?.periode.fraOgMed;

    return fraOgMed && fraOgMed < forlengesFraOgMed
        ? { fraOgMed, tilOgMed: forrigeDag(forlengesFraOgMed) }
        : null;
};

/**
 * Om antall barn er likt barnetillegget i vedtaket på hver dag i perioden, der dager uten barnetillegg regnes som 0 barn.
 * Tilsvarer valideringen i backend.
 */
export const erLiktVedtaket = (
    barnetillegg: BarnetilleggPeriode[],
    vedtaketsBarnetillegg: BarnetilleggPeriode[],
    periode: Periode,
): boolean => {
    const antallBarn = (periodisering: BarnetilleggPeriode[], dato: Dato) =>
        periodisering.find((it) => erDatoIPeriode(dato, it.periode))?.antallBarn ?? 0;

    // Antall barn endrer seg bare fra en periode starter eller dagen etter den slutter.
    return [...barnetillegg, ...vedtaketsBarnetillegg]
        .flatMap(({ periode }) => [periode.fraOgMed, nesteDag(periode.tilOgMed)])
        .concat(periode.fraOgMed)
        .filter((dato) => erDatoIPeriode(dato, periode))
        .every(
            (dato) => antallBarn(barnetillegg, dato) === antallBarn(vedtaketsBarnetillegg, dato),
        );
};

// Saksopplysningene kan ha endret seg etter at forlengelsen ble lagret.
// Periodene som videreføres fra vedtaket, er ikke en forlengelse av tiltaket.
export const forlengerTiltakSomIkkeKanForlenges = (
    behandling: RevurderingForlengelse,
    innvilgelsesperioder: Innvilgelsesperioder,
): boolean =>
    innvilgelsesperioder.tiltak.some(
        (tiltak) =>
            tiltak.perioder.some(
                ({ periode }) => !erVidereførtFraVedtaket(behandling, tiltak, periode),
            ) &&
            !behandling.tiltaksdeltakelserIVedtaket.some(
                (it) => it.internDeltakelseId === tiltak.internDeltakelseId && it.kanForlenges,
            ),
    );
