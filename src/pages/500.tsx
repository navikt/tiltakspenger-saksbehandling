import { useEffect, useState } from 'react';
import { Feilside } from '~/lib/_felles/feilside/Feilside';
import { Feilinfo } from '~/lib/_felles/feilside/feilinfo';

/**
 * Vises når en feil ikke blir fanget av sidens egen feilhåndtering (se pageWithAuthentication).
 * Siden genereres statisk ved bygg, så side og tidspunkt settes i nettleseren.
 */
export default function Custom500() {
    const [feil, setFeil] = useState<Feilinfo>({
        kategori: 'serverfeil',
        status: 500,
        kode: null,
        melding: null,
        endepunkt: null,
        side: null,
        tidspunkt: '',
        traceId: null,
    });

    useEffect(() => {
        /* eslint-disable-next-line react-hooks/set-state-in-effect */
        setFeil((forrige) => ({
            ...forrige,
            side: `${window.location.pathname}${window.location.search}`,
            tidspunkt: new Date().toISOString(),
        }));
    }, []);

    return <Feilside feil={feil} />;
}
