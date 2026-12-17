import { BodyShort, HStack } from '@navikt/ds-react';
import { ExclamationmarkTriangleFillIcon } from '@navikt/aksel-icons';
import { classNames } from '~/utils/classNames';

import style from './BehandlingSaksopplysning.module.css';
import { formaterSøknadsspørsmålSvar } from '~/lib/søknad/søknadTekster';

type Props = {
    navn: string;
    verdi?: string;
    spacing?: boolean;
    visVarsel?: boolean;
    /** Bryter lange verdier (f.eks. id-er) over flere linjer i stedet for å gjøre containeren bredere. */
    brytLangeOrd?: boolean;
};

export const BehandlingSaksopplysning = ({
    navn,
    verdi,
    spacing,
    visVarsel = false,
    brytLangeOrd = false,
}: Props) => {
    return (
        <HStack
            gap={'space-8'}
            justify={'space-between'}
            align={'center'}
            className={classNames(visVarsel && style.varsel)}
        >
            <BodyShort
                size={'small'}
                className={classNames(
                    style.opplysning,
                    spacing && style.spacing,
                    brytLangeOrd && style.brytLangeOrd,
                )}
            >
                {verdi ? (
                    <>
                        {`${navn}: `}
                        <strong>{formaterSøknadsspørsmålSvar(verdi)}</strong>
                    </>
                ) : (
                    <>{`${navn}`}</>
                )}
            </BodyShort>
            {visVarsel && <ExclamationmarkTriangleFillIcon />}
        </HStack>
    );
};
