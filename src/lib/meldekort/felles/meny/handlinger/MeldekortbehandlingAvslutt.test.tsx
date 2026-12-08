/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SakId, SakProps } from '~/lib/sak/SakTyper';
import { SakProvider } from '~/lib/sak/SakContext';
import {
    MeldekortbehandlingProps,
    MeldeperiodebehandlingProps,
} from '~/lib/meldekort/typer/Meldekortbehandling';
import { MeldekortbehandlingAvslutt } from './MeldekortbehandlingAvslutt';

const opprinneligFetch = global.fetch;
const fetchMock = jest.fn<typeof fetch>();

beforeEach(() => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) } as Response);
    global.fetch = fetchMock;
});

afterEach(() => {
    global.fetch = opprinneligFetch;
});

const meldeperiode = (brukersMeldekortIder: string[]) =>
    ({
        meldeperiodeId: 'meldeperiode_1',
        kjedeId: 'kjede_1',
        brukersMeldekortIder,
        periode: { fraOgMed: '2025-01-06', tilOgMed: '2025-01-19' },
    }) as unknown as MeldeperiodebehandlingProps;

const sak = {
    meldeperiodeKjeder: [
        {
            id: 'kjede_1',
            brukersMeldekort: [
                {
                    id: 'brukersmeldekort_1',
                    meldeperiodeId: 'meldeperiode_1',
                    mottatt: '2025-01-20T10:00:00',
                },
            ],
        },
    ],
} as unknown as SakProps;

const renderDialog = (meldeperioder: MeldeperiodebehandlingProps[]) =>
    render(
        <SakProvider sak={sak}>
            <MeldekortbehandlingAvslutt
                meldekortbehandling={
                    { id: 'meldekort_test', meldeperioder } as unknown as MeldekortbehandlingProps
                }
                sakId={'sak_test' as SakId}
                åpen={true}
                onClose={() => {}}
                onSuccess={() => {}}
            />
        </SakProvider>,
    );

const avslutt = () => {
    fireEvent.change(screen.getByRole('textbox', { name: /Hvorfor avsluttes behandlingen/ }), {
        target: { value: 'Feil meldekort' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Avslutt behandling' }));
};

const forventBody = (markerMeldekortSomBehandlet: boolean) =>
    expect(fetchMock).toHaveBeenLastCalledWith(
        '/api/sak/sak_test/meldekort/meldekort_test/avbryt',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ begrunnelse: 'Feil meldekort', markerMeldekortSomBehandlet }),
        }),
    );

const checkboxNavn = 'Marker meldekortene fra bruker som behandlet';

describe('MeldekortbehandlingAvslutt', () => {
    test('viser meldekortene som markeres som behandlet, og sender flagget som standard', async () => {
        renderDialog([meldeperiode(['brukersmeldekort_1'])]);

        expect(screen.getByRole('checkbox', { name: new RegExp(checkboxNavn) })).toBeChecked();
        expect(screen.getByText('Mottatt 20.01.2025 kl. 10:00')).toBeInTheDocument();

        avslutt();

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        forventBody(true);
    });

    test('sender flagget som false når checkboxen fjernes', async () => {
        renderDialog([meldeperiode(['brukersmeldekort_1'])]);

        fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(checkboxNavn) }));

        avslutt();

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        forventBody(false);
    });

    test('viser ikke checkboxen når behandlingen ikke har meldekort fra bruker', () => {
        renderDialog([meldeperiode([])]);

        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
});
