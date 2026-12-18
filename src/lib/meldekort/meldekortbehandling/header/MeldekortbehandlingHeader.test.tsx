/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextRouter } from 'next/router';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import {
    AppRouterContext,
    AppRouterInstance,
} from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { NotificationProvider } from '~/lib/_felles/notifications/NotificationContext';
import { SakProvider } from '~/lib/sak/SakContext';
import { MeldekortbehandlingProvider } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { MeldekortbehandlingHeader } from '~/lib/meldekort/meldekortbehandling/header/MeldekortbehandlingHeader';
import { sak } from '~test/rammebehandling';
import { ANDRE_MANDAG, meldekortbehandling, meldeperiodekjede } from '~test/meldekort';
import { MeldekortbehandlingProps } from '~/lib/meldekort/typer/Meldekortbehandling';
import { MeldeperiodekjedeProps } from '~/lib/meldekort/typer/Meldeperiodekjede';
import { BrukersMeldekortKjedeStatus } from '~/lib/meldekort/typer/BrukersMeldekort';

const router = {
    query: {},
    pathname: '/',
    asPath: '/',
    push: jest.fn(async () => true),
    prefetch: jest.fn(async () => undefined),
    events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
} as unknown as NextRouter;

const appRouter = { push: jest.fn() } as unknown as AppRouterInstance;

const renderHeader = (
    overstyringer: Partial<MeldekortbehandlingProps> = {},
    meldeperiodeKjeder: MeldeperiodekjedeProps[] = [],
) => {
    const behandling = meldekortbehandling(overstyringer);
    render(
        <RouterContext.Provider value={router}>
            <AppRouterContext.Provider value={appRouter}>
                <NotificationProvider>
                    <SakProvider
                        sak={sak({
                            meldekortbehandlinger: { [behandling.id]: behandling },
                            meldeperiodeKjeder,
                        })}
                    >
                        <MeldekortbehandlingProvider id={behandling.id}>
                            <MeldekortbehandlingHeader />
                        </MeldekortbehandlingProvider>
                    </SakProvider>
                </NotificationProvider>
            </AppRouterContext.Provider>
        </RouterContext.Provider>,
    );
};

describe('akkumulatortaggen i headeren', () => {
    test('vises med forklaring for en akkumulator', () => {
        renderHeader({ erAkkumulator: true });
        // Taggen og overskriften i tooltipen.
        expect(screen.getAllByText('Samler meldekort')).toHaveLength(2);
        expect(
            screen.getByText(/Nye meldekort fra bruker som ikke kan behandles automatisk/),
        ).toBeInTheDocument();
    });

    test('vises ikke for en vanlig behandling', () => {
        renderHeader({ erAkkumulator: false });
        expect(screen.queryByText('Samler meldekort')).not.toBeInTheDocument();
    });
});

describe('varselet om ubehandlede meldekort i headeren', () => {
    const ubehandletKjede = meldeperiodekjede(ANDRE_MANDAG, {
        brukersMeldekortStatus: BrukersMeldekortKjedeStatus.VENTER_BEHANDLING,
    });

    test('legger til de ubehandlede meldeperiodene i behandlingen', () => {
        renderHeader({}, [ubehandletKjede]);

        fireEvent.click(screen.getByRole('button', { name: 'Legg til alle ubehandlede (1)' }));

        expect(screen.queryByText(/med ubehandlet meldekort på saken/)).not.toBeInTheDocument();
    });

    test('viser ikke knappen når behandlingen ikke kan redigeres', () => {
        renderHeader({ gyldigeKommandoer: [] }, [ubehandletKjede]);

        expect(screen.getByText(/med ubehandlet meldekort på saken/)).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /Legg til alle ubehandlede/ }),
        ).not.toBeInTheDocument();
    });
});
