import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { SakId } from '~/lib/sak/SakTyper';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';

/** Tildeler den innloggede saksbehandleren eller beslutteren alle meldekortbehandlingene, eller ingen av dem */
export const useTildelMeldekortbehandlinger = () => {
    return useFetchJsonFraApi<ResponseBody, RequestBody>('/meldekort/ta', 'POST');
};

type RequestBody = {
    behandlinger: Array<{
        behandlingId: MeldekortbehandlingId;
        sakId: SakId;
    }>;
};

type ResponseBody = {
    behandlinger: Array<{
        behandlingId: MeldekortbehandlingId;
        saksnummer: Saksnummer;
    }>;
};
