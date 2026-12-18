import { BodyShort, Heading, HStack, Switch, Tooltip, VStack } from '@navikt/ds-react';
import { alderFraDato, formaterSladdbarDatotekst } from '~/utils/date';
import { formaterSladdbarVerdi } from '~/utils/sladdetVerdi';
import { ReactNode, useState } from 'react';
import { useBehandling } from '../context/BehandlingContext';
import { Separator } from '~/lib/_felles/separator/Separator';
import { BehandlingOppdaterSaksopplysninger } from './oppdater-saksopplysninger/BehandlingOppdaterSaksopplysninger';
import { BehandlingSaksopplysning } from './BehandlingSaksopplysning';
import { BehandlingTiltakOpplysninger } from './tiltak/BehandlingTiltakOpplysninger';
import { SisteAttestering } from '~/lib/behandling-felles/attestering/SisteAttestering';
import {
    fyller18ÅrISøknadsperioden,
    hentTiltaksperiode,
} from '~/lib/rammebehandling/rammebehandlingUtils';
import { OppsummeringAvSøknad } from '~/lib/behandling-felles/oppsummeringer/oppsummeringAvSøknad/OppsummeringAvSøknad';
import { BehandlingYtelserOpplysninger } from '~/lib/rammebehandling/saksopplysninger/ytelser/BehandlingYtelserOpplysninger';
import { BehandlingTiltakspengerArenaOpplysninger } from '~/lib/rammebehandling/saksopplysninger/tiltakspenger-fra-arena/BehandlingTiltakspengerArenaOpplysninger';
import { BehandlingDagpengerOpplysninger } from '~/lib/rammebehandling/saksopplysninger/dagpenger/BehandlingDagpengerOpplysninger';
import { BehandlingDagpengesøknaderOpplysninger } from '~/lib/rammebehandling/saksopplysninger/dagpenger/BehandlingDagpengesøknaderOpplysninger';
import { Rammebehandlingstype } from '~/lib/rammebehandling/typer/Rammebehandling';
import { SøknadOpplysningerFraVedtak } from '~/lib/rammebehandling/saksopplysninger/søknad/SøknadOpplysningerFraVedtak';
import { useSak } from '~/lib/sak/SakContext';
import { RammebehandlingMeny } from '~/lib/rammebehandling/felles/meny/RammebehandlingMeny';
import { BehandlingStatusTags } from '~/lib/behandling-felles/status/BehandlingStatusTags';
import { useFeatureToggles } from '~/lib/_felles/context/FeatureTogglesContext';

import style from './RammebehandlingSaksopplysninger.module.css';

export const RammebehandlingSaksopplysninger = () => {
    const { sak } = useSak();
    const { behandling } = useBehandling();
    const [visTiltakIder, setVisTiltakIder] = useState(false);
    const { dagpengerToggle } = useFeatureToggles();

    const { saksopplysninger, type, attesteringer, tiltakshistorikk, sistEndret } = behandling;
    const {
        ytelser,
        tiltakspengevedtakFraArena,
        dagpenger,
        dagpengesøknader,
        tiltaksdeltagelse,
        tiltaksdeltakelserSomFratarRett,
        fødselsdato,
    } = saksopplysninger;

    return (
        <VStack className={style.container}>
            <BehandlingStatusTags behandling={behandling} className={style.status} />

            <HStack justify={'space-between'} gap={'space-8'}>
                <VStack>
                    <BehandlingSaksopplysning
                        navn="Saksbehandler"
                        verdi={behandling.saksbehandler ?? 'Ikke tildelt'}
                    />
                    <BehandlingSaksopplysning
                        navn="Beslutter"
                        verdi={behandling.beslutter ?? 'Ikke tildelt'}
                    />
                </VStack>

                <RammebehandlingMeny behandling={behandling} kallesFra={'behandling'} />
            </HStack>

            <Separator />

            <Heading size={'small'} level={'3'}>
                {'Saksopplysninger'}
            </Heading>
            <BehandlingOppdaterSaksopplysninger />

            <Separator />

            <OpplysningerSeksjon
                header={'Tiltak registrert på bruker'}
                handling={
                    <Tooltip content={'Vis id-er'}>
                        <div>
                            <Switch
                                size={'small'}
                                hideLabel
                                checked={visTiltakIder}
                                onChange={(e) => setVisTiltakIder(e.target.checked)}
                            >
                                {'Vis id-er'}
                            </Switch>
                        </div>
                    </Tooltip>
                }
            >
                <BehandlingTiltakOpplysninger
                    visIder={visTiltakIder}
                    sakId={behandling.sakId}
                    behandlingId={behandling.id}
                    tiltaksdeltakelser={tiltaksdeltagelse}
                    tiltaksdeltakelserSomFratarRett={tiltaksdeltakelserSomFratarRett}
                    vurderingsperiode={saksopplysninger.periode}
                    historikk={{
                        tiltakshistorikk,
                        sistEndret,
                        oppslagstidspunkt: saksopplysninger.oppslagstidspunkt,
                    }}
                />
            </OpplysningerSeksjon>

            <Separator />

            <OpplysningerSeksjon header={'Andre ytelser'}>
                <BehandlingYtelserOpplysninger ytelser={ytelser} />
            </OpplysningerSeksjon>

            <Separator />

            <OpplysningerSeksjon header={'Tiltakspengevedtak fra Arena'}>
                <BehandlingTiltakspengerArenaOpplysninger vedtak={tiltakspengevedtakFraArena} />
            </OpplysningerSeksjon>

            <Separator />

            {dagpengerToggle && (
                <>
                    <OpplysningerSeksjon header={'Dagpenger'}>
                        <BehandlingDagpengerOpplysninger perioder={dagpenger} />
                    </OpplysningerSeksjon>

                    <Separator />

                    <OpplysningerSeksjon header={'Søknader om dagpenger'}>
                        <BehandlingDagpengesøknaderOpplysninger søknader={dagpengesøknader} />
                    </OpplysningerSeksjon>

                    <Separator />
                </>
            )}

            <OpplysningerSeksjon header={'Alder'}>
                <BodyShort weight={'semibold'}>
                    {formaterSladdbarVerdi(fødselsdato, (dato) => `${alderFraDato(dato)} år`)}
                </BodyShort>
                <BehandlingSaksopplysning
                    navn={'Fødselsdato'}
                    verdi={formaterSladdbarDatotekst(fødselsdato)}
                />
                {fyller18ÅrISøknadsperioden(behandling, sak) && (
                    <BehandlingSaksopplysning
                        navn={'Fyller 18 i perioden bruker har søkt om'}
                        visVarsel
                    />
                )}
            </OpplysningerSeksjon>

            <Separator />

            {type === Rammebehandlingstype.SØKNADSBEHANDLING ? (
                <OpplysningerSeksjon header={'Fra søknad'}>
                    <OppsummeringAvSøknad
                        tiltaksperiode={hentTiltaksperiode(behandling)}
                        søknad={behandling.søknad}
                    />
                </OpplysningerSeksjon>
            ) : (
                <OpplysningerSeksjon header={'Tidligere innvilgede søknader'}>
                    <SøknadOpplysningerFraVedtak behandling={behandling} />
                </OpplysningerSeksjon>
            )}

            {attesteringer.length > 0 && (
                <>
                    <Separator />
                    <SisteAttestering attesteringer={attesteringer} />
                </>
            )}
        </VStack>
    );
};

const OpplysningerSeksjon = ({
    header,
    handling,
    children,
}: {
    header: string;
    handling?: ReactNode;
    children: ReactNode;
}) => {
    const heading = (
        <Heading size={'small'} level={'3'} className={style.seksjonHeader}>
            {header}
        </Heading>
    );

    return (
        <div>
            {handling ? (
                <HStack
                    justify={'space-between'}
                    align={'center'}
                    gap={'space-8'}
                    className={style.seksjonHeaderMedHandling}
                >
                    {heading}
                    {handling}
                </HStack>
            ) : (
                heading
            )}
            {children}
        </div>
    );
};
