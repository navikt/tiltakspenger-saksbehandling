import { afterEach, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { GetServerSidePropsContext } from 'next';
import type { pageWithAuthentication as PageWithAuthentication } from './pageWithAuthentication';
import type { fetchSak as FetchSak } from '~/utils/fetch/fetch-server';
import { Feilinfo } from '~/lib/_felles/feilside/feilinfo';

const jsonRespons = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });

const lagContext = (headers: Record<string, string> = {}) =>
    ({
        req: { headers, url: '/sak/123', cookies: {} },
        res: { statusCode: 200 },
        resolvedUrl: '/sak/123',
        params: {},
        query: {},
    }) as unknown as GetServerSidePropsContext;

describe('pageWithAuthentication', () => {
    const originalFetch = global.fetch;
    let fetchMock: jest.Mock<typeof fetch>;
    let pageWithAuthentication: typeof PageWithAuthentication;
    let fetchSak: typeof FetchSak;

    beforeAll(async () => {
        // next-logger og oasis er ren ESM og kan ikke lastes av jest. Mockes før den dynamiske
        // importen, siden jest.mock ikke hoistes pålitelig i dette oppsettet.
        jest.mock('@navikt/next-logger', () => ({
            logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
        }));
        jest.mock('@navikt/oasis', () => ({}));
        // Leses når modulene lastes, derfor dynamisk import
        process.env.BRUK_LOKAL_FAKE_TOKEN = 'true';
        process.env.TILTAKSPENGER_SAKSBEHANDLING_API_URL = 'http://sbh-api';
        ({ pageWithAuthentication } = await import('./pageWithAuthentication'));
        ({ fetchSak } = await import('~/utils/fetch/fetch-server'));
    });

    beforeEach(() => {
        fetchMock = jest.fn<typeof fetch>();
        global.fetch = fetchMock;
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    const hentSakSide = () =>
        pageWithAuthentication(async (context) => ({
            props: { sak: await fetchSak(context.req, '123' as never) },
        }));

    const mockSakRespons = (respons: () => Promise<Response>) =>
        fetchMock.mockImplementation(async (url) =>
            String(url).endsWith('/saksbehandler')
                ? jsonRespons(200, { navIdent: 'Z123456' })
                : respons(),
        );

    const hentFeil = (resultat: unknown) => (resultat as { props: { feil: Feilinfo } }).props.feil;

    test('manglende tilgang gir feilside med meldingen fra backend og status 403', async () => {
        mockSakRespons(async () =>
            jsonRespons(403, { kode: 'ikke_tilgang', melding: 'Forbidden' }),
        );
        const context = lagContext();

        const feil = hentFeil(await hentSakSide()(context));

        expect(feil).toMatchObject({
            kategori: 'ingen_tilgang',
            status: 403,
            kode: 'ikke_tilgang',
            melding: 'Bruker har ikke tilgang',
            side: '/sak/123',
        });
        expect(context.res.statusCode).toBe(403);
    });

    test('tidsavbrudd mot backend gir feilside med status 504', async () => {
        mockSakRespons(async () => {
            throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
        });
        const context = lagContext();

        const feil = hentFeil(await hentSakSide()(context));

        expect(feil).toMatchObject({
            kategori: 'tidsavbrudd',
            status: 504,
            kode: 'tidsavbrudd',
            endepunkt: '/sak/123',
        });
        expect(context.res.statusCode).toBe(504);
    });

    test('ved klientnavigering beholdes status 200, slik at Next ikke prøver på nytt og laster hele siden', async () => {
        mockSakRespons(async () => jsonRespons(500, { kode: 'server_feil', melding: 'Feil' }));
        const context = lagContext({ 'x-nextjs-data': '1' });

        const feil = hentFeil(await hentSakSide()(context));

        expect(feil.kategori).toBe('serverfeil');
        expect(context.res.statusCode).toBe(200);
    });
});
