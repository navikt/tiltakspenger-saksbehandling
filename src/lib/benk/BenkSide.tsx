import { BodyShort, Heading, HStack, Loader, Tabs, VStack } from '@navikt/ds-react';
import { useRouter } from 'next/router';
import { Fragment, useEffect, useState } from 'react';
import NotificationBanner from '~/lib/_felles/notifications/NotificationBanner';
import { BENK_MINE_TAB, BenkSideTab, benkSideTabs, BenkTab } from './typer/tabs';
import { BenkFaneData, BenkSideProps } from './typer/benkside';
import { benkSideTabTekst } from './benkFaner';
import { BenkPanel } from './felles/BenkPanel';
import { BenkVisningProvider } from './felles/filter/BenkVisningContext';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { benkFaneKomponenter } from './benkFaneKomponenter';
import { BenkMine } from './mine/BenkMine';
import { benkFaneIkoner } from './benkFaneIkoner';
import { benkFaneAriaLabel, BenkFaneLabel, BenkKlarOppsummering } from './felles/BenkAntallKlar';

import style from './BenkSide.module.css';

export const BenkSide = ({ antallPerTab, antallKlarPerTab, tabData, error }: BenkSideProps) => {
    const router = useRouter();
    const { tab } = tabData;
    const [laster, setLaster] = useState(false);

    // Loaderen nullstilles når navigasjonen er ferdig (eller feiler)
    useEffect(() => {
        const nullstillLaster = () => setLaster(false);
        const oppdaterLaster = (pathname: string) => {
            const url = new URL(pathname, window.location.origin);

            if (url.pathname === '/') {
                setLaster(true);
            }
        };

        router.events.on('routeChangeComplete', nullstillLaster);
        router.events.on('routeChangeError', nullstillLaster);
        router.events.on('routeChangeStart', oppdaterLaster);

        return () => {
            router.events.off('routeChangeComplete', nullstillLaster);
            router.events.off('routeChangeError', nullstillLaster);
            router.events.off('routeChangeStart', oppdaterLaster);
        };
    }, [router.events]);

    return (
        <VStack gap={'space-20'} padding={'space-16'}>
            <NotificationBanner />

            <Heading size={'medium'} level={'2'}>
                {'Oversikt over åpne behandlinger'}
            </Heading>

            {error && (
                <Infokort variant={'feil'} header={'Feil i filtreringen'} className={style.varsel}>
                    {error}
                </Infokort>
            )}

            <Tabs
                value={tab}
                onChange={(nyTab) => {
                    router.push({ query: { tab: nyTab as BenkSideTab } });
                }}
            >
                <Tabs.List>
                    {benkSideTabs.map((t) => {
                        const Ikon = benkFaneIkoner[t];
                        return (
                            <Fragment key={t}>
                                <Tabs.Tab
                                    value={t}
                                    icon={<Ikon aria-hidden />}
                                    aria-label={benkFaneAriaLabel(
                                        benkSideTabTekst(t),
                                        antallPerTab[t],
                                        antallKlarPerTab[t],
                                    )}
                                    label={
                                        <BenkFaneLabel
                                            tekst={benkSideTabTekst(t)}
                                            totalt={antallPerTab[t]}
                                            klar={antallKlarPerTab[t]}
                                        />
                                    }
                                />
                                {t === BENK_MINE_TAB && (
                                    <span className={style.faneskille} aria-hidden />
                                )}
                            </Fragment>
                        );
                    })}

                    {laster && (
                        <HStack
                            gap={'space-8'}
                            align={'center'}
                            wrap={false}
                            className={style.loader}
                        >
                            <Loader size={'medium'} title={'Laster...'} variant={'interaction'} />
                            <BodyShort>{'Laster...'}</BodyShort>
                        </HStack>
                    )}
                </Tabs.List>
            </Tabs>

            <BenkKlarOppsummering totalt={antallPerTab[tab]} klar={antallKlarPerTab[tab]} />

            <BenkVisningProvider tabData={tabData}>
                {tabData.tab === BENK_MINE_TAB ? (
                    <BenkMine
                        data={tabData.data}
                        totalAntallUfiltrert={antallPerTab[BENK_MINE_TAB]}
                        laster={laster}
                    />
                ) : (
                    <BenkFane tab={tabData.tab} data={tabData.data} laster={laster} />
                )}
            </BenkVisningProvider>
        </VStack>
    );
};

const BenkFane = <T extends BenkTab>({
    tab,
    data,
    laster,
}: {
    tab: T;
    data: BenkFaneData<T>;
    laster: boolean;
}) => {
    const { Filter, Tabell } = benkFaneKomponenter[tab];
    const { oversikt, aktivtFilter, aktivSortering } = data;

    return (
        <BenkPanel
            laster={laster}
            oversikt={oversikt}
            filter={
                <Filter
                    aktivtFilter={aktivtFilter}
                    saksbehandlere={oversikt.saksbehandlere}
                    besluttere={oversikt.besluttere}
                />
            }
            tabell={<Tabell behandlinger={oversikt.behandlinger} aktivSortering={aktivSortering} />}
        />
    );
};
