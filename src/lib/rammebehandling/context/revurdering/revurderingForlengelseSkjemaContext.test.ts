import { tilDato } from '~/types/DatoTid';
import { describe, expect, test } from '@jest/globals';
import {
    barnetilleggBarn,
    barnetilleggKandidat,
    barnetilleggV2,
    innvilgelsesperiode,
    innvilgelsesperioder,
    periode,
    revurderingForlengelse,
    sakMedInnvilgetVedtak,
    standardTiltaksdeltakelse,
    tiltaksdeltakelse,
} from '~test/rammebehandling';
import { skjemaBarn } from '~test/barnetilleggSkjema';
import {
    forlengelseInitialState,
    RevurderingForlengelseActions,
    revurderingForlengelseReducer,
    RevurderingForlengelseState,
    standardAntallDagerForForlengelse,
    visesUtledetBarnetillegg,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { Periode } from '~/types/Periode';
import { BehandlingSkjemaType } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import {
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { BarnetilleggBarn } from '~/lib/rammebehandling/typer/Barnetillegg';
import { SakProps } from '~/lib/sak/SakTyper';

const superType = BehandlingSkjemaType.RevurderingForlengelse;

const vedtaksperiode = periode('2025-01-01', '2025-03-31');
const forlengelsesperiode = periode('2025-04-01', '2025-06-30');

const DELTAKELSE = standardTiltaksdeltakelse.internDeltakelseId;
const ANNEN_DELTAKELSE = 'deltakelse_annen';
const IKKE_FORLENGBAR_DELTAKELSE = 'deltakelse_ikke_forlengbar';

const medDeltakelse = (p: Periode, antallDagerPerMeldeperiode: number) =>
    innvilgelsesperioder(
        [innvilgelsesperiode(p, { internDeltakelseId: DELTAKELSE })],
        antallDagerPerMeldeperiode,
    );

const sak = sakMedInnvilgetVedtak(vedtaksperiode, {
    vedtak: { innvilgelsesperioder: medDeltakelse(vedtaksperiode, 6) },
});

// Den andre deltakelsen startet etter vedtaket ble fattet, og slutter før den første.
const nyBehandling = revurderingForlengelse({
    tiltaksdeltakelserSomKanForlenges: [DELTAKELSE, ANNEN_DELTAKELSE],
    innvilgbarePerioder: [
        { internDeltakelseId: DELTAKELSE, periode: standardTiltaksdeltakelse.periode },
        { internDeltakelseId: ANNEN_DELTAKELSE, periode: periode('2025-02-01', '2025-05-31') },
        {
            internDeltakelseId: IKKE_FORLENGBAR_DELTAKELSE,
            periode: periode('2025-01-01', '2025-06-30'),
        },
    ],
});

// Fyller 16 år 15. mai, midt i forlengelsen
const eldsteBarn = barnetilleggBarn('2009-05-15');
const yngsteBarn = barnetilleggBarn('2020-01-01');

const lagretForlengelse = (barn: BarnetilleggBarn[]) =>
    revurderingForlengelse({
        ...nyBehandling,
        innvilgelsesperioder: medDeltakelse(forlengelsesperiode, 6),
        barnetillegg: barnetilleggV2(barn, [forlengelsesperiode]),
    });

// Barnetillegget backend har utledet og lagret fra vedtaket som forlenges
const lagretBehandling = lagretForlengelse([eldsteBarn, yngsteBarn]);
const lagredeBarn = [skjemaBarn('2009-05-15'), skjemaBarn('2020-01-01')];

const reduser = (
    state: RevurderingForlengelseState,
    ...actions: RevurderingForlengelseActions[]
): RevurderingForlengelseState => actions.reduce(revurderingForlengelseReducer, state);

const velgTiltak = (
    internDeltakelseId: string,
    valgt: boolean,
    behandling: RevurderingForlengelse = nyBehandling,
    sakProps: SakProps = sak,
): RevurderingForlengelseActions => ({
    superType,
    type: 'velgTiltak',
    payload: {
        tiltak: { internDeltakelseId, erReversertOpphør: false },
        valgt,
        behandling,
        kanSendeInnHelgForMeldekort: sakProps.kanSendeInnHelgForMeldekort,
        standardAntallDager: standardAntallDagerForForlengelse(behandling, sakProps),
    },
});

const settTilOgMed = (
    tilOgMed: string,
    behandling: RevurderingForlengelse = lagretBehandling,
    internDeltakelseId: string = DELTAKELSE,
): RevurderingForlengelseActions => ({
    superType,
    type: 'oppdaterTiltakPeriode',
    payload: {
        tiltak: { internDeltakelseId, erReversertOpphør: false },
        index: 0,
        periodeOppdatering: { tilOgMed: tilDato(tilOgMed) },
        behandling,
        kanSendeInnHelgForMeldekort: sak.kanSendeInnHelgForMeldekort,
        standardAntallDager: standardAntallDagerForForlengelse(behandling, sak),
    },
});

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

describe('valg av tiltak ved forlengelse', () => {
    test('uten lagrede perioder er ingen tiltak valgt', () => {
        expect(forlengelseInitialState(nyBehandling)).toEqual({
            resultat: RevurderingResultat.FORLENGELSE,
            forlengesFraOgMed: '2025-04-01',
            harEndretBarnetillegg: false,
            innvilgelse: {
                harValgtPeriode: false,
                innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
            },
        });
    });

    test('et valgt tiltak forhåndsutfylles fra forlengelsen starter til deltakelsen slutter, med antall dager fra vedtaket', () => {
        const state = reduser(forlengelseInitialState(nyBehandling), velgTiltak(DELTAKELSE, true));

        expect(state.innvilgelse).toEqual({
            harValgtPeriode: true,
            innvilgelsesperioder: medDeltakelse(forlengelsesperiode, 6),
            harBarnetillegg: false,
            valgteBarn: [],
            manueltLagtTilBarn: [],
        });
    });

    test('hvert tiltak har egne perioder, og antall dager settes for hver delperiode', () => {
        const state = reduser(
            forlengelseInitialState(nyBehandling),
            velgTiltak(DELTAKELSE, true),
            velgTiltak(ANNEN_DELTAKELSE, true),
        );

        expect(state.innvilgelse.innvilgelsesperioder.tiltak).toEqual([
            innvilgelsesperiode(forlengelsesperiode, { internDeltakelseId: DELTAKELSE }),
            innvilgelsesperiode(periode('2025-04-01', '2025-05-31'), {
                internDeltakelseId: ANNEN_DELTAKELSE,
            }),
        ]);
        expect(
            state.innvilgelse.innvilgelsesperioder.antallDagerPerMeldeperiode.map(
                (it) => it.periode,
            ),
        ).toEqual([periode('2025-04-01', '2025-05-31'), periode('2025-06-01', '2025-06-30')]);
        // Deltakelsen var innvilget alene i vedtaket, så antall dager derfra gjelder bare der den er alene.
        expect(
            state.innvilgelse.innvilgelsesperioder.antallDagerPerMeldeperiode.at(1)
                ?.antallDagerPerMeldeperiode,
        ).toBe(6);
    });

    test('et tiltak som er valgt bort, fjernes fra forlengelsen', () => {
        const state = reduser(
            forlengelseInitialState(nyBehandling),
            velgTiltak(DELTAKELSE, true),
            velgTiltak(ANNEN_DELTAKELSE, true),
            velgTiltak(ANNEN_DELTAKELSE, false),
        );

        expect(state.innvilgelse.innvilgelsesperioder).toEqual(
            medDeltakelse(forlengelsesperiode, 6),
        );
    });

    test('et tiltak vedtaket ikke kan forlenges for, kan ikke velges', () => {
        expect(() =>
            reduser(
                forlengelseInitialState(nyBehandling),
                velgTiltak(IKKE_FORLENGBAR_DELTAKELSE, true),
            ),
        ).toThrow();
    });

    test('lagrede perioder gir valgte tiltak', () => {
        expect(forlengelseInitialState(lagretBehandling).innvilgelse).toMatchObject({
            harValgtPeriode: true,
            innvilgelsesperioder: medDeltakelse(forlengelsesperiode, 6),
        });
    });
});

describe('barnetillegg ved forlengelse', () => {
    test('barna fra vedtaket som forlenges forhåndsvelges med hele innvilgelsesperioden', () => {
        // Backend gir barna fra vedtaket uten periodene som ble valgt der
        const behandling = revurderingForlengelse({
            ...nyBehandling,
            barnetilleggKandidater: [
                barnetilleggKandidat('2020-01-01', {
                    søknadsopplysninger: null,
                    fraGjeldendeVedtak: true,
                }),
            ],
        });

        const state = reduser(
            forlengelseInitialState(behandling),
            velgTiltak(DELTAKELSE, true, behandling),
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

    test('det lagrede barnetillegget gjelder ikke lenger når en periode endres', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            settTilOgMed('2025-05-31'),
        );

        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(false);
    });

    test('det lagrede barnetillegget gjelder ikke lenger når et tiltak legges til', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            velgTiltak(ANNEN_DELTAKELSE, true, lagretBehandling),
        );

        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(false);
    });

    test('endring av barnetillegget markerer det som valgt av saksbehandler', () => {
        const state = reduser(forlengelseInitialState(lagretBehandling), fjernYngsteBarn);

        expect(state.harEndretBarnetillegg).toBe(true);
        expect(state.innvilgelse).toMatchObject({ valgteBarn: [skjemaBarn('2009-05-15')] });
    });

    test('valgt periode for et barn tilpasses nye perioder for tiltakene', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            {
                superType,
                type: 'settBarnetilleggPeriodevalg',
                payload: { key: skjemaBarn('2020-01-01').key, heleInnvilgelsesperioden: false },
            },
            settTilOgMed('2025-05-31'),
        );

        expect(state.harEndretBarnetillegg).toBe(true);
        expect(state.innvilgelse).toMatchObject({
            innvilgelsesperioder: medDeltakelse(periode('2025-04-01', '2025-05-31'), 6),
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

    test('det lagrede barnetillegget gjenopprettes uendret når periodene settes tilbake', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            settTilOgMed('2025-04-30'),
            settTilOgMed('2025-06-30'),
        );

        expect(state.innvilgelse).toMatchObject({
            harBarnetillegg: true,
            valgteBarn: lagredeBarn,
        });
        expect(visesUtledetBarnetillegg(state, lagretBehandling)).toBe(true);
    });

    test('saksbehandlers valg om å ikke gi barnetillegg beholdes når periodene endres', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            { superType, type: 'setHarSøktBarnetillegg', payload: { harSøkt: false } },
            settTilOgMed('2025-05-31'),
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
});

describe('antall dager ved forlengelse', () => {
    test('antall dager valgt av saksbehandler beholdes når perioden endres', () => {
        const state = reduser(
            forlengelseInitialState(lagretBehandling),
            { superType, type: 'settAntallDager', payload: { antallDager: 2, index: 0 } },
            settTilOgMed('2025-05-31'),
        );

        expect(state.innvilgelse).toMatchObject({
            innvilgelsesperioder: medDeltakelse(periode('2025-04-01', '2025-05-31'), 2),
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
                                    internDeltakelseId: DELTAKELSE,
                                }),
                                innvilgelsesperiode(vedtaksperiode, {
                                    internDeltakelseId: 'deltakelse_i_vedtaket',
                                }),
                            ],
                            14,
                        ),
                    },
                }),
                kanSendeInnHelgForMeldekort,
            };
            const behandling = revurderingForlengelse({
                ...nyBehandling,
                saksopplysninger: {
                    ...nyBehandling.saksopplysninger,
                    tiltaksdeltagelse: [
                        tiltaksdeltakelse(
                            DELTAKELSE,
                            standardTiltaksdeltakelse.periode,
                            antallDagerPerUke,
                        ),
                    ],
                },
            });

            const state = reduser(
                forlengelseInitialState(behandling),
                velgTiltak(DELTAKELSE, true, behandling, sakMedToTiltak),
            );

            expect(state.innvilgelse).toMatchObject({
                innvilgelsesperioder: medDeltakelse(forlengelsesperiode, forventet),
            });
        },
    );
});
