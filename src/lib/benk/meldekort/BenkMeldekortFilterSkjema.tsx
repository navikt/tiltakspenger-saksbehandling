import { Box, InfoCard, VStack } from '@navikt/ds-react';
import { BenkTab } from '../typer/tabs';
import { benkMeldekortTypefilter } from '../typer/meldekort';
import { benkMeldekortTypefilterTekst, benkMeldekortStatusTekst } from '../utils/benkTekster';
import { useBenkFilterSkjema } from '../felles/filter/useBenkFilterSkjema';
import BenkFilterSkjema from '../felles/filter/BenkFilterSkjema';
import { BenkFilterSelect } from '../felles/filter/BenkFilterSelect';
import { BenkSaksbehandlerSelect } from '../felles/filter/BenkSaksbehandlerSelect';
import { BenkFaneFilterProps } from '../typer/benkside';

export const BenkMeldekortFilterSkjema = ({
    aktivtFilter,
    saksbehandlere,
    besluttere,
}: BenkFaneFilterProps<BenkTab.MELDEKORT>) => {
    const skjema = useBenkFilterSkjema(BenkTab.MELDEKORT, aktivtFilter);
    const { valgtFilter, endreFilter } = skjema;

    return (
        <VStack gap={'space-16'}>
            <BenkFilterSkjema skjema={skjema} visKunTildeltMeg={true}>
                <BenkFilterSelect
                    label={'Type'}
                    value={valgtFilter.type}
                    onChange={(type) => endreFilter({ type })}
                    alternativer={benkMeldekortTypefilterTekst}
                />

                <BenkFilterSelect
                    label={'Status'}
                    value={valgtFilter.status}
                    onChange={(status) => endreFilter({ status })}
                    alternativer={benkMeldekortStatusTekst}
                />

                <BenkSaksbehandlerSelect
                    skjema={skjema}
                    saksbehandlere={saksbehandlere}
                    besluttere={besluttere}
                />
            </BenkFilterSkjema>

            {aktivtFilter.type === benkMeldekortTypefilter.MELDEKORT_TIL_ETTERKONTROLL && (
                <MeldekortTilEtterkontrollInfo />
            )}
        </VStack>
    );
};

/**
 * Forklarer den midlertidige typen når den er valgt.
 * TODO: Fjernes sammen med typen når alle meldekortene er kontrollert.
 */
const MeldekortTilEtterkontrollInfo = () => (
    <Box maxWidth={'80ch'}>
        <InfoCard data-color={'info'} size={'small'}>
            <InfoCard.Header>
                <InfoCard.Title>{'Meldekort til etterkontroll'}</InfoCard.Title>
            </InfoCard.Header>
            <InfoCard.Content>
                {
                    'På grunn av en systemfeil ble korrigeringer som kom inn utenfor utbetalingssystemets åpningstid i noen tilfeller aldri vist i oversikten. '
                }
                {'Dette er en midlertidig type som viser disse meldekortene.'}
            </InfoCard.Content>
        </InfoCard>
    </Box>
);
