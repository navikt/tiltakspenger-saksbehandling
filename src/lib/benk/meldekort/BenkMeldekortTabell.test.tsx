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
import { MeldeperiodekjedeTab } from '~/lib/meldekort/meldeperiodekjede/høyre-seksjon/MeldeperiodekjedeHøyreSeksjon';
import { tilDato, tilTidspunkt } from '~/types/DatoTid';
import { meldeperiodeUrl, personoversiktUrl } from '~/utils/urls';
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
): BenkMeldekortMedTilgang => ({
    type,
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
    beløp: null,
    prioritering: null,
    gyldigeKommandoer: [],
});

const flereMeldeperioder = meldekort(
    'meldekort_1',
    '202501011001',
    ['2025-01-06', '2025-01-20', '2025-02-03'],
    BenkBehandlingstype.INNSENDT_OG_KORRIGERT_MELDEKORT,
);
const énMeldeperiode = meldekort(
    'meldekort_2',
    '202501011002',
    ['2025-01-06'],
    BenkBehandlingstype.KORRIGERT_MELDEKORT,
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
    test('viser antall ubehandlede og lenker til meldekortfanen på personoversikten når raden har flere meldeperioder', () => {
        renderTabell();

        expect(screen.getByText('Innsendt og korrigert (3)')).toBeInTheDocument();
        expect(screen.getByText('Korrigert meldekort')).toBeInTheDocument();

        const [flere, én] = screen.getAllByText('Åpne').map((knapp) => knapp.closest('a'));
        expect(flere).toHaveAttribute(
            'href',
            personoversiktUrl('202501011001' as Saksnummer, PersonoversiktTab.Meldekort),
        );
        expect(én).toHaveAttribute(
            'href',
            meldeperiodeUrl(
                '202501011002' as Saksnummer,
                énMeldeperiode.meldeperioder[0],
                MeldeperiodekjedeTab.BrukersMeldekort,
            ),
        );
    });
});
