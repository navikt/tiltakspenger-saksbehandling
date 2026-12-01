import { NextApiRequest, NextApiResponse } from 'next';
import { withAuthenticatedApi } from '~/auth/pageWithAuthentication';
import { fetchFraApiServerSide, somFetcherError } from '~/utils/fetch/fetch-server';
import { endepunktFraUrl } from '~/utils/fetch/fetch';
import { logger } from '@navikt/next-logger';

// Litt kortere enn ingressens standard proxy-timeout (60s), slik at klienten får et tolkbart feilsvar
const PROXY_TIMEOUT_MS = 55_000;

async function apiProxy(clientRequest: NextApiRequest, responseToClient: NextApiResponse) {
    if (!clientRequest.url) {
        return responseToClient.status(400).send('Ingen url spesifisert for api-request');
    }

    const path = clientRequest.url.replace('/api', '');

    const headers: Record<string, string> = {};
    Object.entries(clientRequest.headers).forEach(([key, value]) => {
        headers[key] = value as string;
    });
    delete headers['content-length'];

    const clientBody = clientRequest.body;

    const body = clientBody
        ? typeof clientBody === 'string'
            ? clientBody
            : JSON.stringify(clientBody)
        : undefined;

    await fetchFraApiServerSide(clientRequest, path, {
        method: clientRequest.method,
        headers,
        body,
        timeoutMs: PROXY_TIMEOUT_MS,
    })
        .then(async (res) => {
            const data = await res.arrayBuffer();

            responseToClient.setHeaders(res.headers);
            responseToClient.status(res.status).send(Buffer.from(data));
        })
        .catch((e) => {
            const feil = somFetcherError(e, endepunktFraUrl(path));
            const status = feil.status ?? 502;
            logger.error(
                { err: feil },
                `Api-proxy: kall mot saksbehandling-api feilet, returnerer ${status}`,
            );
            responseToClient.status(status).json({ kode: feil.kode, melding: feil.message });
        });
}

export default withAuthenticatedApi(apiProxy);
