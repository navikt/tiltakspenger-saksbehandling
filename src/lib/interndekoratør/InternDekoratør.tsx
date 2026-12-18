import { useEffect, useState } from 'react';
import { HStack, InternalHeader, Search, Spacer } from '@navikt/ds-react';
import { useHentSakForFNR } from './useHentSakForFNR';
import { LukkbartVarsel } from '~/lib/_felles/varsel/LukkbartVarsel';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { OpprettSak } from '~/lib/interndekoratør/opprett-sak/OpprettSak';
import { InnloggetSaksbehandlerStatus } from '~/lib/interndekoratør/innlogget-status/InnloggetSaksbehandlerStatus';
import { Sladdebanner } from '~/lib/interndekoratør/sladdebanner/Sladdebanner';
import { personoversiktUrl } from '~/utils/urls';
import { v4 as uuidv4 } from 'uuid';
import { useSaksbehandler } from '~/lib/saksbehandler/SaksbehandlerContext';
import { erJuletid } from '~/lib/interndekoratør/jul/juletid';
import {
    JuleeffekterBryter,
    Julelys,
    Juleslede,
    Snøfall,
    useJuleeffekter,
} from '~/lib/interndekoratør/jul/Julepynt';

import styles from './InternDekoratør.module.css';

type Props = {
    juleeffekterPå: boolean;
};

export const InternDekoratør = ({ juleeffekterPå }: Props) => {
    const { søk, error, reset } = useHentSakForFNR();
    const [søketekst, setSøketekst] = useState<string>('');
    const [søktHistoriskFnr, setSøktHistoriskFnr] = useState<string | null>(null);

    const router = useRouter();

    const { sladdes, erSaksbehandler } = useSaksbehandler();

    const juletid = erJuletid();
    const [juleeffekter, setJuleeffekter] = useJuleeffekter(juleeffekterPå);
    const visJuleeffekter = juletid && juleeffekter;

    useEffect(() => {
        const resetSøkState = () => {
            reset();
            setSøketekst('');
            setSøktHistoriskFnr(null);
        };

        router.events.on('routeChangeStart', resetSøkState);

        return () => {
            router.events.off('routeChangeStart', resetSøkState);
        };
    }, [router, reset]);

    return (
        <>
            <InternalHeader className={styles.header}>
                <InternalHeader.Title as={Link} href="/">
                    Tiltakspenger
                </InternalHeader.Title>
                <HStack gap="space-32" align="center">
                    <form
                        role="search"
                        style={{
                            alignContent: 'center',
                            marginLeft: '20px',
                            minWidth: '17rem',
                        }}
                        onSubmit={(e) => {
                            e.preventDefault();
                            const søkt = søketekst;
                            søk({ fnr: søkt }).then((søketreff) => {
                                if (søketreff) {
                                    // Settes etter navigeringen, ellers nullstilles det av routeChangeStart.
                                    router
                                        .push(personoversiktUrl(søketreff.saksnummer))
                                        .then(() =>
                                            setSøktHistoriskFnr(
                                                søketreff.treffPåHistoriskFnr === true
                                                    ? søkt
                                                    : null,
                                            ),
                                        );
                                }
                            });
                        }}
                    >
                        <Search
                            label="InternalHeader søk"
                            size="small"
                            variant="secondary"
                            placeholder={
                                sladdes
                                    ? 'Søk på saksnr eller sak-id'
                                    : 'Søk på fnr eller saksnummer'
                            }
                            value={søketekst}
                            onChange={(e) => setSøketekst(e.trim())}
                        >
                            <Search.Button className={styles.søkKnapp} />
                        </Search>
                    </form>

                    {juletid && <Juleslede />}

                    <Sladdebanner />
                </HStack>
                <Spacer />
                <HStack gap="space-16">
                    {juletid && (
                        <JuleeffekterBryter påslått={juleeffekter} onChange={setJuleeffekter} />
                    )}
                    {erSaksbehandler && <OpprettSak />}
                    <InnloggetSaksbehandlerStatus />
                </HStack>

                {visJuleeffekter && <Julelys />}
            </InternalHeader>

            {visJuleeffekter && <Snøfall />}

            {error && (
                <LukkbartVarsel
                    melding={error.message ?? `Noe gikk galt ved henting av sak for "${søketekst}"`}
                    variant={'feil'}
                    key={`error-${uuidv4()}`}
                    className={styles.søkAlert}
                />
            )}

            {søktHistoriskFnr && (
                <LukkbartVarsel
                    melding={`Du søkte på det historiske fødselsnummeret ${søktHistoriskFnr}. Viser saken til personens gjeldende fødselsnummer.`}
                    variant={'info'}
                    className={styles.søkAlert}
                />
            )}
        </>
    );
};
