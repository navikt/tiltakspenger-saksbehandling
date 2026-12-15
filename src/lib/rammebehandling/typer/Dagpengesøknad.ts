import { Tidspunkt } from '~/types/DatoTid';
import { Nullable } from '~/types/UtilTypes';

export enum DagpengesøknadTilstand {
    INNSENDT = 'INNSENDT',
    UNDER_BEHANDLING = 'UNDER_BEHANDLING',
    FERDIG = 'FERDIG',
    AVBRUTT = 'AVBRUTT',
}

export const dagpengesøknadTilstandTekst: Record<DagpengesøknadTilstand, string> = {
    [DagpengesøknadTilstand.INNSENDT]: 'Innsendt',
    [DagpengesøknadTilstand.UNDER_BEHANDLING]: 'Under behandling',
    [DagpengesøknadTilstand.FERDIG]: 'Ferdig behandlet',
    [DagpengesøknadTilstand.AVBRUTT]: 'Avbrutt',
};

/**
 * En søknad om dagpenger i ny dagpengeløsning.
 * `utfall` er bare satt når søknaden er ferdig behandlet, f.eks. «Innvilgelse» eller «Avslag».
 */
export type Dagpengesøknad = {
    søknadId: string;
    innsendt: Tidspunkt;
    tilstand: DagpengesøknadTilstand;
    utfall: Nullable<string>;
};
