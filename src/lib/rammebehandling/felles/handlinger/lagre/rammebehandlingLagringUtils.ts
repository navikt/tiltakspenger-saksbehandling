import { BehandlingSkjemaContext } from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { OppdaterBehandlingDTO } from '~/lib/rammebehandling/typer/Rammebehandling';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SøknadsbehandlingResultat } from '~/lib/rammebehandling/typer/Søknadsbehandling';
import { søknadsbehandlingTilDTO } from '~/lib/rammebehandling/søknadsbehandling/handlinger/søknadsbehandlingTilDTO';
import { revurderingStansTilDTO } from '~/lib/rammebehandling/revurdering/stans/revurderingStansTilDTO';
import { revurderingInnvilgelseTilDTO } from '~/lib/rammebehandling/revurdering/innvilgelse/revurderingInnvilgelseTilDTO';
import { revurderingForlengelseTilDTO } from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseTilDTO';
import { revurderingOmgjøringTilDTO } from '~/lib/rammebehandling/revurdering/omgjøring/revurderingOmgjøringTilDTO';
import { Nullable } from '~/types/UtilTypes';

// Gir null dersom skjemaet ikke er utfylt nok til at behandlingen kan lagres
export const tilOppdaterBehandlingDTO = (
    skjema: BehandlingSkjemaContext,
): Nullable<OppdaterBehandlingDTO> => {
    switch (skjema.resultat) {
        case SøknadsbehandlingResultat.INNVILGELSE:
        case SøknadsbehandlingResultat.AVSLAG:
        case SøknadsbehandlingResultat.IKKE_VALGT:
            return søknadsbehandlingTilDTO(skjema);
        case RevurderingResultat.STANS:
            return revurderingStansTilDTO(skjema);
        case RevurderingResultat.INNVILGELSE:
            return revurderingInnvilgelseTilDTO(skjema);
        case RevurderingResultat.FORLENGELSE:
            return revurderingForlengelseTilDTO(skjema);
        case RevurderingResultat.OMGJØRING:
        case RevurderingResultat.OMGJØRING_OPPHØR:
        case RevurderingResultat.OMGJØRING_IKKE_VALGT:
            return revurderingOmgjøringTilDTO(skjema);
        case RevurderingResultat.UBESTEMT:
            return null;
    }

    throw new Error(`Ukjent resultat for rammebehandling - ${skjema satisfies never}`);
};
