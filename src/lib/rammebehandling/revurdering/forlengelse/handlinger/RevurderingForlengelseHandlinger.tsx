import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { tilOppdaterBarnetilleggDTO } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { RammebehandlingHandlinger } from '~/lib/rammebehandling/felles/handlinger/RammebehandlingHandlinger';
import { useHentBehandlingLagringProps } from '~/lib/rammebehandling/felles/handlinger/lagre/useHentBehandlingLagringProps';
import {
    OppdaterRevurderingForlengelseDTO,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import {
    RevurderingForlengelseContext,
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { revurderingForlengelseValidering } from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseValidering';
import { Nullable } from '~/types/UtilTypes';
import { useSak } from '~/lib/sak/SakContext';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';

export const RevurderingForlengelseHandlinger = () => {
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const { sak } = useSak();

    const lagringProps = useHentBehandlingLagringProps({
        hentDTO: () => tilDTO(skjema),
        skjema,
        validerSkjema: () => revurderingForlengelseValidering(behandling, skjema, sak),
    });

    return <RammebehandlingHandlinger behandling={behandling} lagringProps={lagringProps} />;
};

const tilDTO = (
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
