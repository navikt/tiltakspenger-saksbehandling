/** @jest-environment jsdom */
import '@testing-library/jest-dom/jest-globals';
import { describe, expect, test } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { SakProvider } from '~/lib/sak/SakContext';
import { MeldekortbehandlingProvider } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { Meldeperiodebehandlinger } from '~/lib/meldekort/meldekortbehandling/meldeperioder/Meldeperiodebehandlinger';
import { sak } from '~test/rammebehandling';
import {
    FØRSTE_MANDAG,
    meldekortbehandling,
    meldeperiodebehandling,
    meldeperiodekjede,
} from '~test/meldekort';

describe('Meldeperiodebehandlinger', () => {
    test('viser tom tilstand når den siste meldeperioden fjernes', () => {
        const behandling = meldekortbehandling({
            meldeperioder: [meldeperiodebehandling(FØRSTE_MANDAG)],
        });

        render(
            <SakProvider
                sak={sak({
                    meldekortbehandlinger: { [behandling.id]: behandling },
                    meldeperiodeKjeder: [meldeperiodekjede(FØRSTE_MANDAG)],
                })}
            >
                <MeldekortbehandlingProvider id={behandling.id}>
                    <Meldeperiodebehandlinger />
                </MeldekortbehandlingProvider>
            </SakProvider>,
        );

        fireEvent.click(screen.getByRole('button', { name: 'Fjern valgt meldeperiode' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fjern' }));

        expect(
            screen.getByText(
                'Behandlingen har ingen meldeperioder. Legg til meldeperiodene som skal behandles.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Fjern valgt meldeperiode' }),
        ).not.toBeInTheDocument();
    });
});
