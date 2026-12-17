import { tilSkalJournalføreNotatDTO } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { tilOppdaterBarnetilleggDTO } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import {
    SøknadsbehandlingResultat,
    OppdaterSøknadsbehandlingAvslagDTO,
    OppdaterSøknadsbehandlingIkkeValgtDTO,
    OppdaterSøknadsbehandlingInnvilgelseDTO,
    OppdaterSøknadsbehandlingDTO,
} from '~/lib/rammebehandling/typer/Søknadsbehandling';
import { SøknadsbehandlingSkjemaContext } from '~/lib/rammebehandling/context/søknadsbehandling/søknadsbehandlingSkjemaContext';
import { Nullable } from '~/types/UtilTypes';
import { tilOppdaterPrioriteringDTO } from '~/lib/_felles/prioritering/prioriteringUtils';

export const søknadsbehandlingTilDTO = (
    skjema: SøknadsbehandlingSkjemaContext,
): Nullable<OppdaterSøknadsbehandlingDTO> => {
    const { resultat } = skjema;

    switch (resultat) {
        case SøknadsbehandlingResultat.INNVILGELSE: {
            const { innvilgelse, textAreas } = skjema;

            if (!innvilgelse.harValgtPeriode) {
                return null;
            }

            const { innvilgelsesperioder } = innvilgelse;

            return {
                begrunnelseVilkårsvurdering: textAreas.begrunnelse.getValue(),
                fritekstTilVedtaksbrev: textAreas.brevtekst.getValue(),
                skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
                prioritering: tilOppdaterPrioriteringDTO(
                    skjema.erPrioritert,
                    skjema.textAreas.prioriteringBegrunnelse.getValue(),
                ),
                innvilgelsesperioder,
                barnetillegg: tilOppdaterBarnetilleggDTO(
                    innvilgelse,
                    skjema.textAreas.barnetilleggBegrunnelse.getValue(),
                ),
                resultat: SøknadsbehandlingResultat.INNVILGELSE,
                skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
            } satisfies OppdaterSøknadsbehandlingInnvilgelseDTO;
        }

        case SøknadsbehandlingResultat.AVSLAG: {
            return {
                avslagsgrunner: skjema.avslagsgrunner,
                begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
                fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
                skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
                prioritering: tilOppdaterPrioriteringDTO(
                    skjema.erPrioritert,
                    skjema.textAreas.prioriteringBegrunnelse.getValue(),
                ),
                resultat: SøknadsbehandlingResultat.AVSLAG,
                skalSendeVedtaksbrev: skjema.skalSendeVedtaksbrev,
            } satisfies OppdaterSøknadsbehandlingAvslagDTO;
        }

        case SøknadsbehandlingResultat.IKKE_VALGT: {
            return {
                begrunnelseVilkårsvurdering: skjema.textAreas.begrunnelse.getValue(),
                fritekstTilVedtaksbrev: skjema.textAreas.brevtekst.getValue(),
                skalJournalføreNotat: tilSkalJournalføreNotatDTO(skjema),
                prioritering: tilOppdaterPrioriteringDTO(
                    skjema.erPrioritert,
                    skjema.textAreas.prioriteringBegrunnelse.getValue(),
                ),
                resultat: SøknadsbehandlingResultat.IKKE_VALGT,
            } satisfies OppdaterSøknadsbehandlingIkkeValgtDTO;
        }
    }

    throw new Error(`Ugyldig resultat for søknadsbehandling vedtak - ${resultat satisfies never}`);
};
