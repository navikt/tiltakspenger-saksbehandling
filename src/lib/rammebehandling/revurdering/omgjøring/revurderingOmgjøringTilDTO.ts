import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { tilOppdaterBarnetilleggDTO } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { OmgjøringContext } from '~/lib/rammebehandling/context/revurdering/revurderingOmgjøringSkjemaContext';
import { Nullable } from '~/types/UtilTypes';
import {
    RevurderingResultat,
    OppdaterOmgjøringInnvilgelseDTO,
    OppdaterOmgjøringDTO,
    OppdaterOmgjøringOpphørDTO,
    OppdaterOmgjøringIkkeValgtDTO,
} from '~/lib/rammebehandling/typer/Revurdering';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';
import { erFullstendigPeriode } from '~/utils/periode';

export const revurderingOmgjøringTilDTO = (
    skjema: OmgjøringContext,
): Nullable<OppdaterOmgjøringDTO> => {
    const felles = {
        fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
        begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
        skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
        prioritering: tilOppdaterPrioriteringDTO(
            skjema.erPrioritert,
            skjema.textAreas.prioriteringBegrunnelse.getValue(),
        ),
    } satisfies Partial<OppdaterOmgjøringDTO>;

    switch (skjema.resultat) {
        case RevurderingResultat.OMGJØRING: {
            const { innvilgelse, vedtaksperiode, textAreas } = skjema;

            if (!innvilgelse.harValgtPeriode || !erFullstendigPeriode(vedtaksperiode)) {
                return null;
            }

            return {
                ...felles,
                resultat: RevurderingResultat.OMGJØRING,
                innvilgelsesperioder: innvilgelse.innvilgelsesperioder,
                vedtaksperiode,
                barnetillegg: tilOppdaterBarnetilleggDTO(
                    innvilgelse,
                    textAreas.barnetilleggBegrunnelse.getValue(),
                ),
                skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
            } satisfies OppdaterOmgjøringInnvilgelseDTO;
        }

        case RevurderingResultat.OMGJØRING_OPPHØR: {
            const { vedtaksperiode, valgteHjemler } = skjema;

            if (!erFullstendigPeriode(vedtaksperiode)) {
                return null;
            }

            return {
                ...felles,
                resultat: RevurderingResultat.OMGJØRING_OPPHØR,
                vedtaksperiode,
                valgteHjemler,
                skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
            } satisfies OppdaterOmgjøringOpphørDTO;
        }

        case RevurderingResultat.OMGJØRING_IKKE_VALGT: {
            return {
                ...felles,
                resultat: RevurderingResultat.OMGJØRING_IKKE_VALGT,
            } satisfies OppdaterOmgjøringIkkeValgtDTO;
        }
    }
};
