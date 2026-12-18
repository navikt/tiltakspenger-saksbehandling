import { useSak } from '~/lib/sak/SakContext';
import {
    useMeldekortbehandlingSkjema,
    useMeldekortbehandlingSkjemaDispatch,
} from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { finnUbehandledeMeldekort } from '~/lib/meldekort/utils/meldekortbehandlingUtils';
import {
    KanIkkeBehandlesGrunn,
    MeldeperiodekjedeProps,
} from '~/lib/meldekort/typer/Meldeperiodekjede';
import { sorterPeriodisering } from '~/utils/periode';

/**
 * Meldeperiodene med ubehandlede meldekort fra bruker som ikke allerede er med i behandlingen, nyeste først.
 * `leggTilAlle` legger dem til i skjemaet og returnerer kjedene som ble lagt til.
 */
export const useLeggTilUbehandledeMeldeperioder = () => {
    const { sak } = useSak();
    const { meldeperioder } = useMeldekortbehandlingSkjema();
    const dispatch = useMeldekortbehandlingSkjemaDispatch();

    const ubehandledeKjeder = finnUbehandledeMeldekort(sak.meldeperiodeKjeder, meldeperioder)
        .filter(
            (kjede) =>
                kjede.kanIkkeBehandlesGrunn !==
                KanIkkeBehandlesGrunn.MELDEPERIODEN_HAR_IKKE_STARTET,
        )
        .toSorted(sorterPeriodisering('desc'));

    const leggTilAlle = (): MeldeperiodekjedeProps[] => {
        if (ubehandledeKjeder.length > 0) {
            dispatch({
                type: 'leggTilMeldeperioder',
                payload: { meldeperiodeKjeder: ubehandledeKjeder },
            });
        }

        return ubehandledeKjeder;
    };

    return { ubehandledeKjeder, leggTilAlle };
};
