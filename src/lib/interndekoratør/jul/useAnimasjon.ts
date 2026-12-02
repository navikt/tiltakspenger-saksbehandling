import { useEffect, useEffectEvent } from 'react';

const BILDER_PER_SEKUND = 30;
const BILDETID = 1000 / BILDER_PER_SEKUND;

/**
 * Kaller `tegn` med tiden i sekunder, 30 ganger i sekundet.
 *
 * Med CSS-animasjoner lager nettleseren et nytt bilde for hver skjermoppdatering (60 eller flere
 * i sekundet), og det er den største kostnaden ved julepynten. Her lages det bare nye bilder når
 * `tegn` endrer noe. Bildene regnes ut fra tidsstempelet til requestAnimationFrame, slik at alle
 * som bruker hooken tegner i det samme bildet. Ingenting animeres når brukeren har bedt om redusert
 * bevegelse.
 */
export const useAnimasjon = (tegn: (sekunder: number) => void) => {
    const tegnBilde = useEffectEvent(tegn);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        let forrigeBilde = -1;
        let id = requestAnimationFrame(function tikk(tid) {
            const bilde = Math.floor(tid / BILDETID);
            if (bilde !== forrigeBilde) {
                forrigeBilde = bilde;
                tegnBilde(tid / 1000);
            }
            id = requestAnimationFrame(tikk);
        });

        return () => cancelAnimationFrame(id);
    }, []);
};
