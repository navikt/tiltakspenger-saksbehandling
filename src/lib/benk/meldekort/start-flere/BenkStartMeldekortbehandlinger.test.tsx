/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextRouter } from 'next/router';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import { ikkeSladdet } from '~test/sladdetVerdi';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import { SaksbehandlerProvider } from '~/lib/saksbehandler/SaksbehandlerContext';
import { Saksbehandler, SaksbehandlerRolle } from '~/lib/saksbehandler/SaksbehandlerTyper';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';
import { tilDato, tilTidspunkt } from '~/types/DatoTid';
import {
    BenkBehandlingsstatus,
    BenkBehandlingstype,
    BenkTilgangsvurdering,
} from '../../typer/felles';
import { BenkTab } from '../../typer/tabs';
import { BenkTabData } from '../../typer/benkside';
import { BenkMeldekortMedTilgang, BenkMeldekortType } from '../../typer/meldekort';
import { BenkVisningProvider } from '../../felles/filter/BenkVisningContext';
import { BenkStartMeldekortbehandlinger } from './BenkStartMeldekortbehandlinger';
import { BenkStartMeldekortbehandlingCheckbox } from './BenkStartMeldekortbehandlingCheckbox';
import { StartMeldekortbehandlingerProvider } from './StartMeldekortbehandlingerContext';

const router = {
    query: { tab: BenkTab.MELDEKORT },
    pathname: '/',
    asPath: `/?tab=${BenkTab.MELDEKORT}`,
    push: jest.fn(async () => true),
    prefetch: jest.fn(async () => undefined),
    events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
} as unknown as NextRouter;

const tabData = {
    tab: BenkTab.MELDEKORT,
    data: {
        aktivtFilter: { kunTildeltMeg: false, skjulPåVent: false, skjulEgneTilBeslutning: false },
    },
} as unknown as BenkTabData;

const saksbehandler = (roller: SaksbehandlerRolle[]): Saksbehandler => ({
    brukernavn: 'Saks Behandler',
    epost: 'saks.behandler@nav.no',
    navIdent: 'Z123456',
    roller,
    sladdes: false,
    kanSeBenken: true,
});

const meldekort = (
    id: string,
    sakId: `sak_${string}`,
    saksnummer: string,
    meldeperioder: [fraOgMed: string, tilOgMed: string][],
    type: BenkMeldekortType,
): BenkMeldekortMedTilgang => ({
    type,
    antallFørsteInnsendinger: meldeperioder.length,
    antallKorrigeringer: 0,
    id: id as MeldekortbehandlingId,
    sakId: ikkeSladdet(sakId),
    fnr: ikkeSladdet('12345678910'),
    saksnummer: ikkeSladdet(saksnummer as Saksnummer),
    startet: tilTidspunkt('2025-01-01T12:00:00'),
    sistEndret: tilTidspunkt('2025-01-02T12:00:00'),
    saksbehandler: null,
    beslutter: null,
    erUnderkjent: false,
    ventestatus: {
        erSattPåVent: false,
        begrunnelse: ikkeSladdet(null),
        frist: null,
        venterTil: null,
    },
    tilgang: { vurdering: BenkTilgangsvurdering.HAR_TILGANG, grunn: null },
    personmarkører: { skjermet: false, kode6: false, kode7: false },
    status: BenkBehandlingsstatus.KLAR_TIL_BEHANDLING,
    meldeperioder: meldeperioder.map(([fraOgMed, tilOgMed]) => ({
        fraOgMed: tilDato(fraOgMed),
        tilOgMed: tilDato(tilOgMed),
    })),
    prioritering: null,
    gyldigeKommandoer: [],
});

const sak1 = meldekort(
    'meldekort_1',
    'sak_1',
    '202501011001',
    [
        ['2025-01-06', '2025-01-19'],
        ['2025-01-20', '2025-02-02'],
    ],
    BenkBehandlingstype.UBEHANDLET_MELDEKORT,
);
const sak2 = meldekort(
    'meldekort_2',
    'sak_2',
    '202501011002',
    [['2025-01-06', '2025-01-19']],
    BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL,
);
const alleMeldekort = [sak1, sak2];

const renderBenk = (roller: SaksbehandlerRolle[]) =>
    render(
        <RouterContext.Provider value={router}>
            <SaksbehandlerProvider initialSaksbehandler={saksbehandler(roller)}>
                <BenkVisningProvider tabData={tabData}>
                    <StartMeldekortbehandlingerProvider>
                        <BenkStartMeldekortbehandlinger behandlinger={alleMeldekort} />
                        {alleMeldekort.map((m) => (
                            <BenkStartMeldekortbehandlingCheckbox key={m.id} meldekort={m} />
                        ))}
                    </StartMeldekortbehandlingerProvider>
                </BenkVisningProvider>
            </SaksbehandlerProvider>
        </RouterContext.Provider>,
    );

const opprinneligFetch = global.fetch;
const fetchMock = jest.fn<typeof fetch>();

beforeEach(() => {
    fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({
            behandlinger: [
                { behandlingId: 'meldekort_a', saksnummer: '202501011001' },
                { behandlingId: 'meldekort_b', saksnummer: '202501011002' },
            ],
        }),
    } as Response);
    global.fetch = fetchMock;
});

afterEach(() => {
    global.fetch = opprinneligFetch;
});

describe('BenkStartMeldekortbehandlinger', () => {
    test('starter én behandling per rad, med alle meldeperiodene på raden', async () => {
        renderBenk([SaksbehandlerRolle.SAKSBEHANDLER]);

        fireEvent.click(screen.getByRole('button', { name: 'Start behandlinger' }));
        screen
            .getAllByRole('checkbox', { name: 'Velg' })
            .forEach((checkbox) => fireEvent.click(checkbox));
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));

        expect(await screen.findByText('Start 2 meldekortbehandlinger')).toBeInTheDocument();
        expect(screen.getByText('202501011001')).toBeInTheDocument();
        expect(screen.getByText('202501011002')).toBeInTheDocument();

        const [, bekreft] = screen.getAllByRole('button', { name: 'Start', hidden: true });
        fireEvent.click(bekreft);

        await waitFor(() => expect(router.push).toHaveBeenCalled());
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/meldekort/opprettBehandlinger',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    kjeder: [
                        { sakId: 'sak_1', kjedeId: '2025-01-06/2025-01-19' },
                        { sakId: 'sak_1', kjedeId: '2025-01-20/2025-02-02' },
                        { sakId: 'sak_2', kjedeId: '2025-01-06/2025-01-19' },
                    ],
                }),
            }),
        );
    });

    test('vises ikke for brukere uten saksbehandlerrollen', () => {
        renderBenk([SaksbehandlerRolle.BESLUTTER]);

        expect(
            screen.queryByRole('button', { name: 'Start behandlinger' }),
        ).not.toBeInTheDocument();
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
});
