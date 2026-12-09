import { BodyLong, VStack } from '@navikt/ds-react';
import { MeldekortbehandlingSeksjon } from '~/lib/meldekort/meldekortbehandling/layout/MeldekortbehandlingSeksjon';
import { useMeldekortbehandling } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { Separator } from '~/lib/_felles/separator/Separator';
import { BrukersMeldekortForMeldeperiode } from '~/lib/meldekort/felles/brukers-meldekort/BrukersMeldekortForMeldeperiode';

export const MeldekortbehandlingBrukersMeldekort = () => {
    const { meldeperioder } = useMeldekortbehandling();

    if (meldeperioder.length === 0) {
        return null;
    }

    return (
        <>
            <MeldekortbehandlingSeksjon>
                <MeldekortbehandlingSeksjon.Høyre gap={'space-12'}>
                    <Infokort variant={'info'}>
                        <BodyLong>{'Nye meldekort som behandles:'}</BodyLong>
                        <VStack gap={'space-16'}>
                            {meldeperioder.map((meldeperiode) => (
                                <BrukersMeldekortForMeldeperiode
                                    meldeperiode={meldeperiode}
                                    key={meldeperiode.kjedeId}
                                />
                            ))}
                        </VStack>
                    </Infokort>
                </MeldekortbehandlingSeksjon.Høyre>
            </MeldekortbehandlingSeksjon>
            <Separator />
        </>
    );
};
