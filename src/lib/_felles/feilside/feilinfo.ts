import { FetcherError, feilnavn } from '~/utils/fetch/fetch';
import { Nullable } from '~/types/UtilTypes';

export type Feilkategori =
    | 'tidsavbrudd'
    | 'nettverksfeil'
    | 'ikke_innlogget'
    | 'ingen_tilgang'
    | 'ikke_funnet'
    | 'serverfeil'
    | 'ukjent';

/**
 * Informasjon om en feil som stoppet innlastingen av en side. Sendes som page-props,
 * så alle felter må være serialiserbare (null i stedet for undefined).
 */
export type Feilinfo = {
    kategori: Feilkategori;
    status: Nullable<number>;
    kode: Nullable<string>;
    melding: Nullable<string>;
    endepunkt: Nullable<string>;
    side: Nullable<string>;
    tidspunkt: string;
    traceId: Nullable<string>;
};

export const finnFeilkategori = (error: unknown): Feilkategori => {
    if (feilnavn(error) === 'TimeoutError') {
        return 'tidsavbrudd';
    }

    if (!(error instanceof FetcherError)) {
        return 'ukjent';
    }

    if (error.kode === 'tidsavbrudd') {
        return 'tidsavbrudd';
    }
    if (error.kode === 'nettverksfeil') {
        return 'nettverksfeil';
    }

    const { status } = error;

    if (status === undefined) {
        return 'ukjent';
    }
    if (status === 401) {
        return 'ikke_innlogget';
    }
    if (status === 403) {
        return 'ingen_tilgang';
    }
    if (status === 404) {
        return 'ikke_funnet';
    }
    if (status === 504) {
        return 'tidsavbrudd';
    }
    if (status === 502 || status === 503) {
        return 'nettverksfeil';
    }
    if (status >= 500) {
        return 'serverfeil';
    }

    return 'ukjent';
};

export const lagFeilinfo = (
    error: unknown,
    kontekst: { side: Nullable<string>; traceId: Nullable<string>; tidspunkt?: Date },
): Feilinfo => {
    const fetcherError = error instanceof FetcherError ? error : null;

    return {
        kategori: finnFeilkategori(error),
        status: fetcherError?.status ?? null,
        kode: fetcherError?.kode ?? null,
        melding: error instanceof Error ? error.message || error.name : String(error),
        endepunkt: fetcherError?.endepunkt ?? null,
        side: kontekst.side,
        tidspunkt: (kontekst.tidspunkt ?? new Date()).toISOString(),
        traceId: kontekst.traceId,
    };
};

/** HTTP-statusen siden bør svare med når den viser feilen */
export const httpStatusForFeil = (feil: Feilinfo): number =>
    feil.status !== null && feil.status >= 400 ? feil.status : 500;

/** Teknisk informasjon som tekst, til visning og kopiering til utviklerteamet */
export const tekniskFeilinfoSomTekst = (feil: Feilinfo): string =>
    [
        ['Feiltype', feil.kategori],
        ['Tidspunkt', feil.tidspunkt],
        ['Side', feil.side],
        ['Endepunkt', feil.endepunkt],
        ['HTTP-status', feil.status],
        ['Feilkode', feil.kode],
        ['Melding', feil.melding],
        ['Trace-id', feil.traceId],
    ]
        .filter(([, verdi]) => verdi !== null && verdi !== undefined && verdi !== '')
        .map(([navn, verdi]) => `${navn}: ${verdi}`)
        .join('\n');
