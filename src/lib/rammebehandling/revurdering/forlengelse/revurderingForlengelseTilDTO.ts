import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { tilOppdaterBarnetilleggDTO } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import {
    OppdaterRevurderingForlengelseDTO,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { RevurderingForlengelseContext } from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { Nullable } from '~/types/UtilTypes';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';

export const revurderingForlengelseTilDTO = (
    skjema: RevurderingForlengelseContext,
): Nullable<OppdaterRevurderingForlengelseDTO> => {
    const { innvilgelse, harEndretBarnetillegg } = skjema;

    if (!innvilgelse.harValgtPeriode) {
        return null;
    }

    return {
        resultat: RevurderingResultat.FORLENGELSE,
        innvilgelsesperioder: innvilgelse.innvilgelsesperioder,
        begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
        fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
        skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
        prioritering: tilOppdaterPrioriteringDTO(
            skjema.erPrioritert,
            skjema.textAreas.prioriteringBegrunnelse.getValue(),
        ),
        // Null betyr at backend utleder barnetillegget fra vedtaket som forlenges.
        barnetillegg: harEndretBarnetillegg
            ? tilOppdaterBarnetilleggDTO(
                  innvilgelse,
                  skjema.textAreas.barnetilleggBegrunnelse.getValue(),
              )
            : null,
        skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
    };
};
