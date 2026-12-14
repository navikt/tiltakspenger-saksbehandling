import { BodyShort, HStack, Tag, VStack } from '@navikt/ds-react';
import { sladdbarTekst } from '~/utils/sladdetVerdi';
import { formaterTidspunkt } from '~/utils/date';
import { Attestering, Attesteringsstatus } from '~/lib/behandling-felles/typer/Attestering';
import {
    attesteringTekstLabel,
    attesteringTittel,
    attesteringUtførtAvLabel,
} from '~/lib/behandling-felles/attestering/attesteringTekster';
import { TagProps } from '@navikt/ds-react/Tag';

import styles from './OppsummeringAvAttestering.module.css';

type Props = {
    attesteringer: Attestering[];
};

export const OppsummeringAvAttestering = ({ attesteringer }: Props) => {
    if (attesteringer.length === 0) {
        return <BodyShort>{'Behandlingen har ikke vært sendt til beslutning.'}</BodyShort>;
    }

    return (
        <ol className={styles.hendelser}>
            {attesteringer.toReversed().map((hendelse) => (
                <li key={hendelse.id} className={styles.hendelse}>
                    <AttesteringVisning hendelse={hendelse} />
                </li>
            ))}
        </ol>
    );
};

export const AttesteringVisning = ({ hendelse }: { hendelse: Attestering }) => {
    const tekst = sladdbarTekst(hendelse.tekst);

    return (
        <VStack gap={'space-8'}>
            <HStack gap={'space-8'} align={'center'}>
                <Tag size={'small'} variant={'moderate'} data-color={tagFarge[hendelse.status]}>
                    {attesteringTittel[hendelse.status]}
                </Tag>
                <BodyShort size={'small'}>
                    {`${formaterTidspunkt(hendelse.tidspunkt)} – ${attesteringUtførtAvLabel[hendelse.status]} ${hendelse.utførtAv}`}
                </BodyShort>
            </HStack>
            {tekst && (
                <VStack gap={'space-2'}>
                    <BodyShort size={'small'} weight={'semibold'}>
                        {attesteringTekstLabel(hendelse)}
                    </BodyShort>
                    <BodyShort className={styles.tekst}>{tekst}</BodyShort>
                </VStack>
            )}
        </VStack>
    );
};

const tagFarge: Record<Attesteringsstatus, TagProps['data-color']> = {
    [Attesteringsstatus.SENDT_TIL_BESLUTNING]: 'info',
    [Attesteringsstatus.SENDT_TILBAKE]: 'warning',
    [Attesteringsstatus.GODKJENT]: 'success',
};

export default OppsummeringAvAttestering;
