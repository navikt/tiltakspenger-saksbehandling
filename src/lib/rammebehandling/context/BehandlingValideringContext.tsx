import {
    createContext,
    Dispatch,
    PropsWithChildren,
    SetStateAction,
    useContext,
    useState,
} from 'react';
import { ValideringFunc, ValideringResultat } from '~/lib/rammebehandling/typer/Validering';
import { useSak } from '~/lib/sak/SakContext';
import { useBehandling } from '~/lib/rammebehandling/context/BehandlingContext';
import { useBehandlingSkjema } from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { validerRammebehandling } from '~/lib/rammebehandling/felles/validering/validerRammebehandling';

type ValideringState = [ValideringResultat, Dispatch<SetStateAction<ValideringResultat>>];

const tomtResultat: ValideringResultat = { errors: [], warnings: [] };

const Context = createContext<ValideringState>([tomtResultat, () => {}]);

/**
 * Holder på siste valideringsresultat utenfor skjema-konteksten, som monteres på nytt når behandlingen
 * oppdateres (f.eks. etter lagring). Ellers ville advarsler fra valideringen forsvinne etter en vellykket lagring.
 */
export const BehandlingValideringProvider = ({ children }: PropsWithChildren) => {
    const state = useState<ValideringResultat>(tomtResultat);

    return <Context.Provider value={state}>{children}</Context.Provider>;
};

/**
 * Siste valideringsresultat, og en funksjon som validerer skjemaet og tar vare på resultatet.
 * Må brukes innenfor skjema-konteksten.
 */
export const useBehandlingValidering = () => {
    const [valideringResultat, setValideringResultat] = useContext(Context);
    const { sak } = useSak();
    const { behandling } = useBehandling();
    const skjema = useBehandlingSkjema();

    const valider: ValideringFunc = (type) => {
        const resultat = validerRammebehandling({ sak, behandling, skjema, type });
        setValideringResultat(resultat);
        return resultat;
    };

    return { valideringResultat, valider };
};
