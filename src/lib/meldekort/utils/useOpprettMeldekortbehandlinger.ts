import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { SakId } from '~/lib/sak/SakTyper';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';
import { MeldeperiodeKjedeId } from '~/lib/meldekort/typer/Meldeperiodekjede';

/**
 * Oppretter meldekortbehandlinger for kjeder fra en eller flere saker, eller ingen av dem.
 * Backend samler kjedene på samme sak i én behandling.
 */
export const useOpprettMeldekortbehandlinger = () => {
    return useFetchJsonFraApi<ResponseBody, RequestBody>('/meldekort/opprettBehandlinger', 'POST');
};

type RequestBody = {
    kjeder: Array<{
        sakId: SakId;
        kjedeId: MeldeperiodeKjedeId;
    }>;
};

type ResponseBody = {
    behandlinger: Array<{
        behandlingId: MeldekortbehandlingId;
        saksnummer: Saksnummer;
    }>;
};
