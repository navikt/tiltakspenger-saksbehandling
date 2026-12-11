import dayjs from 'dayjs';
import { useCallback, useState } from 'react';
import { TidslinjeRammevedtak } from '~/lib/_felles/tidslinjer/tidslinjeTyper';

const MAX_RANGE_MONTHS = 6;
const MONTHS_PER_STEP = 4;

export const useTidslinjeDateRange = (tidslinje: TidslinjeRammevedtak) => {
    const førsteDato = dayjs(tidslinje.elementer.at(0)?.periode.fraOgMed);
    const sisteDato = dayjs(tidslinje.elementer.at(-1)?.periode.tilOgMed);

    // Minst én måned, ellers blir start og slutt like for en tidslinje på én dag.
    const numMånederMedVedtak = Math.max(1, Math.ceil(sisteDato.diff(førsteDato, 'months', true)));

    const rangeMonths = Math.min(numMånederMedVedtak, MAX_RANGE_MONTHS);
    const maksScroll = numMånederMedVedtak - rangeMonths;

    // Telles fra slutten, slik at visningen blir stående ved slutten når tidslinjen endres.
    // Avgrenses ved hver render, siden tidslinjen kan bli kortere.
    const [ønsketMånederFraSlutten, setMånederFraSlutten] = useState(0);
    const månederFraSlutten = Math.min(ønsketMånederFraSlutten, maksScroll);

    const scrollTidslinje = useCallback(
        (numSteps: number) => {
            setMånederFraSlutten(
                Math.max(0, Math.min(månederFraSlutten - numSteps * MONTHS_PER_STEP, maksScroll)),
            );
        },
        [månederFraSlutten, maksScroll],
    );

    const start = førsteDato.add(maksScroll - månederFraSlutten, 'months');
    const end = start.add(rangeMonths, 'months');

    return {
        startDate: start.toDate(),
        endDate: end.toDate(),
        scrollTidslinje,
        kanBlaBakover: månederFraSlutten < maksScroll,
        kanBlaFremover: månederFraSlutten > 0,
    };
};
