import { createContext, Dispatch, PropsWithChildren, useContext, useReducer } from 'react';
import { useBehandling } from '~/lib/rammebehandling/context/BehandlingContext';
import {
    BehandlingSkjemaActions,
    behandlingSkjemaReducer,
    BehandlingSkjemaState,
} from '~/lib/rammebehandling/context/behandlingSkjemaReducer';
import { Rammebehandling, Rammebehandlingstype } from '~/lib/rammebehandling/typer/Rammebehandling';
import { useSak } from '~/lib/sak/SakContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { TextAreaInput } from '~/lib/_felles/fritekst/fritekstUtils';
import { useFritekstInput } from '~/lib/_felles/fritekst/useFritekstInput';
import { rammebehandlingMedInnvilgelseEllerNull } from '~/lib/rammebehandling/rammebehandlingUtils';
import { søknadsbehandlingInitialState } from '~/lib/rammebehandling/context/søknadsbehandling/søknadsbehandlingInitialState';
import { revurderingInitialState } from '~/lib/rammebehandling/context/revurdering/revurderingInitialState';
import { kanSaksbehandleEllerBeslutte, kanSaksbehandle } from '~/lib/saksbehandler/tilganger';
import {
    behandlingSkjemaFellesInitialState,
    BehandlingSkjemaFellesState,
} from '~/lib/rammebehandling/context/felles/behandlingSkjemaFellesContext';
import { BehandlingValideringProvider } from '~/lib/rammebehandling/context/BehandlingValideringContext';
import { RammebehandlingLagringProvider } from '~/lib/rammebehandling/felles/handlinger/lagre/RammebehandlingLagringProvider';

export type BehandlingSkjemaContextBase<T> = T &
    BehandlingSkjemaFellesState & {
        erReadonly: boolean;
        kanEndreSkalJournalføreNotat: boolean;
        textAreas: {
            begrunnelse: TextAreaInput;
            brevtekst: TextAreaInput;
            barnetilleggBegrunnelse: TextAreaInput;
            prioriteringBegrunnelse: TextAreaInput;
        };
    };

export type BehandlingSkjemaContext = BehandlingSkjemaContextBase<BehandlingSkjemaState>;

// Separate contexts for å hindre re-renders for komponenter som kun bruker dispatch
const StateContext = createContext({} as BehandlingSkjemaContext);
const DispatchContext = createContext((() => ({})) as Dispatch<BehandlingSkjemaActions>);

// Key for å sikre at skjema state resettes når behandlingen endres.
// Valideringsresultatet beholdes på tvers av oppdateringer av samme behandling, f.eks. etter lagring.
export const BehandlingSkjemaProvider = ({ children }: PropsWithChildren) => {
    const { behandling } = useBehandling();
    const { id, sistEndret, saksopplysninger } = behandling;

    return (
        <BehandlingValideringProvider key={id}>
            <BehandlingSkjemaProviderInner
                key={`${id}-${sistEndret}-${saksopplysninger.oppslagstidspunkt}`}
            >
                {children}
            </BehandlingSkjemaProviderInner>
        </BehandlingValideringProvider>
    );
};

const BehandlingSkjemaProviderInner = ({ children }: PropsWithChildren) => {
    const { sak } = useSak();
    const { behandling } = useBehandling();

    const erReadonly = !kanSaksbehandle(behandling);
    const kanEndreSkalJournalføreNotat = kanSaksbehandleEllerBeslutte(behandling);

    const [skjema, dispatch] = useReducer(
        behandlingSkjemaReducer,
        { behandling, sak },
        behandlingSkjemaInitialState,
    );

    const lagredeFritekster = hentLagredeFritekster(behandling);

    const begrunnelse = useFritekstInput(lagredeFritekster.begrunnelse);
    const brevtekst = useFritekstInput(lagredeFritekster.brevtekst);
    const barnetilleggBegrunnelse = useFritekstInput(lagredeFritekster.barnetilleggBegrunnelse);
    const prioriteringBegrunnelse = useFritekstInput(lagredeFritekster.prioriteringBegrunnelse);

    return (
        <DispatchContext.Provider value={dispatch}>
            <StateContext.Provider
                value={{
                    ...skjema,
                    erReadonly,
                    kanEndreSkalJournalføreNotat,
                    textAreas: {
                        begrunnelse,
                        brevtekst,
                        barnetilleggBegrunnelse,
                        prioriteringBegrunnelse,
                    },
                }}
            >
                <RammebehandlingLagringProvider>{children}</RammebehandlingLagringProvider>
            </StateContext.Provider>
        </DispatchContext.Provider>
    );
};

export const behandlingSkjemaInitialState = ({
    behandling,
    sak,
}: {
    behandling: Rammebehandling;
    sak: SakProps;
}): BehandlingSkjemaState => {
    const resultatState =
        behandling.type === Rammebehandlingstype.SØKNADSBEHANDLING
            ? søknadsbehandlingInitialState(behandling)
            : revurderingInitialState(behandling, sak);

    return {
        ...resultatState,
        ...behandlingSkjemaFellesInitialState(behandling),
    };
};

export const hentLagredeFritekster = (behandling: Rammebehandling) => ({
    begrunnelse: behandling.begrunnelseVilkårsvurdering,
    brevtekst: behandling.fritekstTilVedtaksbrev,
    barnetilleggBegrunnelse:
        rammebehandlingMedInnvilgelseEllerNull(behandling)?.barnetillegg?.begrunnelse,
    prioriteringBegrunnelse: behandling.prioritering?.begrunnelse,
});

export const useBehandlingSkjema = () => {
    return useContext(StateContext);
};

export const useBehandlingSkjemaDispatch = () => {
    return useContext(DispatchContext);
};
