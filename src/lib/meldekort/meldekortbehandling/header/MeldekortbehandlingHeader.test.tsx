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
import { MeldekortbehandlingHeader } from '~/lib/meldekort/meldekortbehandling/header/MeldekortbehandlingHeader';
import { sak } from '~test/rammebehandling';
import { meldekortbehandling } from '~test/meldekort';

const router = {
    query: {},
    pathname: '/',
    asPath: '/',
    push: jest.fn(async () => true),
    prefetch: jest.fn(async () => undefined),
    events: { on: jest.fn(), off: jest.fn(), emit: jest.fn() },
} as unknown as NextRouter;

const appRouter = { push: jest.fn() } as unknown as AppRouterInstance;

const renderHeader = (erAkkumulator: boolean) => {
    const behandling = meldekortbehandling({ erAkkumulator });
    render(
        <RouterContext.Provider value={router}>
            <AppRouterContext.Provider value={appRouter}>
                <NotificationProvider>
                    <SakProvider
                        sak={sak({ meldekortbehandlinger: { [behandling.id]: behandling } })}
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
        renderHeader(true);
        // Taggen og overskriften i tooltipen.
        expect(screen.getAllByText('Samler meldekort')).toHaveLength(2);
        expect(
            screen.getByText(/Nye meldekort fra bruker som ikke kan behandles automatisk/),
        ).toBeInTheDocument();
    });

    test('vises ikke for en vanlig behandling', () => {
        renderHeader(false);
        expect(screen.queryByText('Samler meldekort')).not.toBeInTheDocument();
    });
});
