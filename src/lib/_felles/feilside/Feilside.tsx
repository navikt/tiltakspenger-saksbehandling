import { BodyShort, Box, CopyButton, Heading, HStack, Page, VStack } from '@navikt/ds-react';
import { Feilinfo, Feilkategori, tekniskFeilinfoSomTekst } from './feilinfo';

import style from './Feilside.module.css';

type Props = {
    feil: Feilinfo;
};

export const Feilside = ({ feil }: Props) => {
    const { tittel, forklaring, visMelding } = tekster[feil.kategori];

    return (
        <Page.Block width={'lg'} gutters>
            <VStack gap={'space-32'} paddingBlock={'space-48'}>
                <div>
                    {feil.status !== null && (
                        <BodyShort textColor={'subtle'} size={'small'}>
                            {`Statuskode ${feil.status}`}
                        </BodyShort>
                    )}
                    <Heading level={'1'} size={'large'} spacing>
                        {tittel}
                    </Heading>
                    <BodyShort spacing>{forklaring}</BodyShort>
                    {visMelding && feil.melding && <BodyShort spacing>{feil.melding}</BodyShort>}
                    <BodyShort>
                        {
                            'Hvis problemet vedvarer, kopier den tekniske informasjonen under og send den til utviklerteamet.'
                        }
                    </BodyShort>
                </div>
                <TekniskInformasjon feil={feil} />
            </VStack>
        </Page.Block>
    );
};

const TekniskInformasjon = ({ feil }: Props) => {
    const tekst = tekniskFeilinfoSomTekst(feil);

    return (
        <Box
            background={'neutral-soft'}
            borderRadius={'8'}
            padding={'space-16'}
            aria-labelledby={'teknisk-feilinfo'}
            as={'section'}
        >
            <HStack justify={'space-between'} align={'center'} gap={'space-8'}>
                <Heading level={'2'} size={'xsmall'} id={'teknisk-feilinfo'}>
                    {'Teknisk informasjon'}
                </Heading>
                <CopyButton
                    copyText={tekst}
                    text={'Kopier'}
                    activeText={'Kopiert'}
                    size={'small'}
                />
            </HStack>
            <pre className={style.teknisk}>{tekst}</pre>
        </Box>
    );
};

type Tekster = {
    tittel: string;
    forklaring: string;
    visMelding: boolean;
};

const tekster: Record<Feilkategori, Tekster> = {
    tidsavbrudd: {
        tittel: 'Det tok for lang tid å hente data',
        forklaring:
            'Systemet svarte ikke i tide. Dette skyldes ikke noe du gjorde. Vent litt, og prøv igjen.',
        visMelding: false,
    },
    nettverksfeil: {
        tittel: 'Fikk ikke kontakt med systemet',
        forklaring:
            'Vi fikk ikke kontakt med baksystemene. Det kan være et midlertidig nettverksproblem, eller systemet kan være nede. Vent litt, og prøv igjen.',
        visMelding: false,
    },
    ikke_innlogget: {
        tittel: 'Du må logge inn på nytt',
        forklaring:
            'Innloggingen din kan ha utløpt, eller vi klarte ikke å bekrefte den. Last siden på nytt for å logge inn igjen.',
        visMelding: false,
    },
    ingen_tilgang: {
        tittel: 'Du har ikke tilgang',
        forklaring: 'Du mangler tilgang til det du prøver å åpne.',
        visMelding: true,
    },
    ikke_funnet: {
        tittel: 'Fant ikke det du lette etter',
        forklaring: 'Det kan være slettet eller flyttet, eller lenken kan være feil.',
        visMelding: true,
    },
    serverfeil: {
        tittel: 'Det oppstod en feil i systemet',
        forklaring:
            'En teknisk feil gjør at siden ikke kan vises akkurat nå. Dette skyldes ikke noe du gjorde. Vent litt, og prøv igjen.',
        visMelding: false,
    },
    ukjent: {
        tittel: 'Noe gikk galt',
        forklaring: 'En uventet feil gjorde at siden ikke kunne vises.',
        visMelding: false,
    },
};
