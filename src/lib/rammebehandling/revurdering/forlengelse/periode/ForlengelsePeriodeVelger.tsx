import {
    BodyLong,
    Button,
    Heading,
    HGrid,
    HStack,
    Radio,
    RadioGroup,
    VStack,
} from '@navikt/ds-react';
import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { Datovelger } from '~/lib/_felles/datovelger/Datovelger';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { behandlingUrl } from '~/utils/urls';
import { dateTilISOTekst, formaterDatotekst, formaterPeriode, forrigeDag } from '~/utils/date';
import { useSak } from '~/lib/sak/SakContext';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import {
    hentInnvilgbarePerioder,
    hentTiltaksdeltakelser,
} from '~/lib/rammebehandling/rammebehandlingUtils';
import {
    AntallDagerVelger,
    TiltaksdeltakelseOpplysninger,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger';
import { InnvilgbarTiltaksperiode } from '~/lib/rammebehandling/typer/Tiltaksdeltakelse';
import {
    hentForlengelseAntallDager,
    hentForlengelseTilOgMed,
    hentForlengelseTiltaksdeltakelse,
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
    useRevurderingForlengelseSkjemaDispatch,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { classNames } from '~/utils/classNames';
import { Dato } from '~/types/DatoTid';

import style from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger.module.css';

export const ForlengelsePeriodeVelger = () => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const dispatch = useRevurderingForlengelseSkjemaDispatch();

    const vedtak = hentRammevedtak(sak, behandling.forlengerRammevedtakId);
    const innvilgbarePerioder = hentInnvilgbarePerioder(behandling);
    const tiltaksdeltakelserSomKanForlenges = behandling.tiltaksdeltakelserSomKanForlenges
        .map((id) => innvilgbarePerioder.find((t) => t.internDeltakelseId === id))
        .filter((t) => t !== undefined);
    const erFlereTiltak = tiltaksdeltakelserSomKanForlenges.length > 1;

    const tiltak = tiltaksdeltakelserSomKanForlenges.map((tiltaksdeltakelse) => (
        <ForlengelseTiltak
            tiltaksdeltakelse={tiltaksdeltakelse}
            visRadio={erFlereTiltak}
            key={tiltaksdeltakelse.internDeltakelseId}
        />
    ));

    return (
        <VedtakSeksjon>
            <VedtakSeksjon.FullBredde>
                <VStack gap={'space-16'}>
                    <BodyLong size={'small'}>
                        {`Forlenger vedtaket med innvilgelse ${formaterPeriode(vedtak.opprinneligVedtaksperiode)}. `}
                        {`Forlengelsen gjelder fra og med ${formaterDatotekst(skjema.forlengesFraOgMed)}. `}
                        <InternLenke
                            href={behandlingUrl({
                                saksnummer: sak.saksnummer,
                                id: vedtak.behandlingId,
                            })}
                        >
                            {'Se vedtaket som forlenges'}
                        </InternLenke>
                    </BodyLong>

                    {tiltaksdeltakelserSomKanForlenges.length === 0 ? (
                        <Infokort variant={'advarsel'} size={'small'}>
                            {'Ingen av tiltakene i vedtaket varer lenger enn vedtaket.'}
                            {
                                ' Oppdater saksopplysningene dersom tiltaksdeltakelsen er forlenget, eller avbryt forlengelsen.'
                            }
                        </Infokort>
                    ) : erFlereTiltak ? (
                        <RadioGroup
                            legend={'Hvilket tiltak skal vedtaket forlenges for?'}
                            size={'small'}
                            value={hentForlengelseTiltaksdeltakelse(skjema) ?? null}
                            readOnly={skjema.erReadonly}
                            onChange={(internDeltakelseId: string) => {
                                dispatch({
                                    type: 'settForlengelseTiltaksdeltakelse',
                                    payload: { internDeltakelseId, behandling, sak },
                                });
                            }}
                        >
                            <VStack gap={'space-16'}>{tiltak}</VStack>
                        </RadioGroup>
                    ) : (
                        tiltak
                    )}
                </VStack>
            </VedtakSeksjon.FullBredde>
        </VedtakSeksjon>
    );
};

type ForlengelseTiltakProps = {
    tiltaksdeltakelse: InnvilgbarTiltaksperiode;
    // Ved flere tiltak velges tiltaket som skal forlenges med en radioknapp i boksen.
    visRadio: boolean;
};

const ForlengelseTiltak = ({ tiltaksdeltakelse, visRadio }: ForlengelseTiltakProps) => {
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();

    const { internDeltakelseId, typeNavn } = tiltaksdeltakelse;
    const erValgt = hentForlengelseTiltaksdeltakelse(skjema) === internDeltakelseId;
    const deltakelse = hentTiltaksdeltakelser(behandling).find(
        (it) => it.internDeltakelseId === internDeltakelseId,
    );

    return (
        <HGrid
            columns={{ xs: 1, md: '2fr 3fr' }}
            gap={'space-24'}
            className={style.tiltak}
            role={'group'}
            aria-label={typeNavn}
        >
            <VStack gap={'space-8'}>
                {visRadio ? (
                    <Radio value={internDeltakelseId}>{typeNavn}</Radio>
                ) : (
                    <Heading size={'xsmall'} level={'3'}>
                        {typeNavn}
                    </Heading>
                )}
                {deltakelse && (
                    <VStack gap={'space-8'} className={classNames(visRadio && style.detaljer)}>
                        <TiltaksdeltakelseOpplysninger deltakelse={deltakelse} />
                    </VStack>
                )}
            </VStack>

            {erValgt && (
                <ForlengelseDelperioder sisteMuligeDato={tiltaksdeltakelse.periode.tilOgMed} />
            )}
        </HGrid>
    );
};

const ForlengelseDelperioder = ({ sisteMuligeDato }: { sisteMuligeDato: Dato }) => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const dispatch = useRevurderingForlengelseSkjemaDispatch();

    const tilOgMed = hentForlengelseTilOgMed(skjema);
    const delperioder = skjema.innvilgelse.harValgtPeriode
        ? hentForlengelseAntallDager(skjema.innvilgelse)
        : [];
    const sisteDelperiode = delperioder.at(-1)?.periode;
    // Den siste delperioden deles i to når det legges til en periode, og må derfor vare minst to dager.
    const kanLeggeTilDelperiode =
        sisteDelperiode !== undefined && sisteDelperiode.fraOgMed < sisteDelperiode.tilOgMed;

    const settTilOgMed = (valgtDato: Date | undefined) => {
        if (!valgtDato) {
            return;
        }

        dispatch({
            type: 'settForlengelseTilOgMed',
            payload: { tilOgMed: dateTilISOTekst(valgtDato), behandling, sak },
        });
    };

    if (delperioder.length === 0) {
        return (
            <Datovelger
                label={'Til og med'}
                size={'small'}
                minDate={skjema.forlengesFraOgMed}
                maxDate={sisteMuligeDato}
                defaultMonth={new Date(tilOgMed ?? skjema.forlengesFraOgMed)}
                defaultSelected={tilOgMed}
                selected={tilOgMed}
                readOnly={skjema.erReadonly}
                onDateChange={settTilOgMed}
            />
        );
    }

    return (
        <VStack gap={'space-8'}>
            {delperioder.map(({ periode }, index) => {
                const erSiste = index === delperioder.length - 1;

                return (
                    <HStack
                        key={erSiste ? 'siste' : `${index}-${periode.fraOgMed}`}
                        gap={'space-16'}
                        align={'end'}
                    >
                        <Datovelger
                            label={'Til og med'}
                            size={'small'}
                            description={
                                delperioder.length > 1
                                    ? `Fra og med ${formaterDatotekst(periode.fraOgMed)}`
                                    : undefined
                            }
                            minDate={erSiste ? skjema.forlengesFraOgMed : periode.fraOgMed}
                            maxDate={
                                erSiste
                                    ? sisteMuligeDato
                                    : forrigeDag(delperioder.atNonNull(index + 1).periode.tilOgMed)
                            }
                            defaultMonth={new Date(periode.tilOgMed)}
                            defaultSelected={periode.tilOgMed}
                            selected={periode.tilOgMed}
                            readOnly={skjema.erReadonly}
                            onDateChange={(valgtDato) => {
                                if (erSiste) {
                                    settTilOgMed(valgtDato);
                                } else if (valgtDato) {
                                    dispatch({
                                        type: 'settForlengelseDelperiodeTilOgMed',
                                        payload: { index, tilOgMed: dateTilISOTekst(valgtDato) },
                                    });
                                }
                            }}
                        />
                        <AntallDagerVelger
                            label={'Dager per meldeperiode'}
                            index={index}
                            antallDager={delperioder}
                        />
                        {!skjema.erReadonly && delperioder.length > 1 && (
                            <Button
                                type={'button'}
                                variant={'tertiary'}
                                size={'small'}
                                icon={<TrashIcon title={'Fjern periode'} />}
                                onClick={() =>
                                    dispatch({
                                        type: 'fjernForlengelseDelperiode',
                                        payload: { index },
                                    })
                                }
                            />
                        )}
                    </HStack>
                );
            })}
            {!skjema.erReadonly && kanLeggeTilDelperiode && (
                <Button
                    type={'button'}
                    variant={'secondary'}
                    size={'small'}
                    icon={<PlusIcon aria-hidden />}
                    className={style.leggTilKnapp}
                    onClick={() => dispatch({ type: 'leggTilForlengelseDelperiode', payload: {} })}
                >
                    {'Legg til periode'}
                </Button>
            )}
        </VStack>
    );
};
