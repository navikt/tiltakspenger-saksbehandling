import { Checkbox } from '@navikt/ds-react';
import { BenkMeldekortMedTilgang } from '../../typer/meldekort';
import {
    kanStarteMeldekortbehandling,
    useStartMeldekortbehandlinger,
} from './StartMeldekortbehandlingerContext';

type Props = {
    meldekort: BenkMeldekortMedTilgang;
};

export const BenkStartMeldekortbehandlingCheckbox = ({ meldekort }: Props) => {
    const { velgerMeldekort, valgteIder, toggleValgt } = useStartMeldekortbehandlinger();

    return (
        velgerMeldekort &&
        kanStarteMeldekortbehandling(meldekort) && (
            <Checkbox
                checked={valgteIder.has(meldekort.id)}
                onChange={(event) => toggleValgt(meldekort.id, event.target.checked)}
                size={'small'}
            >
                {'Velg'}
            </Checkbox>
        )
    );
};
