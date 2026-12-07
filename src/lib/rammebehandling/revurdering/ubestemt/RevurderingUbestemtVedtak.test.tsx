/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
    AppRouterContext,
    AppRouterInstance,
} from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { NotificationProvider } from '~/lib/_felles/notifications/NotificationContext';
import { SakProvider } from '~/lib/sak/SakContext';
import { BehandlingProvider } from '~/lib/rammebehandling/context/BehandlingContext';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import {
    Rammebehandlingsstatus,
    Rammebehandling,
} from '~/lib/rammebehandling/typer/Rammebehandling';
import {
    automatiskOpprettetGrunn,
    revurderingStans,
    revurderingUbestemt,
    sak,
} from '~test/rammebehandling';
import { TiltaksdeltakerEndringType } from '~/lib/rammebehandling/typer/Revurdering';
import { tilTidspunkt } from '~/types/DatoTid';
import { nonNullish } from '~/utils/object';
import { RevurderingUbestemtVedtak } from './RevurderingUbestemtVedtak';

const opprinneligFetch = global.fetch;
const fetchMock = jest.fn<typeof fetch>();

beforeEach(() => {
    global.fetch = fetchMock;
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    global.fetch = opprinneligFetch;
    fetchMock.mockReset();
    jest.restoreAllMocks();
});

const svar = (status: number, body: unknown) =>
    ({ ok: status < 400, status, json: async () => body }) as Response;

const renderVedtak = (behandling: Rammebehandling) => {
    const router = { push: jest.fn() } as unknown as AppRouterInstance;
    render(
        <AppRouterContext.Provider value={router}>
            <NotificationProvider>
                <SakProvider sak={sak({ rammebehandlinger: [behandling] })}>
                    <BehandlingProvider behandlingId={behandling.id} klagebehandling={null}>
                        <RevurderingUbestemtVedtak />
                    </BehandlingProvider>
                </SakProvider>
            </NotificationProvider>
        </AppRouterContext.Provider>,
    );
    return router;
};

const tildelt = revurderingUbestemt({
    status: Rammebehandlingsstatus.UNDER_BEHANDLING,
    gyldigeKommandoer: [
        SaksbehandlerBehandlingKommando.Saksbehandle,
        SaksbehandlerBehandlingKommando.KonverterRevurdering,
        SaksbehandlerBehandlingKommando.Avbryt,
    ],
});

describe('RevurderingUbestemtVedtak', () => {
    test('viser grunnen og valgene for type og avslutning når revurderingen er tildelt', () => {
        renderVedtak(tildelt);

        expect(screen.getByText('Deltakelsen er avbrutt')).toBeInTheDocument();
        ['Stans', 'Forlengelse', 'Omgjøring', 'Avslutt'].forEach((navn) =>
            expect(screen.getByRole('button', { name: navn })).toBeInTheDocument(),
        );
        expect(screen.queryByText(/kan ikke velge type revurdering/)).not.toBeInTheDocument();
        expect(screen.queryByText(/blir tildelt deg/)).not.toBeInTheDocument();
        expect(screen.getByText('Lagt til 01.01.2025 kl. 08:00')).toBeInTheDocument();
        expect(screen.queryByText('Ny endring')).not.toBeInTheDocument();
        expect(screen.queryByText(/endret igjen etter at behandlingen/)).not.toBeInTheDocument();
    });

    test('viser alle grunnene og varsler om grunner lagt til etter siste lagring', () => {
        const første = automatiskOpprettetGrunn();
        renderVedtak(
            revurderingUbestemt({
                automatiskOpprettedeGrunner: [
                    første,
                    automatiskOpprettetGrunn({
                        endringer: [{ type: TiltaksdeltakerEndringType.IKKE_AKTUELL_DELTAKELSE }],
                        lagtTil: tilTidspunkt('2025-01-02T10:15:00'),
                        lagtTilEtterSistEndret: true,
                    }),
                ],
            }),
        );

        expect(screen.getByText('Deltakelsen er avbrutt')).toBeInTheDocument();
        expect(screen.getByText('Lagt til 01.01.2025 kl. 08:00')).toBeInTheDocument();
        expect(screen.getByText('Deltakelsen er ikke aktuell')).toBeInTheDocument();
        expect(screen.getByText('Lagt til 02.01.2025 kl. 10:15')).toBeInTheDocument();
        expect(screen.getAllByText('Ny endring')).toHaveLength(1);
        expect(screen.getByText(/endret igjen etter at behandlingen/)).toBeInTheDocument();
    });

    test('viser valgene som deaktivert og forklarer hvorfor når revurderingen ikke kan konverteres', () => {
        renderVedtak(revurderingUbestemt({ gyldigeKommandoer: [] }));

        expect(screen.getByText(/kan ikke velge type revurdering/)).toBeInTheDocument();
        ['Stans', 'Forlengelse', 'Omgjøring', 'Avslutt'].forEach((navn) =>
            expect(screen.getByRole('button', { name: navn })).toBeDisabled(),
        );
    });

    test('lar saksbehandler velge type uten å tildele seg revurderingen først, og opplyser om tildelingen', async () => {
        const ikkeTildelt = revurderingUbestemt({
            status: Rammebehandlingsstatus.KLAR_TIL_BEHANDLING,
            saksbehandler: null,
            gyldigeKommandoer: [
                SaksbehandlerBehandlingKommando.TildelSaksbehandler,
                SaksbehandlerBehandlingKommando.KonverterRevurdering,
            ],
        });
        fetchMock.mockResolvedValue(
            svar(200, sak({ rammebehandlinger: [revurderingStans({ id: ikkeTildelt.id })] })),
        );
        renderVedtak(ikkeTildelt);

        expect(screen.queryByText(/kan ikke velge type revurdering/)).not.toBeInTheDocument();
        expect(
            screen.getByText('Behandlingen blir tildelt deg når du velger type.'),
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Stans' }));

        await waitFor(() =>
            expect(fetchMock).toHaveBeenCalledWith(
                `/api/sak/sak_1/behandling/${ikkeTildelt.id}/konverter`,
                expect.objectContaining({ method: 'POST' }),
            ),
        );
    });

    test('tilbyr ikke innvilgelse, som er faset ut', () => {
        renderVedtak(tildelt);

        expect(screen.queryByRole('button', { name: 'Innvilgelse' })).not.toBeInTheDocument();
    });

    test('viser ingen valg når revurderingen er avsluttet', () => {
        renderVedtak(revurderingUbestemt({ status: Rammebehandlingsstatus.AVBRUTT }));

        expect(screen.queryByText('Hva skal skje med revurderingen?')).not.toBeInTheDocument();
    });

    test.each([
        ['Stans', 'STANS'],
        ['Omgjøring', 'OMGJØRING'],
    ])('konverterer revurderingen til %s uten bekreftelse', async (knapp, revurderingType) => {
        const konvertert = revurderingStans({ id: tildelt.id });
        fetchMock.mockResolvedValue(svar(200, sak({ rammebehandlinger: [konvertert] })));
        renderVedtak(tildelt);

        fireEvent.click(screen.getByRole('button', { name: knapp }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        await waitFor(() =>
            expect(fetchMock).toHaveBeenCalledWith(
                `/api/sak/sak_1/behandling/${tildelt.id}/konverter`,
                expect.objectContaining({ method: 'POST' }),
            ),
        );
        expect(JSON.parse(nonNullish(fetchMock.mock.calls[0][1]).body as string)).toEqual({
            revurderingType,
            rammevedtakIdSomForlenges: null,
            antallVisteAutomatiskOpprettedeGrunner: 1,
        });
    });

    test('viser feilmeldingen fra backend når konverteringen feiler', async () => {
        fetchMock.mockResolvedValue(
            svar(409, {
                melding: 'Behandlingen er endret av noen andre. Last siden på nytt.',
                kode: 'behandlingen_er_endret',
            }),
        );
        renderVedtak(tildelt);

        fireEvent.click(screen.getByRole('button', { name: 'Stans' }));

        expect(await screen.findByText(/Behandlingen er endret av noen andre/)).toBeInTheDocument();
    });

    test('åpner dialogen for å velge vedtaket som forlenges, uten tekst om nullstilling', () => {
        renderVedtak(revurderingUbestemt({ ...tildelt, saksbehandler: null }));

        fireEvent.click(screen.getByRole('button', { name: 'Forlengelse' }));

        expect(
            screen.getByRole('dialog', { name: 'Endre revurderingen til forlengelse?' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Behandlingen blir tildelt deg.')).toBeInTheDocument();
        expect(screen.queryByText(/nullstilles/)).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    test('avslutter revurderingen med begrunnelse og går til personoversikten', async () => {
        fetchMock.mockResolvedValue(svar(200, sak()));
        const router = renderVedtak(tildelt);

        fireEvent.click(screen.getByRole('button', { name: 'Avslutt' }));
        fireEvent.change(screen.getByRole('textbox'), {
            target: { value: 'Endringen krever ingen ny vurdering' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Avslutt behandling' }));

        await waitFor(() => expect(router.push).toHaveBeenCalled());
        expect(JSON.parse(nonNullish(fetchMock.mock.calls[0][1]).body as string)).toEqual({
            begrunnelse: 'Endringen krever ingen ny vurdering',
            behandlingId: tildelt.id,
            antallVisteAutomatiskOpprettedeGrunner: 1,
        });
    });

    test('viser feilmeldingen fra backend når det er lagt til nye grunner siden revurderingen ble åpnet', async () => {
        fetchMock.mockResolvedValue(
            svar(409, {
                melding: 'Tiltaksdeltakelsen er endret igjen siden du åpnet behandlingen.',
                kode: 'har_nye_automatisk_opprettede_grunner',
            }),
        );
        const router = renderVedtak(tildelt);

        fireEvent.click(screen.getByRole('button', { name: 'Avslutt' }));
        fireEvent.change(screen.getByRole('textbox'), {
            target: { value: 'Endringen krever ingen ny vurdering' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Avslutt behandling' }));

        expect(
            await screen.findByText(
                /Tiltaksdeltakelsen er endret igjen siden du åpnet behandlingen/,
            ),
        ).toBeInTheDocument();
        expect(router.push).not.toHaveBeenCalled();
    });
});
