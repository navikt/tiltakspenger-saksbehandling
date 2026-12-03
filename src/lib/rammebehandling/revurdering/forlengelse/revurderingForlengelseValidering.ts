import { ValideringResultat } from '~/lib/rammebehandling/typer/Validering';
import { RevurderingForlengelse } from '~/lib/rammebehandling/typer/Revurdering';
import { RevurderingForlengelseContext } from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { validerInnvilgelse } from '~/lib/rammebehandling/felles/validering/validerInnvilgelse';

export const revurderingForlengelseValidering = (
    behandling: RevurderingForlengelse,
    skjema: RevurderingForlengelseContext,
    sak: SakProps,
): ValideringResultat => {
    const { tiltaksdeltakelser } = skjema;

    if (
        tiltaksdeltakelser.length === 0 ||
        tiltaksdeltakelser.some(
            (it) => !behandling.tiltaksdeltakelserSomKanForlenges.includes(it.internDeltakelseId),
        )
    ) {
        return {
            errors: ['Du må velge hvilke tiltak vedtaket skal forlenges for.'],
            warnings: [],
        };
    }

    if (
        !skjema.innvilgelse.harValgtPeriode ||
        tiltaksdeltakelser.some((it) => it.tilOgMed === undefined)
    ) {
        return {
            errors: ['Du må velge hvilken dato hvert tiltak skal forlenges til og med.'],
            warnings: [],
        };
    }

    if (tiltaksdeltakelser.some((it) => it.tilOgMed && it.tilOgMed < skjema.forlengesFraOgMed)) {
        return {
            errors: ['Til og med-datoen kan ikke være før forlengelsen starter.'],
            warnings: [],
        };
    }

    // Barnetillegget saksbehandler ikke har valgt selv, utleder backend på nytt når behandlingen lagres.
    return validerInnvilgelse(sak, behandling, skjema, {
        validerBarnetillegg: skjema.harEndretBarnetillegg,
    });
};
