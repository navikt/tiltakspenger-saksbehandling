import { BodyShort, VStack } from '@navikt/ds-react';
import { BehandlingSaksopplysning } from '~/lib/rammebehandling/saksopplysninger/BehandlingSaksopplysning';
import {
    Dagpengeperiode,
    dagpengerKildeTekst,
    dagpengerYtelsetypeTekst,
} from '~/lib/rammebehandling/typer/Dagpengeperiode';
import { formaterDatotekst } from '~/utils/date';

type Props = {
    perioder: Dagpengeperiode[];
};

export const BehandlingDagpengerOpplysninger = ({ perioder }: Props) => {
    if (perioder.length === 0) {
        return <BodyShort size={'small'}>{'Ingen relevante dagpengeperioder'}</BodyShort>;
    }

    return (
        <VStack gap={'space-8'}>
            {perioder.map(({ fraOgMed, tilOgMed, ytelsetype, kilde, harRett }, index) => {
                const tilOgMedTekst = tilOgMed ? formaterDatotekst(tilOgMed) : 'løpende';

                return (
                    <div key={`${kilde}-${fraOgMed}-${index}`}>
                        <BehandlingSaksopplysning
                            navn={'Ytelse'}
                            verdi={
                                ytelsetype ? dagpengerYtelsetypeTekst[ytelsetype] : 'Ikke oppgitt'
                            }
                            visVarsel={harRett}
                        />
                        <BehandlingSaksopplysning
                            navn={'Rett til dagpenger'}
                            verdi={harRett ? 'Ja' : 'Nei (pause)'}
                        />
                        <BehandlingSaksopplysning
                            navn={'Periode'}
                            verdi={`${formaterDatotekst(fraOgMed)} - ${tilOgMedTekst}`}
                        />
                        <BehandlingSaksopplysning
                            navn={'Kilde'}
                            verdi={dagpengerKildeTekst[kilde]}
                        />
                    </div>
                );
            })}
        </VStack>
    );
};
