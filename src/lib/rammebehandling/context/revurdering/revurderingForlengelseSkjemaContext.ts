import { Dato } from '~/types/DatoTid';
import { Reducer } from 'react';
import {
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { ReducerSuperAction } from '~/types/ReducerAction';
import {
    InnvilgelseActions,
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
    InnvilgelseForTiltak,
    Innvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import {
    antallDagerForTiltakene,
    erSammeTiltak,
    TiltakNøkkel,
    tilInnvilgelsesperioderSkjema,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { StandardAntallDager } from '~/lib/rammebehandling/context/innvilgelse/slices/innvilgelsesperiodeContext';
import { Nullable } from '~/types/UtilTypes';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import { lagBarnetilleggSkjemaState } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { erDatoIPeriode, perioderErLike } from '~/utils/periode';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';

// Tiltakene og periodene velges som ved innvilgelse, men bare for tiltakene vedtaket kan forlenges for, fra og med forlengesFraOgMed.
export type RevurderingForlengelseState = {
    resultat: RevurderingResultat.FORLENGELSE;
    forlengesFraOgMed: Dato;
    // Om saksbehandler har valgt barnetillegget selv.
    // Ellers utleder og lagrer backend barnetillegget fra vedtaket som forlenges hver gang behandlingen lagres.
    harEndretBarnetillegg: boolean;
    innvilgelse: InnvilgelseState;
};

type ForlengelseActions = {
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
        case 'settHarValgtBarnetillegg': {
            const { harEndretBarnetillegg, behandling } = action.payload;
            const { innvilgelse } = state;

            if (harEndretBarnetillegg || !innvilgelse.harValgtPeriode) {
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
            const innvilgelse = innvilgelseReducer(state.innvilgelse, action);

            // Barnetillegg saksbehandler har valgt, tilpasses de nye periodene.
            // Ellers tas det alltid utgangspunkt i det lagrede, slik at perioder som endres frem og tilbake ikke mister informasjon.
            if (state.harEndretBarnetillegg || !innvilgelse.harValgtPeriode) {
                return { ...state, innvilgelse };
            }

            return {
                ...state,
                innvilgelse: {
                    ...innvilgelse,
                    ...lagBarnetilleggSkjemaState(
                        action.payload.behandling,
                        innvilgelse.innvilgelsesperioder,
                    ),
                },
            };
        }
    }

    throw Error(`Ugyldig action for forlengelse: ${action satisfies never}`);
};

export const forlengelseInitialState = (
    behandling: RevurderingForlengelse,
): RevurderingForlengelseState => {
    const { innvilgelsesperioder, forlengesFraOgMed, harEndretBarnetillegg } = behandling;

    if (!innvilgelsesperioder) {
        return {
            resultat: RevurderingResultat.FORLENGELSE,
            forlengesFraOgMed,
            harEndretBarnetillegg,
            innvilgelse: {
                harValgtPeriode: false,
                innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
            },
        };
    }

    // Det lagrede barnetillegget er enten valgt av saksbehandler eller utledet av backend.
    const skjemaperioder = tilInnvilgelsesperioderSkjema(innvilgelsesperioder);

    return {
        resultat: RevurderingResultat.FORLENGELSE,
        forlengesFraOgMed,
        harEndretBarnetillegg,
        innvilgelse: {
            harValgtPeriode: true,
            innvilgelsesperioder: skjemaperioder,
            ...lagBarnetilleggSkjemaState(behandling, skjemaperioder),
        },
    };
};

const harSammePerioder = (a: InnvilgelseForTiltak, b: InnvilgelseForTiltak): boolean =>
    erSammeTiltak(a, b) &&
    a.perioder.length === b.perioder.length &&
    a.perioder.every((it, index) =>
        perioderErLike(it.periode, b.perioder.atNonNull(index).periode),
    );

// Det lagrede barnetillegget gjelder bare så lenge verken tiltakene eller periodene er endret siden behandlingen ble lagret.
const erLagretMedSammePerioder = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean => {
    const lagret = behandling.innvilgelsesperioder?.tiltak ?? [];
    const valgt = state.innvilgelse.innvilgelsesperioder.tiltak;

    return (
        lagret.length > 0 &&
        valgt.length === lagret.length &&
        valgt.every((it) => lagret.some((l) => harSammePerioder(it, l)))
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
    erLagretMedSammePerioder(state, behandling);

// Antall dager forhåndsutfylles fra den siste perioden vedtaket som forlenges innvilget for tiltaksdeltakelsene.
// Antall dager er felles for tiltakene i en periode, så var tiltakene innvilget sammen med andre, eller ikke sammen, utledes det i stedet fra tiltaksdeltakelsene.
export const standardAntallDagerForForlengelse =
    (behandling: RevurderingForlengelse, sak: SakProps): StandardAntallDager =>
    (tiltak: TiltakNøkkel[]): number => {
        const internDeltakelseIder = tiltak.map((it) => it.internDeltakelseId);

        const antallDagerForSistePeriode = (
            innvilgelsesperioder: Nullable<Innvilgelsesperioder>,
        ) => {
            const sisteDag = innvilgelsesperioder?.tiltak
                .filter((it) => internDeltakelseIder.includes(it.internDeltakelseId))
                .flatMap((it) => it.perioder.map(({ periode }) => periode.tilOgMed))
                .toSorted()
                .at(-1);

            if (!innvilgelsesperioder || !sisteDag) {
                return undefined;
            }

            const tiltakSisteDag = innvilgelsesperioder.tiltak
                .filter((it) =>
                    it.perioder.some(({ periode }) => erDatoIPeriode(sisteDag, periode)),
                )
                .map((it) => it.internDeltakelseId);
            const erSammeTiltak =
                tiltakSisteDag.length === internDeltakelseIder.length &&
                internDeltakelseIder.every((it) => tiltakSisteDag.includes(it));

            return erSammeTiltak
                ? innvilgelsesperioder.antallDagerPerMeldeperiode.find((it) =>
                      erDatoIPeriode(sisteDag, it.periode),
                  )?.antallDagerPerMeldeperiode
                : undefined;
        };

        return (
            antallDagerForSistePeriode(
                hentRammevedtak(sak, behandling.forlengerRammevedtakId).innvilgelsesperioder,
            ) ?? antallDagerForTiltakene(behandling, tiltak, sak.kanSendeInnHelgForMeldekort)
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
