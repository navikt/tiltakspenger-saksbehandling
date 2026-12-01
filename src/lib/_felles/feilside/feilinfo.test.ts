import { describe, expect, test } from '@jest/globals';
import { FetcherError } from '~/utils/fetch/fetch';
import { finnFeilkategori, lagFeilinfo, tekniskFeilinfoSomTekst } from './feilinfo';

describe('finnFeilkategori', () => {
    test.each([
        [new FetcherError({ status: 401, message: '' }), 'ikke_innlogget'],
        [new FetcherError({ status: 403, message: '' }), 'ingen_tilgang'],
        [new FetcherError({ status: 404, message: '' }), 'ikke_funnet'],
        [new FetcherError({ status: 500, message: '' }), 'serverfeil'],
        [new FetcherError({ status: 502, message: '' }), 'nettverksfeil'],
        [new FetcherError({ status: 503, message: '' }), 'nettverksfeil'],
        [new FetcherError({ status: 504, message: '' }), 'tidsavbrudd'],
        [new FetcherError({ status: 400, message: '' }), 'ukjent'],
        [new FetcherError({ kode: 'nettverksfeil', message: '' }), 'nettverksfeil'],
        [new DOMException('Tidsavbrudd', 'TimeoutError'), 'tidsavbrudd'],
        [new TypeError('noe annet'), 'ukjent'],
    ])('%s gir %s', (feil, kategori) => {
        expect(finnFeilkategori(feil)).toBe(kategori);
    });
});

describe('tekniskFeilinfoSomTekst', () => {
    test('tar med feltene som har verdi, én per linje', () => {
        const feil = lagFeilinfo(
            new FetcherError({
                status: 500,
                kode: 'server_feil',
                message: 'Noe gikk galt på serversiden',
                endepunkt: '/sak/123',
            }),
            { side: '/sak/123', traceId: null, tidspunkt: new Date('2026-11-30T12:00:00Z') },
        );

        expect(tekniskFeilinfoSomTekst(feil)).toBe(
            [
                'Feiltype: serverfeil',
                'Tidspunkt: 2026-11-30T12:00:00.000Z',
                'Side: /sak/123',
                'Endepunkt: /sak/123',
                'HTTP-status: 500',
                'Feilkode: server_feil',
                'Melding: Noe gikk galt på serversiden',
            ].join('\n'),
        );
    });
});
