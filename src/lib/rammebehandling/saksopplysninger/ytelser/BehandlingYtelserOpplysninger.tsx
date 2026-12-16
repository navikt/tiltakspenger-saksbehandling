import { Ytelse } from '~/lib/rammebehandling/typer/Ytelse';
import { BodyShort, Checkbox, VStack } from '@navikt/ds-react';
import { BehandlingSaksopplysning } from '~/lib/rammebehandling/saksopplysninger/BehandlingSaksopplysning';
import { formaterPeriode } from '~/utils/date';
import { Periode } from '~/types/Periode';
import { sorterPerioder, totalPeriode } from '~/utils/periode';
import { useState } from 'react';

type Props = {
    ytelser: Ytelse[];
};

export const BehandlingYtelserOpplysninger = ({ ytelser }: Props) => {
    if (ytelser.length === 0) {
        return <BodyShort size={'small'}>{'Ingen relevante ytelser'}</BodyShort>;
    }

    return (
        <VStack gap={'space-8'}>
            {ytelser.map((ytelse) => {
                const { ytelsetype, kildetekst, perioder } = ytelse;
                const flerePerioder = perioder.length > 1;

                return (
                    <div key={`${ytelsetype}-${kildetekst ?? 'ingen kildetekst'}`}>
                        <BehandlingSaksopplysning
                            navn={'Type'}
                            verdi={ytelsetype}
                            visVarsel={true}
                        />

                        {flerePerioder ? (
                            <YtelseMedFlerePerioder perioder={perioder} />
                        ) : (
                            <BehandlingSaksopplysning
                                navn={'Periode'}
                                verdi={formaterPeriode({
                                    tilOgMed: perioder[0].tilOgMed,
                                    fraOgMed: perioder[0].fraOgMed,
                                })}
                            />
                        )}
                    </div>
                );
            })}
        </VStack>
    );
};

const YtelseMedFlerePerioder = ({ perioder }: { perioder: Periode[] }) => {
    const totalPeriodeForYtelse = totalPeriode(perioder);
    const antall = perioder.length;

    const sortertePerioder = perioder.toSorted(sorterPerioder());

    const [visAllePerioder, setVisAllePerioder] = useState(false);

    return (
        <VStack>
            <BodyShort
                size={'small'}
            >{`${formaterPeriode(totalPeriodeForYtelse)} (${antall} perioder)`}</BodyShort>

            <Checkbox
                size={'small'}
                checked={visAllePerioder}
                onChange={() => setVisAllePerioder(!visAllePerioder)}
            >
                {'Vis enkelt-perioder'}
            </Checkbox>

            {visAllePerioder ? (
                <ul>
                    {sortertePerioder.map((periode) => {
                        const periodeTekst = formaterPeriode({
                            fraOgMed: periode.fraOgMed,
                            tilOgMed: periode.tilOgMed,
                        });

                        return <li key={periodeTekst}>{periodeTekst}</li>;
                    })}
                </ul>
            ) : null}
        </VStack>
    );
};
