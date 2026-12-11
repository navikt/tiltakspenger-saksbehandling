import {
    CheckmarkCircleIcon,
    CheckmarkIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    SackKronerIcon,
    TasklistIcon,
    XMarkOctagonIcon,
} from '@navikt/aksel-icons';
import { BodyShort, Button, Heading, Label, Timeline, VStack } from '@navikt/ds-react';
import { SakProps } from '~/lib/sak/SakTyper';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import {
    dateTilISOTekst,
    formaterDatotekst,
    formaterMeldeperiode,
    formaterPeriode,
} from '~/utils/date';
import { formatterBeløp } from '~/lib/_felles/utbetaling/beløp/beløpUtils';
import { behandlingUrl, meldeperiodeUrl } from '~/utils/urls';
import { useTidslinjeDateRange } from '~/lib/_felles/tidslinjer/useTidslinjeDateRange';
import {
    erTidslinjeElementInnvilgelse,
    GjeldendeInnvilgelsesperiode,
    hentGjeldendeInnvilgelsesperioder,
    tidslinjeResultatStatus,
    tidslinjeResultatTekst,
} from '~/lib/_felles/tidslinjer/tidslinjerUtils';
import { classNames } from '~/utils/classNames';
import { numberRangeToString } from '~/utils/tall';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import { DetaljHorisontal } from '~/lib/_felles/detaljer/DetaljHorisontal';

import style from './Tidslinjer.module.css';
type Props = {
    sak: SakProps;
    heading?: boolean;
    className?: string;
};

export const Tidslinjer = ({ sak, heading = true, className }: Props) => {
    // Uten perioder faller datointervallet tilbake på `dayjs(undefined)` (nåtidspunktet). Det gir
    // ulik server-/klient-render (hydration-mismatch) og en meningsløs «i dag–i dag»-tidslinje.
    // Vis heller en placeholder når det ikke finnes noe å tegne.
    const harIngenPerioder =
        sak.tidslinje.elementer.length === 0 && sak.utbetalingstidslinje.length === 0;

    return (
        <div className={classNames(style.wrapper, className)}>
            <div className={style.header}>
                {heading && (
                    <Heading size={'small'} level={'2'}>
                        {'Gjeldende vedtak og siste beregnede utbetalinger'}
                    </Heading>
                )}
            </div>
            {harIngenPerioder ? (
                <BodyShort>{'Ingen vedtak eller utbetalinger å vise på tidslinjen.'}</BodyShort>
            ) : (
                // Nøkkelen nullstiller visningen når det navigeres til en annen sak.
                <FaktiskeTidslinjer sak={sak} key={sak.saksnummer} />
            )}
        </div>
    );
};

const FaktiskeTidslinjer = ({ sak }: { sak: SakProps }) => {
    const { tidslinje, saksnummer, utbetalingstidslinje } = sak;

    const { startDate, endDate, scrollTidslinje, kanBlaBakover, kanBlaFremover } =
        useTidslinjeDateRange(tidslinje);

    return (
        <>
            {/* Obs hvis du vurderer å splitte denne i mindre komponenter: */}
            {/* Timeline fra ds-react er avhengig av at komponentene i hierarkiet har direkte children/parent relasjoner uten wrappere mellom */}
            <Timeline startDate={startDate} endDate={endDate}>
                <Timeline.Row label={'Vedtak'} icon={<TasklistIcon />}>
                    {tidslinje.elementer.map((tidslinjeElement) => {
                        const { rammevedtakId, tidslinjeResultat } = tidslinjeElement;

                        const rammevedtak = hentRammevedtak(sak, rammevedtakId);

                        const { id, vedtaksdato, saksbehandler, beslutter, behandlingId } =
                            rammevedtak;

                        const { fraOgMed, tilOgMed } = tidslinjeElement.periode;

                        const erInnvilgelse = erTidslinjeElementInnvilgelse(tidslinjeResultat);

                        const innvilgelsesperioder = erInnvilgelse
                            ? hentGjeldendeInnvilgelsesperioder(
                                  rammevedtak,
                                  tidslinjeElement.periode,
                              )
                            : [];

                        return (
                            <Timeline.Period
                                start={new Date(fraOgMed)}
                                end={new Date(tilOgMed)}
                                status={tidslinjeResultatStatus[tidslinjeResultat]}
                                icon={
                                    erInnvilgelse ? (
                                        <CheckmarkCircleIcon className={style.innvilgetIkon} />
                                    ) : (
                                        <XMarkOctagonIcon className={style.stansetIkon} />
                                    )
                                }
                                key={id}
                            >
                                <VStack gap={'space-12'}>
                                    <Heading size={'xsmall'} level={'4'}>
                                        {tidslinjeResultatTekst[tidslinjeResultat]}
                                    </Heading>
                                    <InfoElement
                                        navn={'Gjeldende vedtaksperiode'}
                                        verdi={formaterPeriode(tidslinjeElement.periode)}
                                    />
                                    {innvilgelsesperioder.length === 1 && (
                                        <InnvilgelsesperiodeDetaljer
                                            innvilgelsesperiode={innvilgelsesperioder[0]}
                                            periodenavn={'Gjeldende innvilgelsesperiode'}
                                        />
                                    )}
                                    {innvilgelsesperioder.length > 1 && (
                                        <VStack gap={'space-8'}>
                                            <Label size={'small'} as={'p'}>
                                                {'Gjeldende innvilgelsesperioder'}
                                            </Label>
                                            {innvilgelsesperioder.map((it) => (
                                                <InnvilgelsesperiodeDetaljer
                                                    innvilgelsesperiode={it}
                                                    periodenavn={'Periode'}
                                                    key={it.periode.fraOgMed}
                                                />
                                            ))}
                                        </VStack>
                                    )}
                                    <div>
                                        <InfoElement
                                            navn={'Vedtaksdato'}
                                            verdi={
                                                vedtaksdato
                                                    ? formaterDatotekst(vedtaksdato)
                                                    : 'Brev ikke journalført enda'
                                            }
                                        />
                                        <InfoElement navn={'Saksbehandler'} verdi={saksbehandler} />
                                        <InfoElement navn={'Beslutter'} verdi={beslutter} />
                                    </div>
                                    <InternLenke
                                        href={behandlingUrl({
                                            saksnummer,
                                            id: behandlingId,
                                        })}
                                        className={style.behandlingLink}
                                    >
                                        {'Til behandlingen'}
                                    </InternLenke>
                                </VStack>
                            </Timeline.Period>
                        );
                    })}
                </Timeline.Row>

                <Timeline.Row label={'Beregninger'} icon={<SackKronerIcon />}>
                    {utbetalingstidslinje.map((beregning) => {
                        const { kjedeId, periode, beløp } = beregning;
                        const { fraOgMed, tilOgMed } = periode;
                        const { totalt, ordinært, barnetillegg } = beløp;

                        return (
                            <Timeline.Period
                                start={new Date(fraOgMed)}
                                end={new Date(tilOgMed)}
                                status={'info'}
                                icon={<CheckmarkIcon className={style.utbetalingIkon} />}
                                key={kjedeId}
                            >
                                <VStack gap={'space-12'}>
                                    <InfoElement
                                        navn={'Meldeperiode'}
                                        verdi={formaterMeldeperiode(periode)}
                                    />
                                    <div>
                                        {barnetillegg > 0 && (
                                            <>
                                                <InfoElement
                                                    navn={'Beregnet beløp, tiltakspenger'}
                                                    verdi={formatterBeløp(ordinært)}
                                                />
                                                <InfoElement
                                                    navn={'Beregnet beløp, barnetillegg'}
                                                    verdi={formatterBeløp(barnetillegg)}
                                                />
                                            </>
                                        )}
                                        <InfoElement
                                            navn={'Beregnet totalbeløp'}
                                            verdi={formatterBeløp(totalt)}
                                        />
                                    </div>
                                    <InternLenke
                                        href={meldeperiodeUrl(saksnummer, periode)}
                                        className={style.behandlingLink}
                                    >
                                        {'Til meldekortet'}
                                    </InternLenke>
                                </VStack>
                            </Timeline.Period>
                        );
                    })}
                </Timeline.Row>
            </Timeline>
            <div className={style.scroll}>
                <BodyShort size={'small'} className={style.periode}>
                    {formaterPeriode({
                        fraOgMed: dateTilISOTekst(startDate),
                        tilOgMed: dateTilISOTekst(endDate),
                    })}
                </BodyShort>
                <Button
                    size={'small'}
                    variant={'tertiary'}
                    onClick={() => scrollTidslinje(-1)}
                    icon={<ChevronLeftIcon />}
                    disabled={!kanBlaBakover}
                >
                    {'Forrige'}
                </Button>
                <Button
                    size={'small'}
                    variant={'tertiary'}
                    onClick={() => scrollTidslinje(1)}
                    icon={<ChevronRightIcon />}
                    iconPosition={'right'}
                    disabled={!kanBlaFremover}
                >
                    {'Neste'}
                </Button>
            </div>
        </>
    );
};

const InnvilgelsesperiodeDetaljer = ({
    innvilgelsesperiode,
    periodenavn,
}: {
    innvilgelsesperiode: GjeldendeInnvilgelsesperiode;
    periodenavn: string;
}) => {
    const { periode, antallDagerPerMeldeperiode, antallBarn } = innvilgelsesperiode;

    return (
        <div>
            <InfoElement navn={periodenavn} verdi={formaterPeriode(periode)} />
            <InfoElement
                navn={'Antall dager per meldeperiode'}
                verdi={`${antallDagerPerMeldeperiode}`}
            />
            <InfoElement
                navn={'Har barnetillegg'}
                verdi={antallBarn.max > 0 ? `Ja (${numberRangeToString(antallBarn)} barn)` : 'Nei'}
            />
        </div>
    );
};

const InfoElement = ({ navn, verdi }: { navn: string; verdi: string }) => {
    return (
        <DetaljHorisontal navn={navn} size={'small'}>
            {verdi}
        </DetaljHorisontal>
    );
};
