import { Dato } from '~/types/DatoTid';
import { Reducer } from 'react';
import {
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { ReducerSuperAction } from '~/types/ReducerAction';
import {
    InnvilgelseActions,
    InnvilgelseMedPerioderState,
    innvilgelseReducer,
    InnvilgelseState,
} from '~/lib/rammebehandling/context/innvilgelse/innvilgelseContext';
import {
    BehandlingSkjemaContextBase,
    useBehandlingSkjema,
    useBehandlingSkjemaDispatch,
} from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { BehandlingSkjemaType } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { SakProps } from '~/lib/sak/SakTyper';
import {
    AntallDagerForPeriode,
    Innvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import {
    antallDagerForTiltakene,
    tilInnvilgelsesperioderSkjema,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { Nullable } from '~/types/UtilTypes';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import {
    BarnetilleggSkjemaState,
    lagBarnetilleggSkjemaState,
    tilpassBarnTilInnvilgelsesperiodene,
} from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { erDatoIPeriode, utvidPeriodisering } from '~/utils/periode';
import { Periode } from '~/types/Periode';
import { leggTilDager, nesteDag } from '~/utils/date';
import dayjs from 'dayjs';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';

// Innvilgelsen holdes synkron med valgt til og med-dato og tiltaksdeltakelse, slik at felles komponenter for barnetillegg,
// validering og forhåndsvisning kan gjenbrukes. Backend utleder selv innvilgelsesperioden fra disse.
// Inntil begge er valgt, er ingen tiltak valgt i innvilgelsen.
export type RevurderingForlengelseState = {
    resultat: RevurderingResultat.FORLENGELSE;
    forlengesFraOgMed: Dato;
    tilOgMed?: Dato;
    internDeltakelseId?: string;
    // Om saksbehandler har valgt barnetillegget selv.
    // Ellers utleder og lagrer backend barnetillegget fra vedtaket som forlenges hver gang behandlingen lagres.
    harEndretBarnetillegg: boolean;
    innvilgelse: InnvilgelseState;
};

type ForlengelseActions =
    | {
          type: 'settForlengelseTilOgMed';
          payload: {
              tilOgMed: Dato;
              behandling: RevurderingForlengelse;
              sak: SakProps;
          };
      }
    | {
          type: 'settForlengelseTiltaksdeltakelse';
          payload: {
              internDeltakelseId: string;
              behandling: RevurderingForlengelse;
              sak: SakProps;
          };
      }
    | {
          type: 'settForlengelseDelperiodeTilOgMed';
          payload: { index: number; tilOgMed: Dato };
      }
    | {
          type: 'leggTilForlengelseDelperiode';
          payload: Record<string, never>;
      }
    | {
          type: 'fjernForlengelseDelperiode';
          payload: { index: number };
      }
    | {
          type: 'settHarValgtBarnetillegg';
          payload: {
              harEndretBarnetillegg: boolean;
              behandling: RevurderingForlengelse;
          };
      };

export type RevurderingForlengelseActions = ReducerSuperAction<
    ForlengelseActions | InnvilgelseActions,
    BehandlingSkjemaType.RevurderingForlengelse
>;

export const revurderingForlengelseReducer: Reducer<
    RevurderingForlengelseState,
    RevurderingForlengelseActions
> = (state, action) => {
    switch (action.type) {
        case 'settForlengelseTilOgMed': {
            const { tilOgMed, behandling, sak } = action.payload;
            const { innvilgelse, internDeltakelseId } = state;

            // Antall dager saksbehandler har valgt for tiltaket, beholdes når bare datoen endres.
            return medInnvilgelsesperiode(
                state,
                {
                    tilOgMed,
                    internDeltakelseId,
                    antallDager: innvilgelse.harValgtPeriode
                        ? hentForlengelseAntallDager(innvilgelse)
                        : undefined,
                },
                behandling,
                sak,
            );
        }

        case 'settForlengelseTiltaksdeltakelse': {
            const { internDeltakelseId, behandling, sak } = action.payload;

            return medInnvilgelsesperiode(
                state,
                { tilOgMed: state.tilOgMed, internDeltakelseId },
                behandling,
                sak,
            );
        }

        case 'settForlengelseDelperiodeTilOgMed': {
            const { index, tilOgMed } = action.payload;
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const delperiode = delperioder.at(index);
            const neste = delperioder.at(index + 1);

            // Den siste delperioden slutter når forlengelsen slutter, og endres med til og med-datoen for forlengelsen.
            if (
                !delperiode ||
                !neste ||
                tilOgMed < delperiode.periode.fraOgMed ||
                tilOgMed >= neste.periode.tilOgMed
            ) {
                return state;
            }

            return medDelperioder(
                state,
                delperioder
                    .with(index, { ...delperiode, periode: { ...delperiode.periode, tilOgMed } })
                    .with(index + 1, {
                        ...neste,
                        periode: { ...neste.periode, fraOgMed: nesteDag(tilOgMed) },
                    }),
            );
        }

        case 'leggTilForlengelseDelperiode': {
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            // Den siste delperioden deles i to, og den nye delperioden får samme antall dager.
            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const siste = delperioder.atNonNull(-1);
            const { fraOgMed, tilOgMed } = siste.periode;
            const antallDagerIPeriode = dayjs(tilOgMed).diff(fraOgMed, 'day') + 1;

            if (antallDagerIPeriode < 2) {
                return state;
            }

            const sisteDagIFørste = leggTilDager(fraOgMed, Math.floor(antallDagerIPeriode / 2) - 1);

            return medDelperioder(state, [
                ...delperioder.slice(0, -1),
                { ...siste, periode: { fraOgMed, tilOgMed: sisteDagIFørste } },
                { ...siste, periode: { fraOgMed: nesteDag(sisteDagIFørste), tilOgMed } },
            ]);
        }

        case 'fjernForlengelseDelperiode': {
            const { index } = action.payload;
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const fjernet = delperioder.at(index);

            if (!fjernet || delperioder.length < 2) {
                return state;
            }

            // Delperioden som fjernes, slås sammen med den foregående, eller med den neste hvis det er den første.
            const gjenværende = delperioder.toSpliced(index, 1);
            const utvidet =
                index === 0
                    ? gjenværende.with(0, {
                          ...gjenværende.atNonNull(0),
                          periode: {
                              ...gjenværende.atNonNull(0).periode,
                              fraOgMed: fjernet.periode.fraOgMed,
                          },
                      })
                    : gjenværende.with(index - 1, {
                          ...gjenværende.atNonNull(index - 1),
                          periode: {
                              ...gjenværende.atNonNull(index - 1).periode,
                              tilOgMed: fjernet.periode.tilOgMed,
                          },
                      });

            return medDelperioder(state, utvidet);
        }

        case 'settHarValgtBarnetillegg': {
            const { harEndretBarnetillegg, behandling } = action.payload;
            const { innvilgelse, tilOgMed } = state;

            if (harEndretBarnetillegg || !innvilgelse.harValgtPeriode || !tilOgMed) {
                return { ...state, harEndretBarnetillegg };
            }

            return {
                ...state,
                harEndretBarnetillegg,
                innvilgelse: {
                    ...innvilgelse,
                    ...lagBarnetilleggSkjemaState(behandling, innvilgelse.innvilgelsesperioder),
                },
            };
        }

        case 'setHarSøktBarnetillegg':
        case 'velgBarnetilleggBarn':
        case 'settBarnetilleggPeriodevalg':
        case 'oppdaterBarnetilleggBarnPeriode':
        case 'leggTilBarnetilleggBarnPeriode':
        case 'fjernBarnetilleggBarnPeriode':
        case 'leggTilManueltBarnetilleggBarn':
        case 'fjernManueltBarnetilleggBarn': {
            return {
                ...state,
                harEndretBarnetillegg: true,
                innvilgelse: innvilgelseReducer(state.innvilgelse, action),
            };
        }

        case 'settAntallDager': {
            return { ...state, innvilgelse: innvilgelseReducer(state.innvilgelse, action) };
        }

        case 'velgTiltak':
        case 'oppdaterTiltakPeriode':
        case 'leggTilTiltakPeriode':
        case 'fjernTiltakPeriode': {
            throw Error(`Innvilgelsesperioden kan ikke endres direkte ved forlengelse`);
        }
    }

    throw Error(`Ugyldig action for forlengelse: ${action satisfies never}`);
};

export const forlengelseInitialState = (
    behandling: RevurderingForlengelse,
): RevurderingForlengelseState => {
    const { innvilgelsesperioder, forlengesFraOgMed, harEndretBarnetillegg } = behandling;

    if (!innvilgelsesperioder) {
        const { tiltaksdeltakelserSomKanForlenges } = behandling;

        return {
            resultat: RevurderingResultat.FORLENGELSE,
            forlengesFraOgMed,
            harEndretBarnetillegg,
            // Saksbehandler må velge selv når vedtaket kan forlenges for flere tiltak.
            internDeltakelseId:
                tiltaksdeltakelserSomKanForlenges.length === 1
                    ? tiltaksdeltakelserSomKanForlenges[0]
                    : undefined,
            innvilgelse: {
                harValgtPeriode: false,
                innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
            },
        };
    }

    // Det lagrede barnetillegget er enten valgt av saksbehandler eller utledet av backend.
    const skjemaperioder = tilInnvilgelsesperioderSkjema(innvilgelsesperioder);
    const lagret = hentLagretForlengelse(innvilgelsesperioder);

    return {
        resultat: RevurderingResultat.FORLENGELSE,
        forlengesFraOgMed,
        harEndretBarnetillegg,
        tilOgMed: lagret?.tilOgMed,
        internDeltakelseId: lagret?.internDeltakelseId,
        innvilgelse: {
            harValgtPeriode: true,
            innvilgelsesperioder: skjemaperioder,
            ...lagBarnetilleggSkjemaState(behandling, skjemaperioder),
        },
    };
};

// En forlengelse innvilges for ett tiltak, fra dagen etter vedtaket som forlenges slutter
const hentLagretForlengelse = (
    innvilgelsesperioder: Nullable<Innvilgelsesperioder>,
): { tilOgMed: Dato; internDeltakelseId: string } | undefined => {
    const tiltak = innvilgelsesperioder?.tiltak.at(0);
    const sistePeriode = tiltak?.perioder.at(-1);

    return tiltak && sistePeriode
        ? { tilOgMed: sistePeriode.periode.tilOgMed, internDeltakelseId: tiltak.internDeltakelseId }
        : undefined;
};

export const hentForlengelseTilOgMed = (state: RevurderingForlengelseState): Dato | undefined =>
    state.tilOgMed;

// En forlengelse gjelder ett tiltak, og delperiodene med antall dager per meldeperiode dekker hele forlengelsen uten hull.
export const hentForlengelseAntallDager = (
    innvilgelse: InnvilgelseMedPerioderState,
): AntallDagerForPeriode[] => innvilgelse.innvilgelsesperioder.antallDagerPerMeldeperiode;

export const hentForlengelseTiltaksdeltakelse = (
    state: RevurderingForlengelseState,
): string | undefined => state.internDeltakelseId;

// Det lagrede barnetillegget gjelder bare så lenge verken til og med-datoen eller tiltaksdeltakelsen er endret siden behandlingen ble lagret.
const erLagretMedSammePeriodeOgTiltak = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean => {
    const lagret = hentLagretForlengelse(behandling.innvilgelsesperioder);
    return (
        state.tilOgMed !== undefined &&
        state.tilOgMed === lagret?.tilOgMed &&
        state.internDeltakelseId === lagret.internDeltakelseId
    );
};

// Sann når skjemaet viser barnetillegget backend utledet sist behandlingen ble lagret, og som videreføres hvis saksbehandler ikke endrer det.
// Var barnetillegget valgt av saksbehandler da behandlingen ble lagret, utleder backend det på nytt neste gang.
export const visesUtledetBarnetillegg = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean =>
    !state.harEndretBarnetillegg &&
    !behandling.harEndretBarnetillegg &&
    erLagretMedSammePeriodeOgTiltak(state, behandling);

const medInnvilgelsesperiode = (
    state: RevurderingForlengelseState,
    valgt: { tilOgMed?: Dato; internDeltakelseId?: string; antallDager?: AntallDagerForPeriode[] },
    behandling: RevurderingForlengelse,
    sak: SakProps,
): RevurderingForlengelseState => {
    const { tilOgMed, internDeltakelseId, antallDager } = valgt;

    if (!tilOgMed || !internDeltakelseId) {
        return {
            ...state,
            tilOgMed,
            internDeltakelseId,
            innvilgelse: {
                harValgtPeriode: false,
                innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
            },
        };
    }

    const periode: Periode = { fraOgMed: state.forlengesFraOgMed, tilOgMed };
    const forrige = state.innvilgelse;

    // Delperiodene saksbehandler har valgt, tilpasses den nye til og med-datoen.
    const tilpassetAntallDager = antallDager ? utvidPeriodisering(antallDager, periode) : [];
    const innvilgelsesperioder = tilInnvilgelsesperioder(
        internDeltakelseId,
        tilpassetAntallDager.length > 0
            ? tilpassetAntallDager
            : [
                  {
                      periode,
                      antallDagerPerMeldeperiode: hentAntallDagerPerMeldeperiode(
                          internDeltakelseId,
                          behandling,
                          sak,
                      ),
                  },
              ],
    );

    // Barnetillegg saksbehandler har valgt, tilpasses den nye perioden.
    // Ellers tas det alltid utgangspunkt i det lagrede, slik at en periode som endres frem og tilbake ikke mister informasjon.
    const barnetillegg: BarnetilleggSkjemaState =
        state.harEndretBarnetillegg && forrige.harValgtPeriode
            ? {
                  harBarnetillegg: forrige.harBarnetillegg,
                  valgteBarn: tilpassBarnTilInnvilgelsesperiodene(
                      forrige.valgteBarn,
                      innvilgelsesperioder,
                  ),
                  manueltLagtTilBarn: forrige.manueltLagtTilBarn,
              }
            : lagBarnetilleggSkjemaState(behandling, innvilgelsesperioder);

    return {
        ...state,
        tilOgMed,
        internDeltakelseId,
        innvilgelse: { harValgtPeriode: true, innvilgelsesperioder, ...barnetillegg },
    };
};

// Tiltaket innvilges for de samme delperiodene som antall dager, slik backend returnerer det.
const tilInnvilgelsesperioder = (
    internDeltakelseId: string,
    antallDagerPerMeldeperiode: AntallDagerForPeriode[],
): Innvilgelsesperioder => ({
    tiltak: [
        {
            internDeltakelseId,
            erReversertOpphør: false,
            perioder: antallDagerPerMeldeperiode.map(({ periode }) => ({ periode })),
        },
    ],
    antallDagerPerMeldeperiode,
});

// Delperiodene endres innenfor forlengelsen, så barnetillegget gjelder fortsatt for hele perioden.
const medDelperioder = (
    state: RevurderingForlengelseState,
    delperioder: AntallDagerForPeriode[],
): RevurderingForlengelseState => {
    const { innvilgelse, internDeltakelseId } = state;

    if (!innvilgelse.harValgtPeriode || !internDeltakelseId) {
        return state;
    }

    return {
        ...state,
        innvilgelse: {
            ...innvilgelse,
            innvilgelsesperioder: tilInnvilgelsesperioder(internDeltakelseId, delperioder),
        },
    };
};

// Antall dager forhåndsutfylles fra den siste perioden vedtaket som forlenges innvilget for tiltaksdeltakelsen.
// Antall dager er felles for tiltakene i en periode, så var tiltaket innvilget sammen med andre, utledes det i stedet fra tiltaksdeltakelsen.
const hentAntallDagerPerMeldeperiode = (
    internDeltakelseId: string,
    behandling: RevurderingForlengelse,
    sak: SakProps,
): number => {
    const antallDagerForSistePeriode = (innvilgelsesperioder: Nullable<Innvilgelsesperioder>) => {
        const sisteDag = innvilgelsesperioder?.tiltak
            .filter((it) => it.internDeltakelseId === internDeltakelseId)
            .flatMap((it) => it.perioder.map(({ periode }) => periode.tilOgMed))
            .toSorted()
            .at(-1);

        if (!innvilgelsesperioder || !sisteDag) {
            return undefined;
        }

        const antallTiltakSisteDag = innvilgelsesperioder.tiltak.filter((it) =>
            it.perioder.some(({ periode }) => erDatoIPeriode(sisteDag, periode)),
        ).length;

        return antallTiltakSisteDag === 1
            ? innvilgelsesperioder.antallDagerPerMeldeperiode.find((it) =>
                  erDatoIPeriode(sisteDag, it.periode),
              )?.antallDagerPerMeldeperiode
            : undefined;
    };

    return (
        antallDagerForSistePeriode(
            hentRammevedtak(sak, behandling.forlengerRammevedtakId).innvilgelsesperioder,
        ) ??
        antallDagerForTiltakene(
            behandling,
            [{ internDeltakelseId, erReversertOpphør: false }],
            sak.kanSendeInnHelgForMeldekort,
        )
    );
};

export type RevurderingForlengelseContext =
    BehandlingSkjemaContextBase<RevurderingForlengelseState>;

export const useRevurderingForlengelseSkjema = (): RevurderingForlengelseContext => {
    const context = useBehandlingSkjema();

    if (context.resultat !== RevurderingResultat.FORLENGELSE) {
        throw Error(`Feil resultat for forlengelse context: ${context.resultat}`);
    }

    return context;
};

export const useRevurderingForlengelseSkjemaDispatch = () => {
    const dispatch = useBehandlingSkjemaDispatch();

    return (action: ForlengelseActions | InnvilgelseActions) =>
        dispatch({ ...action, superType: BehandlingSkjemaType.RevurderingForlengelse });
};

export const useForlengelseBehandling = (): RevurderingForlengelse => {
    const { behandling } = useRevurderingBehandling();

    if (behandling.resultat !== RevurderingResultat.FORLENGELSE) {
        throw Error(`Behandlingen er ikke en forlengelse: ${behandling.resultat}`);
    }

    return behandling;
};
