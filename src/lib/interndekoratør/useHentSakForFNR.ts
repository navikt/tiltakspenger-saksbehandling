import { Saksnummer } from '~/lib/sak/Saksnummer';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';

export type SakSøketreff = {
    saksnummer: Saksnummer;
    // True når det ble søkt på et historisk fødselsnummer, og saken ligger på personens gjeldende.
    // Valgfri inntil videre, fordi den gamle responsen var hele saken og mangler feltet.
    treffPåHistoriskFnr?: boolean;
};

export const useHentSakForFNR = () => {
    const {
        trigger: søk,
        data: søketreff,
        error,
        reset,
    } = useFetchJsonFraApi<SakSøketreff, { fnr: string }>('/sak', 'POST');

    return { søk, søketreff, error, reset };
};
