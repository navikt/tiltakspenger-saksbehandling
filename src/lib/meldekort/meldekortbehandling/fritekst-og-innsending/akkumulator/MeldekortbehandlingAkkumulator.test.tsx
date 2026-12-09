/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SakProvider } from '~/lib/sak/SakContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { MeldekortbehandlingProvider } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import {
    MeldekortbehandlingProps,
    MeldekortbehandlingStatus,
} from '~/lib/meldekort/typer/Meldekortbehandling';
import { sak } from '~test/rammebehandling';
import { meldekortbehandling } from '~test/meldekort';
import { MeldekortbehandlingAkkumulator } from './MeldekortbehandlingAkkumulator';

const opprinneligFetch = global.fetch;
const fetchMock = jest.fn<typeof fetch>();

beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
});

afterEach(() => {
    global.fetch = opprinneligFetch;
});

const sakMedBehandling = (behandling: MeldekortbehandlingProps): SakProps =>
    sak({ meldekortbehandlinger: { [behandling.id]: behandling } });

const renderAkkumulator = (behandling: MeldekortbehandlingProps) =>
    render(
        <SakProvider sak={sakMedBehandling(behandling)}>
            <MeldekortbehandlingProvider id={behandling.id}>
                <MeldekortbehandlingAkkumulator />
            </MeldekortbehandlingProvider>
        </SakProvider>,
    );

const avkrysningsboks = () => screen.getByRole('checkbox', { name: /Samle nye meldekort/ });

describe('akkumulatoravkrysning for meldekortbehandling', () => {
    test('slår på akkumulator og viser oppdatert status fra backend', async () => {
        const behandling = meldekortbehandling();
        fetchMock.mockResolvedValue({
            ok: true,
            json: async () => sakMedBehandling(meldekortbehandling({ erAkkumulator: true })),
        } as Response);

        renderAkkumulator(behandling);
        expect(avkrysningsboks()).not.toBeChecked();

        fireEvent.click(avkrysningsboks());

        await waitFor(() => expect(avkrysningsboks()).toBeChecked());
        expect(fetchMock).toHaveBeenLastCalledWith(
            `/api/sak/sak_1/meldekort/${behandling.id}/akkumulator`,
            expect.objectContaining({
                method: 'PATCH',
                body: JSON.stringify({ erAkkumulator: true }),
            }),
        );
    });

    test('viser feilmelding når backend avviser endringen', async () => {
        fetchMock.mockResolvedValue({
            ok: false,
            status: 409,
            json: async () => ({
                melding: 'Saken har allerede en akkumulator',
                kode: 'saken_har_annen_akkumulator',
            }),
        } as Response);

        renderAkkumulator(meldekortbehandling());
        fireEvent.click(avkrysningsboks());

        expect(await screen.findByText('Kunne ikke endre innstillingen')).toBeInTheDocument();
        expect(avkrysningsboks()).not.toBeChecked();
    });

    test.each([
        {
            beskrivelse: 'saksbehandler ikke kan saksbehandle',
            behandling: meldekortbehandling({ erAkkumulator: true, gyldigeKommandoer: [] }),
        },
        {
            beskrivelse: 'behandlingen er klar til behandling',
            behandling: meldekortbehandling({
                erAkkumulator: true,
                status: MeldekortbehandlingStatus.KLAR_TIL_BEHANDLING,
            }),
        },
    ])('avkrysningsboksen er skrivebeskyttet når $beskrivelse', ({ behandling }) => {
        renderAkkumulator(behandling);

        expect(avkrysningsboks()).toBeChecked();
        fireEvent.click(avkrysningsboks());

        expect(fetchMock).not.toHaveBeenCalled();
    });

    test.each([
        MeldekortbehandlingStatus.KLAR_TIL_BESLUTNING,
        MeldekortbehandlingStatus.UNDER_BESLUTNING,
        MeldekortbehandlingStatus.GODKJENT,
        MeldekortbehandlingStatus.AUTOMATISK_BEHANDLET,
        MeldekortbehandlingStatus.AVBRUTT,
    ])(
        'verken avkrysningsboksen eller skillelinjen vises når behandlingen har status %s',
        (status) => {
            const { container } = renderAkkumulator(
                meldekortbehandling({ erAkkumulator: true, status }),
            );

            expect(container).toBeEmptyDOMElement();

            expect(
                screen.queryByRole('checkbox', { name: /Samle nye meldekort/ }),
            ).not.toBeInTheDocument();
        },
    );
});
