import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { tilOppdaterBarnetilleggDTO } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import {
    OppdaterRevurderingInnvilgelseDTO,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { RevurderingInnvilgelseContext } from '~/lib/rammebehandling/context/revurdering/revurderingInnvilgelseSkjemaContext';
import { Nullable } from '~/types/UtilTypes';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';

export const revurderingInnvilgelseTilDTO = (
    skjema: RevurderingInnvilgelseContext,
): Nullable<OppdaterRevurderingInnvilgelseDTO> => {
    const { innvilgelse } = skjema;

    if (!innvilgelse.harValgtPeriode) {
        return null;
    }

    return {
        resultat: RevurderingResultat.INNVILGELSE,
        begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
        fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
        skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
        prioritering: tilOppdaterPrioriteringDTO(
            skjema.erPrioritert,
            skjema.textAreas.prioriteringBegrunnelse.getValue(),
        ),
        innvilgelsesperioder: innvilgelse.innvilgelsesperioder,
        barnetillegg: tilOppdaterBarnetilleggDTO(
            innvilgelse,
            skjema.textAreas.barnetilleggBegrunnelse.getValue(),
        ),
        skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
    };
};
