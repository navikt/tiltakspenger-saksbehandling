import {
    createContext,
    PropsWithChildren,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import {
    BehandlingSkjemaContext,
    behandlingSkjemaInitialState,
    hentLagredeFritekster,
    useBehandlingSkjema,
} from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { useBehandling } from '~/lib/rammebehandling/context/BehandlingContext';
import {
    OppdaterBehandlingDTO,
    Rammebehandling,
} from '~/lib/rammebehandling/typer/Rammebehandling';
import { ValideringFunc } from '~/lib/rammebehandling/typer/Validering';
import {
    tilOppdaterBehandlingDTO,
    validerRammebehandling,
} from '~/lib/rammebehandling/felles/handlinger/lagre/rammebehandlingLagringUtils';
import { harUlagretBarnetilleggFraV1 } from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { getTextAreaRefValue, TextAreaInput } from '~/lib/_felles/fritekst/fritekstUtils';
import { useSak } from '~/lib/sak/SakContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { SladdbarVerdi } from '~/types/SladdetVerdi';
import { Nullable } from '~/types/UtilTypes';
import { isEqualJson } from '~/utils/is-equal-json';
import { sladdbarTekstEllerNull } from '~/utils/sladdetVerdi';

type LagringContextState = {
    // Null dersom skjemaet ikke er utfylt nok til å kunne lagres
    dto: Nullable<OppdaterBehandlingDTO>;
    isDirty: boolean;
    valider: ValideringFunc;
};

const LagringContext = createContext({} as LagringContextState);

// Må ligge innenfor skjema-contexten, og remountes sammen med den når behandlingen oppdateres
export const RammebehandlingLagringProvider = ({ children }: PropsWithChildren) => {
    const { sak } = useSak();
    const { behandling } = useBehandling();
    const skjema = useBehandlingSkjema();

    const [dto, setDto] = useState(() => tilOppdaterBehandlingDTO(skjema));

    const { erReadonly, kanEndreSkalJournalføreNotat } = skjema;

    const dtoFraBehandling = useMemo(
        () =>
            genererDtoFraBehandling(behandling, sak, { erReadonly, kanEndreSkalJournalføreNotat }),
        [behandling, sak, erReadonly, kanEndreSkalJournalføreNotat],
    );

    const oppdaterDto = useCallback(() => {
        const nyDto = tilOppdaterBehandlingDTO(skjema);
        setDto((forrige) => (isEqualJson(forrige, nyDto) ? forrige : nyDto));
    }, [skjema]);

    useEffect(() => {
        const fritekstElementer = Object.values(skjema.textAreas)
            .map((fritekst) => fritekst.ref.current)
            .filter((element) => element !== null);

        fritekstElementer.forEach((element) => {
            element.addEventListener('input', oppdaterDto);
        });

        return () => {
            fritekstElementer.forEach((element) => {
                element.removeEventListener('input', oppdaterDto);
            });
        };
    }, [skjema.textAreas, oppdaterDto]);

    useEffect(() => {
        /* eslint-disable-next-line react-hooks/set-state-in-effect */
        oppdaterDto();
    }, [oppdaterDto]);

    const isDirty =
        !isEqualJson(dtoFraBehandling, dto) ||
        (sendesMedBarnetillegg(dto) && harUlagretBarnetilleggFraV1(behandling, erReadonly));

    const valider: ValideringFunc = (type) =>
        validerRammebehandling({ sak, behandling, skjema, type });

    return (
        <LagringContext.Provider value={{ dto, isDirty, valider }}>
            {children}
        </LagringContext.Provider>
    );
};

export const useRammebehandlingLagring = () => {
    return useContext(LagringContext);
};

// Brukes for å avgjøre om skjemaet er endret siden forrige lagring av behandlingen
const genererDtoFraBehandling = (
    behandling: Rammebehandling,
    sak: SakProps,
    tilganger: Pick<BehandlingSkjemaContext, 'erReadonly' | 'kanEndreSkalJournalføreNotat'>,
): Nullable<OppdaterBehandlingDTO> => {
    const fritekster = hentLagredeFritekster(behandling);

    const lagretSkjema: BehandlingSkjemaContext = {
        ...behandlingSkjemaInitialState({ behandling, sak }),
        ...tilganger,
        textAreas: {
            begrunnelse: lagretFritekst(fritekster.begrunnelse),
            brevtekst: lagretFritekst(fritekster.brevtekst),
            barnetilleggBegrunnelse: lagretFritekst(fritekster.barnetilleggBegrunnelse),
            prioriteringBegrunnelse: lagretFritekst(fritekster.prioriteringBegrunnelse),
        },
    };

    return tilOppdaterBehandlingDTO(lagretSkjema);
};

// Gir samme verdi som et tekstfelt med den lagrede teksten
const lagretFritekst = (
    lagretVerdi: SladdbarVerdi<Nullable<string>> | undefined,
): TextAreaInput => {
    const ref = { current: null };

    return {
        ref,
        getValue: () => getTextAreaRefValue(ref, sladdbarTekstEllerNull(lagretVerdi)),
    };
};

const sendesMedBarnetillegg = (dto: Nullable<OppdaterBehandlingDTO>): boolean =>
    dto !== null && 'barnetillegg' in dto && dto.barnetillegg !== null;
