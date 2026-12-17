import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { nonNullish } from '~/utils/object';
import { revurderingStansValidering } from '~/lib/rammebehandling/revurdering/stans/revurderingStansValidering';
import {
    RevurderingResultat,
    OppdaterRevurderingStansDTO,
} from '~/lib/rammebehandling/typer/Revurdering';
import { RevurderingStansContext } from '~/lib/rammebehandling/context/revurdering/revurderingStansSkjemaContext';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';

export const revurderingStansTilDTO = (
    skjema: RevurderingStansContext,
): OppdaterRevurderingStansDTO | null => {
    if (revurderingStansValidering(skjema).errors.length > 0) {
        return null;
    }

    return {
        resultat: RevurderingResultat.STANS,
        begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
        fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
        skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
        prioritering: tilOppdaterPrioriteringDTO(
            skjema.erPrioritert,
            skjema.textAreas.prioriteringBegrunnelse.getValue(),
        ),
        valgteHjemler: skjema.hjemlerForStans,
        ...(skjema.harValgtStansFraFørsteDagSomGirRett
            ? {
                  stansFraOgMed: null,
                  harValgtStansFraFørsteDagSomGirRett: true,
              }
            : {
                  stansFraOgMed: nonNullish(skjema.fraDato),
                  harValgtStansFraFørsteDagSomGirRett: false,
              }),
        skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
    };
};
