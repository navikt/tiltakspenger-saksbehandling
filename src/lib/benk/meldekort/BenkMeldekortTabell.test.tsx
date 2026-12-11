/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { NextRouter } from 'next/router';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import { ikkeSladdet } from '~test/sladdetVerdi';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import { SaksbehandlerProvider } from '~/lib/saksbehandler/SaksbehandlerContext';
import { SaksbehandlerRolle } from '~/lib/saksbehandler/SaksbehandlerTyper';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';
import { tilDato, tilTidspunkt } from '~/types/DatoTid';
import { personoversiktUrl } from '~/utils/urls';
import { BenkBehandlingsstatus, BenkBehandlingstype, BenkTilgangsvurdering } from '../typer/felles';
import { BenkTab } from '../typer/tabs';
import { BenkTabData } from '../typer/benkside';
import { BenkMeldekortMedTilgang, BenkMeldekortType } from '../typer/meldekort';
import { BenkVisningProvider } from '../felles/filter/BenkVisningContext';
import { BenkMeldekortTabell } from './BenkMeldekortTabell';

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

const meldekort = (
    id: string,
    saksnummer: string,
    fraOgMed: string[],
    type: BenkMeldekortType,
    antallFørsteInnsendinger: number,
    antallKorrigeringer: number,
): BenkMeldekortMedTilgang => ({
    type,
    antallFørsteInnsendinger,
    antallKorrigeringer,
    id: id as MeldekortbehandlingId,
    sakId: ikkeSladdet(`sak_${id}` as const),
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
    meldeperioder: fraOgMed.map((dato) => ({
        fraOgMed: tilDato(dato),
        tilOgMed: tilDato(dato),
    })),
    prioritering: null,
    gyldigeKommandoer: [],
});

const flereMeldeperioder = meldekort(
    'meldekort_1',
    '202501011001',
    ['2025-01-06', '2025-01-20', '2025-02-03'],
    BenkBehandlingstype.UBEHANDLET_MELDEKORT,
    2,
    1,
);
const énMeldeperiode = meldekort(
    'meldekort_2',
    '202501011002',
    ['2025-01-06'],
    BenkBehandlingstype.UBEHANDLET_MELDEKORT,
    0,
    1,
);

const renderTabell = () =>
    render(
        <RouterContext.Provider value={router}>
            <SaksbehandlerProvider
                initialSaksbehandler={{
                    brukernavn: 'Saks Behandler',
                    epost: 'saks.behandler@nav.no',
                    navIdent: 'Z123456',
                    roller: [SaksbehandlerRolle.SAKSBEHANDLER],
                    sladdes: false,
                    kanSeBenken: true,
                }}
            >
                <BenkVisningProvider tabData={tabData}>
                    <BenkMeldekortTabell
                        behandlinger={[flereMeldeperioder, énMeldeperiode]}
                        aktivSortering={'periode,ASC'}
                    />
                </BenkVisningProvider>
            </SaksbehandlerProvider>
        </RouterContext.Provider>,
    );

describe('BenkMeldekortTabell', () => {
    test('viser antall av hver type når raden har flere meldeperioder, og lenker alltid til meldekortfanen på personoversikten', () => {
        renderTabell();

        const kategorier = screen.getAllByText('Ubehandlet meldekort');
        expect(kategorier).toHaveLength(2);
        kategorier.forEach((kategori) => expect(kategori.closest('.aksel-tag')).not.toBeNull());
        // Kategorien og innsendingstypene vises i samme kolonne.
        expect(
            screen.getAllByRole('columnheader').map((header) => header.textContent),
        ).not.toContain('Kategori');
        expect(kategorier[0].closest('td')).toBe(screen.getByText('Førstegang (2)').closest('td'));
        expect(screen.getByText('Førstegang (2)')).toBeInTheDocument();
        expect(screen.getByText('Korrigering (1)')).toBeInTheDocument();
        expect(screen.getByText('Korrigering')).toBeInTheDocument();

        const [flere, én] = screen.getAllByText('Åpne').map((knapp) => knapp.closest('a'));
        expect(flere).toHaveAttribute(
            'href',
            personoversiktUrl('202501011001' as Saksnummer, PersonoversiktTab.Meldekort),
        );
        expect(én).toHaveAttribute(
            'href',
            personoversiktUrl('202501011002' as Saksnummer, PersonoversiktTab.Meldekort),
        );
    });
});
