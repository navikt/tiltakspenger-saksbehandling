import { Button, VStack } from '@navikt/ds-react';
import { PlusIcon } from '@navikt/aksel-icons';
import { useLeggTilUbehandledeMeldeperioder } from '~/lib/meldekort/meldekortbehandling/meldeperioder/legg-til/useLeggTilUbehandledeMeldeperioder';

export const LeggTilUbehandledeMeldeperioderKnapp = () => {
    const { ubehandledeKjeder, leggTilAlle } = useLeggTilUbehandledeMeldeperioder();

    if (ubehandledeKjeder.length === 0) {
        return null;
    }

    return (
        <VStack align={'start'}>
            <Button size={'small'} variant={'secondary'} icon={<PlusIcon />} onClick={leggTilAlle}>
                {`Legg til alle ubehandlede (${ubehandledeKjeder.length})`}
            </Button>
        </VStack>
    );
};
