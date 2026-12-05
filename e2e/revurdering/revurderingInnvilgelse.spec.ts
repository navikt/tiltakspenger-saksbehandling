import { expect, fellesHandlere, forventOverskrift, test } from '../felles/e2eFelles';
import { Rammebehandlingsstatus } from '~/lib/rammebehandling/typer/Rammebehandling';
import {
    RevurderingResultat,
    type OppdaterRevurderingInnvilgelseDTO,
} from '~/lib/rammebehandling/typer/Revurdering';
import {
    behandlingUrl,
    lagFalskBackend,
    lagStartetRevurdering,
    personoversiktUrl,
} from './revurderingTestUtils';
import { tilDato } from '~/types/DatoTid';

test.describe('Revurdering av innvilgelse', () => {
    test('saksbehandler kan ikke starte en ny revurdering av innvilgelse', async ({
        page,
        msw,
    }) => {
        const backend = lagFalskBackend();
        msw.use(...fellesHandlere(), ...backend.handlere);

        await page.goto(personoversiktUrl);
        await forventOverskrift(page, 'Personoversikt');

        await page.getByRole('button', { name: 'Opprett behandling' }).click();
        await page.getByRole('menuitem', { name: 'Opprett revurdering' }).click();

        const modal = page.getByRole('dialog', { name: 'Start revurdering' });
        await expect(modal.getByRole('radio', { name: 'Stans' })).toBeVisible();
        await expect(modal.getByRole('radio', { name: 'Omgjøring' })).toBeVisible();
        await expect(modal.getByRole('radio', { name: 'Innvilgelse' })).toHaveCount(0);
    });

    test('saksbehandler forlenger innvilgelsen i en åpen revurdering, lagrer og sender til beslutning', async ({
        page,
        msw,
    }) => {
        // 1. Revurderingen ble opprettet før revurdering av innvilgelse ble faset ut, og kan fortsatt behandles
        const backend = lagFalskBackend(
            lagStartetRevurdering({
                revurderingType: RevurderingResultat.INNVILGELSE,
                rammevedtakIdSomOmgjøres: null,
            }),
        );
        msw.use(...fellesHandlere(), ...backend.handlere);

        await page.goto(behandlingUrl);
        await forventOverskrift(page, 'Revurdering av innvilgelse');

        // Det eneste tiltaket er forhåndsvalgt, uten checkbox
        const tiltak = page.getByRole('group', { name: 'Arbeidsmarkedsopplæring' });
        await expect(tiltak).toBeVisible();
        await expect(tiltak.getByRole('checkbox')).toHaveCount(0);

        // 2. Forleng innvilgelsen ut tiltaksdeltakelsen
        await tiltak.getByRole('textbox', { name: 'Fra og med' }).fill('01.04.2025');
        await tiltak.getByRole('textbox', { name: 'Til og med' }).fill('30.06.2025');

        await expect(page.getByLabel('Dager per meldeperiode')).toHaveValue('10');
        await expect(
            page.getByRole('heading', { name: 'Vedtaksbrev for revurdering av innvilgelse' }),
        ).toBeVisible();
        await expect(page.getByRole('radio', { name: 'Nei' })).toBeChecked();

        await page
            .getByRole('textbox', { name: 'Begrunnelse vilkårsvurdering' })
            .fill('Tiltaket er forlenget');
        await page
            .getByRole('textbox', { name: 'Tekst til vedtaksbrev' })
            .fill('Du får tiltakspenger lenger');

        await expect(page.getByRole('button', { name: 'Send til beslutter' })).toBeDisabled();

        // 3. Lagre
        await page.getByRole('button', { name: 'Lagre', exact: true }).click();

        await expect
            .poll(() => backend.tilstand.oppdaterBodies)
            .toEqual([
                {
                    resultat: RevurderingResultat.INNVILGELSE,
                    begrunnelseVilkårsvurdering: 'Tiltaket er forlenget',
                    fritekstTilVedtaksbrev: 'Du får tiltakspenger lenger',
                    skalJournalføreNotat: { vilkårsvurdering: false, barnetillegg: false },
                    prioritering: null,
                    innvilgelsesperioder: {
                        tiltak: [
                            {
                                internDeltakelseId: 'deltakelse_1',
                                erReversertOpphør: false,
                                perioder: [
                                    {
                                        periode: {
                                            fraOgMed: tilDato('2025-04-01'),
                                            tilOgMed: tilDato('2025-06-30'),
                                        },
                                    },
                                ],
                            },
                        ],
                        antallDagerPerMeldeperiode: [
                            {
                                periode: {
                                    fraOgMed: tilDato('2025-04-01'),
                                    tilOgMed: tilDato('2025-06-30'),
                                },
                                antallDagerPerMeldeperiode: 10,
                            },
                        ],
                    },
                    barnetillegg: { begrunnelse: null, barn: [] },
                    skalSendeVedtaksbrev: true,
                } satisfies OppdaterRevurderingInnvilgelseDTO,
            ]);
        await expect(page.getByText('Behandlingen er lagret')).toBeVisible();

        // Skjemaet lastes på nytt fra den lagrede behandlingen, og periodene beholdes
        await expect(page.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('01.04.2025');
        await expect(page.getByRole('textbox', { name: 'Til og med' })).toHaveValue('30.06.2025');

        // 4. Send til beslutning
        await page.getByRole('button', { name: 'Send til beslutter' }).click();
        await page.getByRole('button', { name: 'Send til beslutning' }).click();

        await expect(page).toHaveURL(personoversiktUrl, { timeout: 30_000 });
        await expect(page.getByText('Vedtaket er sendt til beslutning.')).toBeVisible();
        expect(backend.tilstand.antallSendTilBeslutning).toBe(1);
        expect(backend.tilstand.revurdering?.status).toBe(
            Rammebehandlingsstatus.KLAR_TIL_BESLUTNING,
        );
    });
});
