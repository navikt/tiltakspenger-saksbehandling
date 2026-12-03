import { tilDato } from '~/types/DatoTid';
import { describe, expect, test } from '@jest/globals';
import {
    antallDager,
    barnetilleggBarn,
    barnetilleggKandidat,
    barnetilleggV2,
    innvilgelsesperiode,
    innvilgelsesperioder,
    periode,
    revurderingForlengelse,
    sakMedInnvilgetVedtak,
    tiltaksdeltakelse,
} from '~test/rammebehandling';
import { skjemaBarn } from '~test/barnetilleggSkjema';
import {
    forlengelseInitialState,
    RevurderingForlengelseActions,
    revurderingForlengelseReducer,
    RevurderingForlengelseState,
    visesUtledetBarnetillegg,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { Periode } from '~/types/Periode';
import { BehandlingSkjemaType } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import {
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { BarnetilleggBarn } from '~/lib/rammebehandling/typer/Barnetillegg';
import { AntallDagerForPeriode } from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import { SakProps } from '~/lib/sak/SakTyper';

const superType = BehandlingSkjemaType.RevurderingForlengelse;

const vedtaksperiode = periode('2025-01-01', '2025-03-31');

const medDeltakelseFraVedtak = (p: Periode, antallDagerPerMeldeperiode: number) =>
    innvilgelsesperioder(
        [innvilgelsesperiode(p, { internDeltakelseId: 'deltakelse_vedtak' })],
        antallDagerPerMeldeperiode,
    );
const forlengelsesperiode = periode('2025-04-01', '2025-06-30');

const sak = sakMedInnvilgetVedtak(vedtaksperiode, {
    vedtak: { innvilgelsesperioder: medDeltakelseFraVedtak(vedtaksperiode, 6) },
});

const nyBehandling = revurderingForlengelse({
    tiltaksdeltakelserSomKanForlenges: ['deltakelse_vedtak'],
});

// Fyller 16 år 15. mai, midt i forlengelsen
const eldsteBarn = barnetilleggBarn('2009-05-15');
const yngsteBarn = barnetilleggBarn('2020-01-01');

const lagretForlengelse = (barn: BarnetilleggBarn[]) =>
    revurderingForlengelse({
        innvilgelsesperioder: medDeltakelseFraVedtak(forlengelsesperiode, 6),
        barnetillegg: barnetilleggV2(barn, [forlengelsesperiode]),
    });

// Barnetillegget backend har utledet og lagret fra vedtaket som forlenges
const lagretBehandling = lagretForlengelse([eldsteBarn, yngsteBarn]);
const lagredeBarn = [skjemaBarn('2009-05-15'), skjemaBarn('2020-01-01')];

const settHarEndretBarnetillegg = (
    harEndretBarnetillegg: boolean,
    behandling: RevurderingForlengelse,
): RevurderingForlengelseActions => ({
    superType,
    type: 'settHarValgtBarnetillegg',
    payload: { harEndretBarnetillegg, behandling },
});

const fjernYngsteBarn: RevurderingForlengelseActions = {
    superType,
    type: 'velgBarnetilleggBarn',
    payload: { barn: skjemaBarn('2020-01-01'), valgt: false },
};

const reduser = (
    state: RevurderingForlengelseState,
    ...actions: RevurderingForlengelseActions[]
): RevurderingForlengelseState => actions.reduce(revurderingForlengelseReducer, state);

const settTilOgMed = (
    tilOgMed: string,
    behandling: RevurderingForlengelse = nyBehandling,
    sakProps: SakProps = sak,
    internDeltakelseId: string = 'deltakelse_vedtak',
): RevurderingForlengelseActions => ({
    superType,
    type: 'settForlengelseTilOgMed',
    payload: { internDeltakelseId, tilOgMed: tilDato(tilOgMed), behandling, sak: sakProps },
});

const velgTiltaksdeltakelse = (
    internDeltakelseId: string,
    valgt: boolean,
    behandling: RevurderingForlengelse,
    sakProps: SakProps,
): RevurderingForlengelseActions => ({
    superType,
    type: 'velgForlengelseTiltaksdeltakelse',
    payload: { internDeltakelseId, valgt, behandling, sak: sakProps },
});

describe('revurderingForlengelseReducer', () => {
    test('til og med-dato gir én innvilgelsesperiode fra forlengelsen starter, med antall dager og deltakelse fra vedtaket', () => {
        const state = revurderingForlengelseReducer(
            forlengelseInitialState(nyBehandling),
            settTilOgMed('2025-06-30'),
        );

        expect(state).toEqual({
            resultat: RevurderingResultat.FORLENGELSE,
            forlengesFraOgMed: '2025-04-01',
            tiltaksdeltakelser: [
                { internDeltakelseId: 'deltakelse_vedtak', tilOgMed: '2025-06-30' },
            ],
            harEndretBarnetillegg: false,
            innvilgelse: {
                harValgtPeriode: true,
                innvilgelsesperioder: medDeltakelseFraVedtak(forlengelsesperiode, 6),
                harBarnetillegg: false,
                valgteBarn: [],
                manueltLagtTilBarn: [],
            },
        });
    });

    test('barna fra vedtaket som forlenges forhåndsvelges med hele innvilgelsesperioden', () => {
        // Backend gir barna fra vedtaket uten periodene som ble valgt der
        const behandling = revurderingForlengelse({
            tiltaksdeltakelserSomKanForlenges: ['deltakelse_vedtak'],
            barnetilleggKandidater: [
                barnetilleggKandidat('2020-01-01', {
                    søknadsopplysninger: null,
                    fraGjeldendeVedtak: true,
                }),
            ],
        });

        const state = revurderingForlengelseReducer(
            forlengelseInitialState(behandling),
            settTilOgMed('2025-06-30', behandling, sak),
        );

        expect(state.innvilgelse).toMatchObject({
            harBarnetillegg: true,
            valgteBarn: [skjemaBarn('2020-01-01')],
        });
    });

    test('barnetillegget backend har lagret brukes i skjemaet', () => {
        const state = forlengelseInitialState(lagretBehandling);

        expect(state.harEndretBarnetillegg).toBe(false);
        expect(state.innvilgelse).toMatchObject({
            harBarnetillegg: true,
            valgteBarn: lagredeBarn,
        });
        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(true);
    });

    test('det lagrede barnetillegget gjelder ikke lenger når til og med-datoen endres', () => {
        const state = revurderingForlengelseReducer(
            forlengelseInitialState(lagretBehandling),
            settTilOgMed('2025-05-31', lagretBehandling),
        );

        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(false);
    });

    test('det lagrede barnetillegget gjelder ikke lenger når et tiltak velges bort', () => {
        const state = revurderingForlengelseReducer(
            forlengelseInitialState(lagretBehandling),
            velgTiltaksdeltakelse('deltakelse_vedtak', false, lagretBehandling, sak),
        );

        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(false);
    });

    test('endring av barnetillegget markerer det som valgt av saksbehandler', () => {
        const state = revurderingForlengelseReducer(
            forlengelseInitialState(lagretBehandling),
            fjernYngsteBarn,
        );

        expect(state.harEndretBarnetillegg).toBe(true);
        expect(state.innvilgelse).toMatchObject({ valgteBarn: [skjemaBarn('2009-05-15')] });
    });

    test('valgt periode for et barn tilpasses ny til og med-dato', () => {
        const medValgtPeriode = reduser(forlengelseInitialState(lagretBehandling), {
            superType,
            type: 'settBarnetilleggPeriodevalg',
            payload: { key: skjemaBarn('2020-01-01').key, heleInnvilgelsesperioden: false },
        });

        const state = revurderingForlengelseReducer(
            medValgtPeriode,
            settTilOgMed('2025-05-31', lagretBehandling),
        );

        expect(state.harEndretBarnetillegg).toBe(true);
        expect(state.innvilgelse).toMatchObject({
            innvilgelsesperioder: medDeltakelseFraVedtak(periode('2025-04-01', '2025-05-31'), 6),
            valgteBarn: [
                skjemaBarn('2009-05-15'),
                skjemaBarn('2020-01-01', { perioder: [periode('2025-04-01', '2025-05-31')] }),
            ],
        });
    });

    test('når saksbehandler angrer valget av barnetillegg, brukes det lagrede barnetillegget igjen', () => {
        const lagret = forlengelseInitialState(lagretBehandling);

        const angret = reduser(
            lagret,
            fjernYngsteBarn,
            settHarEndretBarnetillegg(false, lagretBehandling),
        );

        expect(angret).toEqual(lagret);
    });

    test('lagret periode for et barn beholdes når saksbehandler angrer endringen uten å ha endret perioden', () => {
        const overstyrtPeriode = periode('2025-04-01', '2025-04-30');
        const behandling = lagretForlengelse([{ ...yngsteBarn, perioder: [overstyrtPeriode] }]);

        const state = reduser(
            forlengelseInitialState(behandling),
            settHarEndretBarnetillegg(true, behandling),
            settHarEndretBarnetillegg(false, behandling),
        );

        expect(state.innvilgelse).toMatchObject({
            harBarnetillegg: true,
            valgteBarn: [skjemaBarn('2020-01-01', { perioder: [overstyrtPeriode] })],
        });
    });

    test('det lagrede barnetillegget gjenopprettes uendret når til og med-datoen settes tilbake', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            settTilOgMed('2025-04-30', lagretBehandling),
            settTilOgMed('2025-06-30', lagretBehandling),
        );

        expect(state.innvilgelse).toMatchObject({
            harBarnetillegg: true,
            valgteBarn: lagredeBarn,
        });
        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(true);
    });

    test('saksbehandlers valg om å ikke gi barnetillegg beholdes når til og med-datoen endres', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            { superType, type: 'setHarSøktBarnetillegg', payload: { harSøkt: false } },
            settTilOgMed('2025-05-31', lagretBehandling),
        );

        expect(state.harEndretBarnetillegg).toBe(true);
        expect(state.innvilgelse).toMatchObject({ harBarnetillegg: false });
    });

    test('barnetillegg saksbehandler valgte da behandlingen ble lagret, vises ikke som utledet når valget angres', () => {
        const lagretMedValgtBarnetillegg = revurderingForlengelse({
            ...lagretBehandling,
            harEndretBarnetillegg: true,
        });

        const state = reduser(
            forlengelseInitialState(lagretMedValgtBarnetillegg),
            settHarEndretBarnetillegg(false, lagretMedValgtBarnetillegg),
        );

        expect(state.harEndretBarnetillegg).toBe(false);
        expect(visesUtledetBarnetillegg(state, lagretMedValgtBarnetillegg)).toBe(false);
    });

    test('antall dager valgt av saksbehandler beholdes når til og med-datoen endres', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            { superType, type: 'settAntallDager', payload: { antallDager: 2, index: 0 } },
            settTilOgMed('2025-05-31', lagretBehandling),
        );

        expect(state.innvilgelse).toMatchObject({
            innvilgelsesperioder: medDeltakelseFraVedtak(periode('2025-04-01', '2025-05-31'), 2),
        });
    });

    test.each([
        { antallDagerPerUke: 3, kanSendeInnHelgForMeldekort: false, forventet: 6 },
        { antallDagerPerUke: 6, kanSendeInnHelgForMeldekort: false, forventet: 10 },
        { antallDagerPerUke: 6, kanSendeInnHelgForMeldekort: true, forventet: 12 },
    ])(
        'antall dager utledes fra tiltaksdeltakelsen når vedtaket innvilget den sammen med et annet tiltak ($antallDagerPerUke dager per uke, kan melde helg: $kanSendeInnHelgForMeldekort)',
        ({ antallDagerPerUke, kanSendeInnHelgForMeldekort, forventet }) => {
            const sakMedToTiltak = {
                ...sakMedInnvilgetVedtak(vedtaksperiode, {
                    vedtak: {
                        innvilgelsesperioder: innvilgelsesperioder(
                            [
                                innvilgelsesperiode(vedtaksperiode, {
                                    internDeltakelseId: 'deltakelse_vedtak',
                                }),
                                innvilgelsesperiode(vedtaksperiode, {
                                    internDeltakelseId: 'deltakelse_annen',
                                }),
                            ],
                            14,
                        ),
                    },
                }),
                kanSendeInnHelgForMeldekort,
            };
            const behandling = revurderingForlengelse({
                tiltaksdeltakelserSomKanForlenges: ['deltakelse_vedtak'],
                saksopplysninger: {
                    ...nyBehandling.saksopplysninger,
                    tiltaksdeltagelse: [
                        tiltaksdeltakelse(
                            'deltakelse_vedtak',
                            periode('2025-01-01', '2025-06-30'),
                            antallDagerPerUke,
                        ),
                    ],
                },
            });

            const state = revurderingForlengelseReducer(
                forlengelseInitialState(behandling),
                settTilOgMed('2025-06-30', behandling, sakMedToTiltak),
            );

            expect(state.innvilgelse).toMatchObject({
                innvilgelsesperioder: medDeltakelseFraVedtak(forlengelsesperiode, forventet),
            });
        },
    );
});

describe('periodisering av antall dager ved forlengelse', () => {
    const delperioder = (...antallDagerForPerioder: AntallDagerForPeriode[]) => ({
        tiltak: [
            {
                internDeltakelseId: 'deltakelse_vedtak',
                erReversertOpphør: false,
                perioder: antallDagerForPerioder.map(({ periode }) => ({ periode })),
            },
        ],
        antallDagerPerMeldeperiode: antallDagerForPerioder,
    });

    const leggTilDelperiode: RevurderingForlengelseActions = {
        superType,
        type: 'leggTilForlengelseDelperiode',
        payload: {},
    };

    const settDelperiodeTilOgMed = (
        index: number,
        tilOgMed: string,
    ): RevurderingForlengelseActions => ({
        superType,
        type: 'settForlengelseDelperiodeTilOgMed',
        payload: { index, tilOgMed: tilDato(tilOgMed) },
    });

    const fjernDelperiode = (index: number): RevurderingForlengelseActions => ({
        superType,
        type: 'fjernForlengelseDelperiode',
        payload: { index },
    });

    const settAntallDager = (index: number, antall: number): RevurderingForlengelseActions => ({
        superType,
        type: 'settAntallDager',
        payload: { index, antallDager: antall },
    });

    // April med 6 dager, mai med 4 dager og juni med 2 dager
    const medTreDelperioder = reduser(
        forlengelseInitialState(nyBehandling),
        settTilOgMed('2025-06-30'),
        leggTilDelperiode,
        settDelperiodeTilOgMed(0, '2025-04-30'),
        leggTilDelperiode,
        settDelperiodeTilOgMed(1, '2025-05-31'),
        settAntallDager(1, 4),
        settAntallDager(2, 2),
    );

    test('ny delperiode deler den siste delperioden i to med samme antall dager', () => {
        const state = reduser(
            forlengelseInitialState(nyBehandling),
            settTilOgMed('2025-06-30'),
            leggTilDelperiode,
        );

        expect(state.innvilgelse.innvilgelsesperioder).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-05-15'), 6),
                antallDager(periode('2025-05-16', '2025-06-30'), 6),
            ),
        );
    });

    test('til og med-dato for en delperiode flytter starten på den neste', () => {
        expect(medTreDelperioder.innvilgelse.innvilgelsesperioder).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-04-30'), 6),
                antallDager(periode('2025-05-01', '2025-05-31'), 4),
                antallDager(periode('2025-06-01', '2025-06-30'), 2),
            ),
        );
    });

    test('til og med-dato for en delperiode som ikke er innenfor den og den neste, ignoreres', () => {
        expect(
            reduser(
                medTreDelperioder,
                settDelperiodeTilOgMed(0, '2025-05-31'),
                settDelperiodeTilOgMed(1, '2025-04-30'),
                settDelperiodeTilOgMed(2, '2025-06-15'),
            ),
        ).toEqual(medTreDelperioder);
    });

    test('fjernet delperiode slås sammen med den foregående', () => {
        expect(
            reduser(medTreDelperioder, fjernDelperiode(1)).innvilgelse.innvilgelsesperioder,
        ).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-05-31'), 6),
                antallDager(periode('2025-06-01', '2025-06-30'), 2),
            ),
        );
    });

    test('fjernet første delperiode slås sammen med den neste', () => {
        expect(
            reduser(medTreDelperioder, fjernDelperiode(0)).innvilgelse.innvilgelsesperioder,
        ).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-05-31'), 4),
                antallDager(periode('2025-06-01', '2025-06-30'), 2),
            ),
        );
    });

    test('ny til og med-dato for forlengelsen fjerner delperiodene etter datoen og tilpasser den siste', () => {
        expect(
            reduser(medTreDelperioder, settTilOgMed('2025-05-10')).innvilgelse.innvilgelsesperioder,
        ).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-04-30'), 6),
                antallDager(periode('2025-05-01', '2025-05-10'), 4),
            ),
        );
    });

    test('senere til og med-dato for forlengelsen forlenger den siste delperioden', () => {
        expect(
            reduser(medTreDelperioder, settTilOgMed('2025-07-31')).innvilgelse.innvilgelsesperioder,
        ).toEqual(
            delperioder(
                antallDager(periode('2025-04-01', '2025-04-30'), 6),
                antallDager(periode('2025-05-01', '2025-05-31'), 4),
                antallDager(periode('2025-06-01', '2025-07-31'), 2),
            ),
        );
    });

    test('lagret periodisering vises som delperioder', () => {
        const lagret = revurderingForlengelse({
            innvilgelsesperioder: delperioder(
                antallDager(periode('2025-04-01', '2025-04-30'), 6),
                antallDager(periode('2025-05-01', '2025-06-30'), 4),
            ),
        });

        expect(forlengelseInitialState(lagret)).toMatchObject({
            tiltaksdeltakelser: [
                { internDeltakelseId: 'deltakelse_vedtak', tilOgMed: '2025-06-30' },
            ],
            innvilgelse: {
                innvilgelsesperioder: delperioder(
                    antallDager(periode('2025-04-01', '2025-04-30'), 6),
                    antallDager(periode('2025-05-01', '2025-06-30'), 4),
                ),
            },
        });
    });
});

describe('valg av tiltaksdeltakelse ved forlengelse', () => {
    const sakMedToTiltak = sakMedInnvilgetVedtak(vedtaksperiode, {
        vedtak: {
            innvilgelsesperioder: {
                tiltak: [
                    {
                        internDeltakelseId: 'deltakelse_tidlig',
                        erReversertOpphør: false,
                        perioder: [
                            { periode: periode('2025-01-01', '2025-01-31') },
                            { periode: periode('2025-03-01', '2025-03-31') },
                        ],
                    },
                    innvilgelsesperiode(periode('2025-02-01', '2025-02-28'), {
                        internDeltakelseId: 'deltakelse_vedtak',
                    }),
                ],
                antallDagerPerMeldeperiode: [
                    antallDager(periode('2025-01-01', '2025-01-31'), 4),
                    antallDager(periode('2025-02-01', '2025-02-28'), 8),
                    antallDager(periode('2025-03-01', '2025-03-31'), 6),
                ],
            },
        },
    });

    const behandlingMedToTiltak = revurderingForlengelse({
        tiltaksdeltakelserSomKanForlenges: ['deltakelse_tidlig', 'deltakelse_vedtak'],
        saksopplysninger: {
            ...nyBehandling.saksopplysninger,
            tiltaksdeltagelse: [
                tiltaksdeltakelse('deltakelse_tidlig', periode('2025-01-01', '2025-05-31'), 2),
                tiltaksdeltakelse('deltakelse_vedtak', periode('2025-01-01', '2025-06-30'), 3),
            ],
        },
    });

    test('tiltaket er forhåndsvalgt når vedtaket bare kan forlenges for ett tiltak', () => {
        expect(forlengelseInitialState(nyBehandling)).toMatchObject({
            tiltaksdeltakelser: [{ internDeltakelseId: 'deltakelse_vedtak' }],
            innvilgelse: {
                harValgtPeriode: false,
                innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
            },
        });
    });

    test('ingen tiltak er forhåndsvalgt når vedtaket kan forlenges for flere tiltak', () => {
        expect(forlengelseInitialState(behandlingMedToTiltak).tiltaksdeltakelser).toEqual([]);
    });

    test('til og med-dato for et tiltak som ikke er valgt, ignoreres', () => {
        const initial = forlengelseInitialState(behandlingMedToTiltak);

        expect(
            revurderingForlengelseReducer(
                initial,
                settTilOgMed('2025-06-30', behandlingMedToTiltak, sakMedToTiltak),
            ),
        ).toEqual(initial);
    });

    test('perioden er ikke valgt før tiltaket har fått en til og med-dato', () => {
        const medTiltak = revurderingForlengelseReducer(
            forlengelseInitialState(behandlingMedToTiltak),
            velgTiltaksdeltakelse('deltakelse_vedtak', true, behandlingMedToTiltak, sakMedToTiltak),
        );

        expect(medTiltak).toMatchObject({
            tiltaksdeltakelser: [{ internDeltakelseId: 'deltakelse_vedtak' }],
            innvilgelse: { harValgtPeriode: false },
        });

        const medTilOgMed = revurderingForlengelseReducer(
            medTiltak,
            settTilOgMed('2025-06-30', behandlingMedToTiltak, sakMedToTiltak),
        );

        // Antall dager hentes fra den siste perioden vedtaket innvilget for tiltaket, ikke fra slutten av vedtaket.
        expect(medTilOgMed.innvilgelse).toMatchObject({
            harValgtPeriode: true,
            innvilgelsesperioder: medDeltakelseFraVedtak(forlengelsesperiode, 8),
        });
    });

    test('flere tiltak forlenges hver til sin dato, og forlengelsen deles opp der et tiltak slutter', () => {
        const state = reduser(
            forlengelseInitialState(behandlingMedToTiltak),
            velgTiltaksdeltakelse('deltakelse_vedtak', true, behandlingMedToTiltak, sakMedToTiltak),
            settTilOgMed('2025-06-30', behandlingMedToTiltak, sakMedToTiltak),
            velgTiltaksdeltakelse('deltakelse_tidlig', true, behandlingMedToTiltak, sakMedToTiltak),
            settTilOgMed('2025-05-31', behandlingMedToTiltak, sakMedToTiltak, 'deltakelse_tidlig'),
        );

        // Tiltakene holdes i rekkefølgen backend gir dem, uansett rekkefølgen de ble valgt i.
        expect(state.tiltaksdeltakelser).toEqual([
            { internDeltakelseId: 'deltakelse_tidlig', tilOgMed: '2025-05-31' },
            { internDeltakelseId: 'deltakelse_vedtak', tilOgMed: '2025-06-30' },
        ]);
        // Vedtaket innvilget aldri tiltakene sammen, så antall dager utledes fra tiltaksdeltakelsene der de overlapper.
        expect(state.innvilgelse).toEqual(
            expect.objectContaining({
                harValgtPeriode: true,
                innvilgelsesperioder: {
                    tiltak: [
                        innvilgelsesperiode(periode('2025-04-01', '2025-05-31'), {
                            internDeltakelseId: 'deltakelse_tidlig',
                        }),
                        {
                            internDeltakelseId: 'deltakelse_vedtak',
                            erReversertOpphør: false,
                            perioder: [
                                { periode: periode('2025-04-01', '2025-05-31') },
                                { periode: periode('2025-06-01', '2025-06-30') },
                            ],
                        },
                    ],
                    antallDagerPerMeldeperiode: [
                        antallDager(periode('2025-04-01', '2025-05-31'), 10),
                        antallDager(periode('2025-06-01', '2025-06-30'), 8),
                    ],
                },
            }),
        );

        // Bortvalgt tiltak fjernes, og forlengelsen gjelder bare det gjenværende.
        expect(
            reduser(
                state,
                velgTiltaksdeltakelse(
                    'deltakelse_tidlig',
                    false,
                    behandlingMedToTiltak,
                    sakMedToTiltak,
                ),
            ).innvilgelse,
        ).toMatchObject({
            harValgtPeriode: true,
            innvilgelsesperioder: medDeltakelseFraVedtak(forlengelsesperiode, 8),
        });
    });

    test('lagret forlengelse av flere tiltak gjenopprettes med til og med-dato for hvert tiltak', () => {
        const lagret = revurderingForlengelse({
            tiltaksdeltakelserSomKanForlenges: ['deltakelse_tidlig', 'deltakelse_vedtak'],
            innvilgelsesperioder: {
                // Backend slår sammen tilstøtende perioder for samme tiltak.
                tiltak: [
                    innvilgelsesperiode(periode('2025-04-01', '2025-06-30'), {
                        internDeltakelseId: 'deltakelse_vedtak',
                    }),
                    innvilgelsesperiode(periode('2025-04-01', '2025-05-31'), {
                        internDeltakelseId: 'deltakelse_tidlig',
                    }),
                ],
                antallDagerPerMeldeperiode: [
                    antallDager(periode('2025-04-01', '2025-05-31'), 10),
                    antallDager(periode('2025-06-01', '2025-06-30'), 8),
                ],
            },
        });

        expect(forlengelseInitialState(lagret)).toMatchObject({
            tiltaksdeltakelser: [
                { internDeltakelseId: 'deltakelse_tidlig', tilOgMed: '2025-05-31' },
                { internDeltakelseId: 'deltakelse_vedtak', tilOgMed: '2025-06-30' },
            ],
            innvilgelse: {
                harValgtPeriode: true,
                innvilgelsesperioder: {
                    antallDagerPerMeldeperiode: [
                        antallDager(periode('2025-04-01', '2025-05-31'), 10),
                        antallDager(periode('2025-06-01', '2025-06-30'), 8),
                    ],
                },
            },
        });
    });
});
