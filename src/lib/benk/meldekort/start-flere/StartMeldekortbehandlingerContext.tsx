import { createContext, PropsWithChildren, useContext, useState } from 'react';
import { MeldeperiodeKjedeId } from '~/lib/meldekort/typer/Meldeperiodekjede';
import { benkBehandlingHarTilgang } from '../../utils/benkRad';
import { BenkBehandlingstype } from '../../typer/felles';
import { BenkMeldekort, BenkMeldekortMedTilgang } from '../../typer/meldekort';

type StartMeldekortbehandlinger = {
    /** Saksbehandler velger meldekort det skal startes behandlinger for */
    velgerMeldekort: boolean;
    setVelgerMeldekort: (velgerMeldekort: boolean) => void;
    valgteIder: ReadonlySet<string>;
    toggleValgt: (id: string, erValgt: boolean) => void;
};

const StartMeldekortbehandlingerContext = createContext<StartMeldekortbehandlinger>({
    velgerMeldekort: false,
    setVelgerMeldekort: () => {},
    valgteIder: new Set(),
    toggleValgt: () => {},
});

/**
 * Valget av meldekort det skal startes behandlinger for, delt mellom overskriften og radene i meldekorttabellen.
 * Valget lagres som id-er, så det som vises og sendes alltid utledes fra radene tabellen viser nå.
 */
export const StartMeldekortbehandlingerProvider = ({ children }: PropsWithChildren) => {
    const [velgerMeldekort, setVelgerMeldekort] = useState(false);
    const [valgteIder, setValgteIder] = useState<ReadonlySet<string>>(new Set());

    return (
        <StartMeldekortbehandlingerContext.Provider
            value={{
                velgerMeldekort,
                setVelgerMeldekort: (velger) => {
                    setVelgerMeldekort(velger);
                    setValgteIder(new Set());
                },
                valgteIder,
                toggleValgt: (id, erValgt) =>
                    setValgteIder((forrige) =>
                        erValgt
                            ? new Set([...forrige, id])
                            : new Set([...forrige].filter((valgtId) => valgtId !== id)),
                    ),
            }}
        >
            {children}
        </StartMeldekortbehandlingerContext.Provider>
    );
};

export const useStartMeldekortbehandlinger = () => useContext(StartMeldekortbehandlingerContext);

/** Bare meldekort fra bruker (innsendte, korrigerte og til etterkontroll) venter på at noen starter en behandling */
export const kanStarteMeldekortbehandling = (
    behandling: BenkMeldekort,
): behandling is BenkMeldekortMedTilgang =>
    benkBehandlingHarTilgang(behandling) &&
    (behandling.type === BenkBehandlingstype.INNSENDT_MELDEKORT ||
        behandling.type === BenkBehandlingstype.KORRIGERT_MELDEKORT ||
        behandling.type === BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL);

/** Meldekort fra bruker dekker nøyaktig én meldeperiode, og kjede-id-en er perioden */
export const meldekortetsKjedeId = (meldekort: BenkMeldekortMedTilgang): MeldeperiodeKjedeId => {
    const { fraOgMed, tilOgMed } = meldekort.meldeperioder[0];
    return `${fraOgMed}/${tilOgMed}`;
};
