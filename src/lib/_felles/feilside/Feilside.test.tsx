/** @jest-environment jsdom */
import { describe, expect, test } from '@jest/globals';
import '@testing-library/jest-dom/jest-globals';
import { render, screen } from '@testing-library/react';
import { Feilside } from './Feilside';
import { Feilinfo } from './feilinfo';

const feilinfo = (overstyring: Partial<Feilinfo>): Feilinfo => ({
    kategori: 'serverfeil',
    status: 500,
    kode: null,
    melding: null,
    endepunkt: '/sak/123',
    side: '/sak/123',
    tidspunkt: '2026-11-30T12:00:00.000Z',
    traceId: 'abc123',
    ...overstyring,
});

describe('Feilside', () => {
    test('viser forklaring og teknisk informasjon', () => {
        render(<Feilside feil={feilinfo({ kategori: 'tidsavbrudd', status: 504 })} />);

        expect(
            screen.getByRole('heading', { name: 'Det tok for lang tid å hente data' }),
        ).toBeInTheDocument();
        expect(screen.getByText(/Trace-id: abc123/)).toBeInTheDocument();
    });

    test('manglende tilgang viser meldingen fra backend', () => {
        render(
            <Feilside
                feil={feilinfo({
                    kategori: 'ingen_tilgang',
                    status: 403,
                    melding: 'Du har ikke tilgang til personen',
                })}
            />,
        );

        expect(screen.getByRole('heading', { name: 'Du har ikke tilgang' })).toBeInTheDocument();
        expect(
            screen.getByText('Du har ikke tilgang til personen', { selector: 'p' }),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Last siden på nytt' }),
        ).not.toBeInTheDocument();
    });
});
