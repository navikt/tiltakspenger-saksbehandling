import { IncomingMessage } from 'node:http';
import { NextApiRequest } from 'next';
import { SakProps } from '~/lib/sak/SakTyper';
import { stripLeadingSlash } from '../string';
import { endepunktFraUrl, errorFraApiResponse, FetcherError, feilnavn } from './fetch';
import { finnFetchFeilmelding } from './feilmeldinger';
import { hentOboToken } from '~/auth/tokens';
import { BenkRequestBody } from '~/lib/benk/typer/felles';
import { BenkMineRespons, BenkRespons } from '~/lib/benk/typer/respons';
import { BenkMineRequestBody } from '~/lib/benk/typer/mine';
import { BenkTab } from '~/lib/benk/typer/tabs';
import { benkFaner } from '~/lib/benk/benkFaner';
import { Saksbehandler } from '~/lib/saksbehandler/SaksbehandlerTyper';
import { Saksnummer } from '~/lib/sak/Saksnummer';

export type NextRequest = Request | IncomingMessage | NextApiRequest;

const SBH_API_URL = process.env.TILTAKSPENGER_SAKSBEHANDLING_API_URL;

const methodsWithBody: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const hentBody = (options?: RequestInit) => {
    if (!options?.body) {
        return undefined;
    }
    const { method = 'GET', body } = options;
    return methodsWithBody.has(method) ? body : undefined;
};

/** Standard tidsavbrudd for kall mot saksbehandling-api, slik at en treg backend ikke henger siden i det uendelige */
const STANDARD_TIMEOUT_MS = 30_000;

type ServerFetchOptions = RequestInit & {
    timeoutMs?: number;
};

const lagFetcherError = (kode: string, status: number, endepunkt?: string, cause?: unknown) =>
    new FetcherError({
        status,
        kode,
        message: finnFetchFeilmelding({ kode, melding: String(cause) }),
        endepunkt,
        cause,
    });

/**
 * Gjør feil fra selve kallet (tidsavbrudd, nettverksfeil o.l.) om til en [FetcherError] med
 * HTTP-statusen en gateway ville gitt, slik at feilsiden og api-proxyen kan behandle dem likt
 * som feilsvar fra backend.
 */
export const somFetcherError = (error: unknown, endepunkt?: string): FetcherError => {
    if (error instanceof FetcherError) {
        return error;
    }
    if (feilnavn(error) === 'TimeoutError') {
        return lagFetcherError('tidsavbrudd', 504, endepunkt, error);
    }
    return lagFetcherError('nettverksfeil', 502, endepunkt, error);
};

export const fetchFraApiServerSide = async (
    req: NextRequest,
    path: string,
    options?: ServerFetchOptions,
) => {
    const { timeoutMs = STANDARD_TIMEOUT_MS, ...fetchOptions } = options ?? {};

    const url = `${SBH_API_URL}/${stripLeadingSlash(path)}`;
    const endepunkt = endepunktFraUrl(`/${stripLeadingSlash(path)}`);

    const oboToken = await hentOboToken(req).catch((error) => {
        throw lagFetcherError('innlogging_feilet', 401, endepunkt, error);
    });

    const timeoutSignal = AbortSignal.timeout(timeoutMs);

    return fetch(url, {
        ...fetchOptions,
        body: hentBody(fetchOptions),
        headers: {
            ...fetchOptions.headers,
            authorization: `Bearer ${oboToken}`,
        },
        signal: fetchOptions.signal
            ? AbortSignal.any([fetchOptions.signal, timeoutSignal])
            : timeoutSignal,
    }).catch((error) => {
        throw somFetcherError(error, endepunkt);
    });
};

export const fetchJsonFraApiServerSide = async <JsonResponse>(
    req: NextRequest,
    path: string,
    options?: ServerFetchOptions,
): Promise<JsonResponse> => {
    return fetchFraApiServerSide(req, path, options).then(async (res) => {
        if (res.ok) {
            return res.json() as JsonResponse;
        }
        throw await errorFraApiResponse(res);
    });
};

export const fetchSak = async (req: NextRequest, saksnummer: Saksnummer) =>
    fetchJsonFraApiServerSide<SakProps>(req, `/sak/${saksnummer}`);

export const fetchBenk = async <Behandling>(
    req: NextRequest,
    tab: BenkTab,
    body: BenkRequestBody,
) =>
    fetchJsonFraApiServerSide<BenkRespons<Behandling>>(req, `/benk/${benkFaner[tab].path}`, {
        body: JSON.stringify(body),
        method: 'POST',
    });

export const fetchBenkMine = async (req: NextRequest, body: BenkMineRequestBody) =>
    fetchJsonFraApiServerSide<BenkMineRespons>(req, '/benk/mine', {
        body: JSON.stringify(body),
        method: 'POST',
    });

export const fetchSaksbehandler = async (req: NextRequest) =>
    fetchJsonFraApiServerSide<Saksbehandler>(req, '/saksbehandler');
