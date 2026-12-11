import { Nullable } from '~/types/UtilTypes';
import { Prioritering } from '~/lib/_felles/prioritering/prioriteringTyper';
import {
    BenkBehandling,
    BenkBehandlingMedTilgang,
    BenkBehandlingstype,
    BenkTilgangsvurdering,
} from '../typer/felles';

export const benkBehandlingHarTilgang = (
    behandling: BenkBehandling,
): behandling is BenkBehandlingMedTilgang => {
    return behandling.tilgang.vurdering === BenkTilgangsvurdering.HAR_TILGANG;
};

/**
 * Rammebehandlinger og meldekortbehandlinger kan prioriteres. Backend sorterer de prioriterte radene øverst.
 * Ubehandlede meldekort er prioritert når en korrigering må behandles raskt for å rekke utbetalingen.
 */
export const benkPrioritering = (behandling: BenkBehandling): Nullable<Prioritering> => {
    switch (behandling.type) {
        case BenkBehandlingstype.SØKNADSBEHANDLING:
        case BenkBehandlingstype.REVURDERING:
        case BenkBehandlingstype.MELDEKORTBEHANDLING:
        case BenkBehandlingstype.UBEHANDLET_MELDEKORT:
        case BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL:
            return behandling.prioritering;
        default:
            return null;
    }
};
