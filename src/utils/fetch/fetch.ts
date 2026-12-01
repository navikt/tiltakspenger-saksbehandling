import { finnFetchFeilmelding } from './feilmeldinger';
import { stripLeadingSlash } from '../string';

type ErrorContructorProps<Data = unknown> = {
    status?: number;
    message: string;
    kode?: string;
    data?: Data;
    endepunkt?: string;
    cause?: unknown;
};

export type JsonError<Data = unknown> = {
    kode: string;
    melding: string;
    data?: Data;
};

export class FetcherError<Data = unknown> extends Error {
    status?: number;
    kode?: string;
    data?: Data;
    endepunkt?: string;

    constructor({ status, message, kode, data, endepunkt, cause }: ErrorContructorProps<Data>) {
        super(message, { cause });
        this.name = 'FetcherError';
        this.status = status;
        this.kode = kode;
        this.data = data;
        this.endepunkt = endepunkt;
    }
}

/** Navnet på en feil, også for DOMException (f.eks. TimeoutError og AbortError) som ikke alltid er `instanceof Error` */
export const feilnavn = (error: unknown): string | undefined =>
    typeof error === 'object' && error !== null && 'name' in error && typeof error.name === 'string'
        ? error.name
        : undefined;

/** Stien til kallet uten origin og query-parametere, til bruk i teknisk feilinformasjon */
export const endepunktFraUrl = (url: string): string | undefined => {
    if (!url) {
        return undefined;
    }
    try {
        return new URL(url, 'http://localhost').pathname;
    } catch {
        return undefined;
    }
};

export const errorFraApiResponse = async (res: Response) => {
    const endepunkt = endepunktFraUrl(res.url);

    try {
        const json = await res.json();

        return new FetcherError({
            status: res.status,
            message: finnFetchFeilmelding(json),
            kode: json.kode,
            data: json.data,
            endepunkt,
        });
    } catch {
        return new FetcherError({
            status: res.status,
            message: 'Klarte ikke å tolke feilmeldingen fra serveren, kontakt utviklingsteamet.',
            endepunkt,
        });
    }
};

export const fetchFraApiClientSide = async (url: string, options?: RequestInit) => {
    return fetch(`/api/${stripLeadingSlash(url)}`, {
        ...options,
        headers: {
            'content-type': 'application/json',
            ...options?.headers,
        },
    })
        .then(async (res) => {
            if (res.ok) {
                return res;
            }

            throw await errorFraApiResponse(res);
        })
        .catch((error) => {
            console.error(`Feil ved fetch fra ${url} - [${error.status}] ${error.message}`);
            throw tilKlientFeil(error, url);
        });
};

export const fetchJsonFraApiClientSide = async <ResponseType>(
    url: string,
    options?: RequestInit,
) => {
    return fetchFraApiClientSide(url, options).then((res) => res.json() as Promise<ResponseType>);
};

export const fetchBlobFraApiClientSide = async (url: string, options?: RequestInit) => {
    return fetchFraApiClientSide(url, options).then((res) => res.blob());
};

/** Nettverksfeil i nettleseren (f.eks. «Failed to fetch») gjøres om til en [FetcherError] med norsk feilmelding */
const tilKlientFeil = (error: unknown, url: string) => {
    if (error instanceof FetcherError || feilnavn(error) === 'AbortError') {
        return error;
    }

    return new FetcherError({
        kode: 'nettverksfeil',
        message: finnFetchFeilmelding({ kode: 'nettverksfeil', melding: String(error) }),
        endepunkt: endepunktFraUrl(`/api/${stripLeadingSlash(url)}`),
        cause: error,
    });
};
