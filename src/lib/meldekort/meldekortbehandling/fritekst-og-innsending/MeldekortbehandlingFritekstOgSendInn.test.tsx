/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { NextRouter } from 'next/router';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import {
    AppRouterContext,
    AppRouterInstance,
} from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { NotificationProvider } from '~/lib/_felles/notifications/NotificationContext';
import { SakProvider } from '~/lib/sak/SakContext';
import { MeldekortbehandlingProvider } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { MeldekortbehandlingFritekstOgSendInn } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/MeldekortbehandlingFritekstOgSendInn';
import {
    MeldekortbehandlingProps,
    MeldekortbehandlingStatus,
} from '~/lib/meldekort/typer/Meldekortbehandling';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import { sak } from '~test/rammebehandling';
import { FØRSTE_MANDAG, meldekortbehandling, meldeperiodekjede } from '~test/meldekort';

const router = {
    query: {},
    pathname: '/',
    asPath: '/',
    push: jest.fn(async () => true),
    prefetch: jest.fn(async () => undefined),
    events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
} as unknown as NextRouter;

const appRouter = { push: jest.fn() } as unknown as AppRouterInstance;

const renderSteg = (behandling: MeldekortbehandlingProps) =>
    render(
        <RouterContext.Provider value={router}>
            <AppRouterContext.Provider value={appRouter}>
                <NotificationProvider>
                    <SakProvider
                        sak={sak({
                            meldekortbehandlinger: { [behandling.id]: behandling },
                            meldeperiodeKjeder: [meldeperiodekjede(FØRSTE_MANDAG)],
                        })}
                    >
                        <MeldekortbehandlingProvider id={behandling.id}>
                            <MeldekortbehandlingFritekstOgSendInn />
                        </MeldekortbehandlingProvider>
                    </SakProvider>
                </NotificationProvider>
            </AppRouterContext.Provider>
        </RouterContext.Provider>,
    );

/** Skillelinjer skal bare stå mellom to seksjoner, aldri først, sist eller to på rad. */
const forventSkillelinjerKunMellomSeksjoner = (container: HTMLElement) => {
    const elementer = Array.from(container.children);
    const erSkillelinje = (element: Element | undefined) => element?.tagName === 'HR';

    expect(erSkillelinje(elementer.at(0))).toBe(false);
    expect(erSkillelinje(elementer.at(-1))).toBe(false);
    elementer.forEach((element, index) => {
        if (erSkillelinje(element)) {
            expect(erSkillelinje(elementer[index + 1])).toBe(false);
        }
    });
};

describe('skillelinjer i steg 3 av meldekortbehandlingen', () => {
    test('står mellom alle seksjonene når alle vises', () => {
        const { container } = renderSteg(meldekortbehandling());

        expect(screen.getByRole('checkbox', { name: /Samle nye meldekort/ })).toBeInTheDocument();
        expect(screen.getAllByRole('separator')).toHaveLength(4);
        forventSkillelinjerKunMellomSeksjoner(container);
    });

    test.each([
        {
            beskrivelse: 'en godkjent behandling uten meldeperioder, som ingen kan behandle',
            behandling: meldekortbehandling({
                status: MeldekortbehandlingStatus.GODKJENT,
                meldeperioder: [],
                gyldigeKommandoer: [],
            }),
            antall: 1,
        },
        {
            beskrivelse: 'en behandling under beslutning',
            behandling: meldekortbehandling({
                status: MeldekortbehandlingStatus.UNDER_BESLUTNING,
                gyldigeKommandoer: [SaksbehandlerBehandlingKommando.Beslutte],
            }),
            antall: 3,
        },
    ])('står bare mellom seksjonene som vises for $beskrivelse', ({ behandling, antall }) => {
        const { container } = renderSteg(behandling);

        expect(screen.getAllByRole('separator')).toHaveLength(antall);
        forventSkillelinjerKunMellomSeksjoner(container);
    });
});
