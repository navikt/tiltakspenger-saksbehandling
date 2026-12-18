import { BodyShort, VStack } from '@navikt/ds-react';
import { BehandlingSaksopplysning } from '~/lib/rammebehandling/saksopplysninger/BehandlingSaksopplysning';
import {
    Dagpengesøknad,
    dagpengesøknadTilstandTekst,
} from '~/lib/rammebehandling/typer/Dagpengesøknad';
import { formaterDatotekst } from '~/utils/date';

type Props = {
    søknader: Dagpengesøknad[];
};

export const BehandlingDagpengesøknaderOpplysninger = ({ søknader }: Props) => {
    if (søknader.length === 0) {
        return <BodyShort size={'small'}>{'Ingen søknader om dagpenger'}</BodyShort>;
    }

    return (
        <VStack gap={'space-8'}>
            {søknader.map(({ søknadId, innsendt, tilstand, utfall }) => (
                <div key={søknadId}>
                    <BehandlingSaksopplysning
                        navn={'Innsendt'}
                        verdi={formaterDatotekst(innsendt)}
                    />
                    <BehandlingSaksopplysning
                        navn={'Status'}
                        verdi={dagpengesøknadTilstandTekst[tilstand]}
                    />
                    {utfall && <BehandlingSaksopplysning navn={'Utfall'} verdi={utfall} />}
                </div>
            ))}
        </VStack>
    );
};
