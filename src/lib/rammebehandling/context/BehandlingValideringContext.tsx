import {
    createContext,
    Dispatch,
    PropsWithChildren,
    SetStateAction,
    useContext,
    useState,
} from 'react';
import { ValideringResultat } from '~/lib/rammebehandling/typer/Validering';

type BehandlingValideringContext = {
    valideringResultat: ValideringResultat;
    setValideringResultat: Dispatch<SetStateAction<ValideringResultat>>;
};

const tomtResultat: ValideringResultat = { errors: [], warnings: [] };

const Context = createContext<BehandlingValideringContext>({
    valideringResultat: tomtResultat,
    setValideringResultat: () => {},
});

/**
 * Holder på siste valideringsresultat utenfor skjema-konteksten, som monteres på nytt når behandlingen
 * oppdateres (f.eks. etter lagring). Ellers ville advarsler fra valideringen forsvinne etter en vellykket lagring.
 */
export const BehandlingValideringProvider = ({ children }: PropsWithChildren) => {
    const [valideringResultat, setValideringResultat] = useState<ValideringResultat>(tomtResultat);

    return (
        <Context.Provider value={{ valideringResultat, setValideringResultat }}>
            {children}
        </Context.Provider>
    );
};

export const useBehandlingValidering = () => {
    return useContext(Context);
};
