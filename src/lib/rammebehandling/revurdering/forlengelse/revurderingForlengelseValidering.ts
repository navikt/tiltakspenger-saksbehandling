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
import { formaterDatotekst } from '~/utils/date';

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

    // Hvert tiltak kan ha hull, men forlengelsen samlet må være sammenhengende, og starte senest dagen etter vedtaket.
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

    // Barnetillegget saksbehandler ikke har valgt selv, utleder backend på nytt når behandlingen lagres.
    const validering = validerInnvilgelse(sak, behandling, skjema, {
        validerBarnetillegg: skjema.harEndretBarnetillegg,
    });

    return { ...validering, errors: [...errors, ...validering.errors] };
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
