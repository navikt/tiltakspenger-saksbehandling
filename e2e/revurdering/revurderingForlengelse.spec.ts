import { expect, fellesHandlere, forventOverskrift, test } from '../felles/e2eFelles';
import {
    RevurderingResultat,
    type StartRevurderingDTO,
} from '~/lib/rammebehandling/typer/Revurdering';
import {
    behandlingUrl,
    lagFalskBackend,
    personoversiktUrl,
    VEDTAK_ID,
} from './revurderingTestUtils';

test.describe('Forlengelse', () => {
    test('saksbehandler oppretter forlengelse fra menyen og velger vedtaket som forlenges', async ({
        page,
        msw,
    }) => {
        const backend = lagFalskBackend();
        msw.use(...fellesHandlere(), ...backend.handlere);

        await page.goto(personoversiktUrl);
        await forventOverskrift(page, 'Personoversikt');

        await page.getByRole('button', { name: 'Opprett behandling' }).click();
        await page.getByRole('menuitem', { name: 'Opprett forlengelse' }).click();

        const modal = page.getByRole('dialog', { name: 'Opprett forlengelse' });
        const vedtak = modal.getByRole('radio', { name: /^Innvilgelse iverksatt/ });
        await expect(vedtak).toBeChecked();
        await expect(modal.getByText('forlenges fra 01.04.2025')).toBeVisible();

        await modal.getByRole('button', { name: 'Opprett forlengelse' }).click();

        await expect(page).toHaveURL(behandlingUrl, { timeout: 30_000 });
        expect(backend.tilstand.startBodies).toEqual([
            {
                revurderingType: RevurderingResultat.FORLENGELSE,
                rammevedtakIdSomForlenges: VEDTAK_ID,
            } satisfies StartRevurderingDTO,
        ]);
    });
});
