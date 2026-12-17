import { BehandlingSaksopplysning } from '../BehandlingSaksopplysning';
import { formaterPeriode } from '~/utils/date';
import { erLukketPeriode } from '~/utils/periode';
import {
    tiltakDeltakerstatusTekst,
    Tiltaksdeltakelse,
    TiltaksdeltakelseSomFratarRett,
} from '~/lib/rammebehandling/typer/Tiltaksdeltakelse';
import { BodyShort, Heading, ReadMore, VStack } from '@navikt/ds-react';
import { Periode } from '~/types/Periode';
import { Nullable } from '~/types/UtilTypes';
import {
    avkortGjennomføringsnavn,
    delOppTiltaksdeltakelser,
    kildeTekst,
    prosentTekst,
    TiltaksdataFelt,
    tiltaksdataTekst,
} from './tiltaksdeltakelseVisning';
import { GirIkkeRettTag } from './GirIkkeRettTag';
import { TiltakshistorikkForTiltak } from '../tiltakshistorikk/TiltakshistorikkForTiltak';
import { TiltakshistorikkForBehandling } from '~/lib/rammebehandling/typer/Tiltakshistorikk';
import { Tidspunkt } from '~/types/DatoTid';
import { RichTooltip } from '~/lib/_felles/tooltip/RichTooltip';
import { SakId } from '~/lib/sak/SakTyper';
import { RammebehandlingId } from '~/lib/rammebehandling/typer/Rammebehandling';
import { useHentTiltaksdata } from './useHentTiltaksdata';

type Historikk = {
    tiltakshistorikk: TiltakshistorikkForBehandling;
    sistEndret: Tidspunkt;
    oppslagstidspunkt: Tidspunkt;
};

/**
 * Slår opp et felt fra tiltaksdataene til en deltakelse, gitt den eksterne id-en.
 */
type HentTiltaksdataTekst = (eksternDeltakelseId: string, felt: TiltaksdataFelt) => string;

type Props = {
    sakId: SakId;
    behandlingId: RammebehandlingId;
    tiltaksdeltakelser: Tiltaksdeltakelse[];
    tiltaksdeltakelserSomFratarRett: TiltaksdeltakelseSomFratarRett[];
    vurderingsperiode: Nullable<Periode>;
    historikk: Historikk;
    visIder: boolean;
};

export const BehandlingTiltakOpplysninger = ({
    sakId,
    behandlingId,
    tiltaksdeltakelser,
    tiltaksdeltakelserSomFratarRett,
    vurderingsperiode,
    historikk,
    visIder,
}: Props) => {
    const tiltaksdataOppslag = useHentTiltaksdata(sakId, behandlingId, historikk.oppslagstidspunkt);
    const tiltaksdata: HentTiltaksdataTekst = (eksternDeltakelseId, felt) =>
        tiltaksdataTekst(tiltaksdataOppslag, eksternDeltakelseId, felt);

    return (
        <VStack gap="space-16">
            <TiltakSomGirRett
                tiltaksdeltakelser={tiltaksdeltakelser}
                vurderingsperiode={vurderingsperiode}
                historikk={historikk}
                tiltaksdata={tiltaksdata}
                visIder={visIder}
            />
            {tiltaksdeltakelserSomFratarRett.length > 0 && (
                <TiltakSomFratarRettListe
                    tiltaksdeltakelser={tiltaksdeltakelserSomFratarRett}
                    tiltaksdata={tiltaksdata}
                    visIder={visIder}
                />
            )}
        </VStack>
    );
};

const TiltakSomGirRett = ({
    tiltaksdeltakelser,
    vurderingsperiode,
    historikk,
    tiltaksdata,
    visIder,
}: Pick<Props, 'tiltaksdeltakelser' | 'vurderingsperiode' | 'historikk' | 'visIder'> & {
    tiltaksdata: HentTiltaksdataTekst;
}) => {
    if (tiltaksdeltakelser.length === 0) {
        return <BodyShort size={'small'}>{'Ingen relevante tiltaksdeltakelser'}</BodyShort>;
    }

    const { aktuelle, historiske } = delOppTiltaksdeltakelser(
        tiltaksdeltakelser,
        vurderingsperiode,
    );

    return (
        <VStack gap={'space-8'}>
            {aktuelle.length > 0 ? (
                <TiltakListe
                    tiltaksdeltakelser={aktuelle}
                    historikk={historikk}
                    tiltaksdata={tiltaksdata}
                    visIder={visIder}
                />
            ) : (
                <BodyShort size={'small'}>{'Ingen aktuelle tiltaksdeltakelser'}</BodyShort>
            )}
            {historiske.length > 0 && (
                <ReadMore size={'small'} header={`Tidligere tiltak (${historiske.length})`}>
                    <TiltakListe
                        tiltaksdeltakelser={historiske}
                        historikk={historikk}
                        tiltaksdata={tiltaksdata}
                        visIder={visIder}
                    />
                </ReadMore>
            )}
        </VStack>
    );
};

const TiltakSomFratarRettListe = ({
    tiltaksdeltakelser,
    tiltaksdata,
    visIder,
}: {
    tiltaksdeltakelser: TiltaksdeltakelseSomFratarRett[];
    tiltaksdata: HentTiltaksdataTekst;
    visIder: boolean;
}) => {
    return (
        <VStack gap={'space-12'}>
            {tiltaksdeltakelser.map((tiltak) => {
                const {
                    eksternDeltakelseId,
                    typeNavn,
                    periode,
                    deltakelseStatus,
                    deltakelseProsent,
                    antallDagerPerUke,
                    kilde,
                } = tiltak;

                return (
                    <VStack key={eksternDeltakelseId} gap={'space-4'} align={'start'}>
                        <TiltakHeader typeNavn={typeNavn} />
                        <GirIkkeRettTag />
                        <div>
                            <Gjennomføringsnavn
                                navn={tiltaksdata(eksternDeltakelseId, 'gjennomføringsnavn')}
                            />
                            <BehandlingSaksopplysning
                                navn={'Periode'}
                                verdi={
                                    erLukketPeriode(periode) ? formaterPeriode(periode) : 'Ukjent'
                                }
                            />
                            <BehandlingSaksopplysning
                                navn={'Registerkilde'}
                                verdi={kildeTekst[kilde]}
                            />
                            <BehandlingSaksopplysning
                                navn={'Status'}
                                verdi={tiltakDeltakerstatusTekst[deltakelseStatus]}
                            />
                            <BehandlingSaksopplysning
                                navn={'Antall dager i uka'}
                                verdi={antallDagerPerUke?.toString() ?? 'Ukjent'}
                            />
                            <BehandlingSaksopplysning
                                navn={'Deltakelsesprosent'}
                                verdi={prosentTekst(deltakelseProsent)}
                            />
                            {visIder && <TiltakIder eksternDeltakelseId={eksternDeltakelseId} />}
                        </div>
                    </VStack>
                );
            })}
        </VStack>
    );
};

const TiltakListe = ({
    tiltaksdeltakelser,
    historikk,
    tiltaksdata,
    visIder,
}: {
    tiltaksdeltakelser: Tiltaksdeltakelse[];
    historikk: Historikk;
    tiltaksdata: HentTiltaksdataTekst;
    visIder: boolean;
}) => {
    return (
        <VStack gap="space-12">
            {tiltaksdeltakelser.map((tiltak) => {
                const {
                    antallDagerPerUke,
                    deltakelseProsent,
                    deltakelseStatus,
                    periode,
                    typeNavn,
                    kilde,
                    gjennomføringId,
                    gjennomforingsprosent,
                    eksternDeltagelseId,
                    internDeltakelseId,
                } = tiltak;

                return (
                    <VStack key={eksternDeltagelseId} gap={'space-8'} align={'start'}>
                        <TiltakHeader typeNavn={typeNavn} />
                        <TiltakshistorikkForTiltak
                            internDeltakelseId={internDeltakelseId}
                            typeNavn={typeNavn}
                            {...historikk}
                        />
                        <div>
                            <Gjennomføringsnavn
                                navn={tiltaksdata(eksternDeltagelseId, 'gjennomføringsnavn')}
                            />
                            {erLukketPeriode(periode) && (
                                <BehandlingSaksopplysning
                                    navn={'Periode'}
                                    verdi={formaterPeriode(periode)}
                                />
                            )}
                            <BehandlingSaksopplysning
                                navn={'Registerkilde'}
                                verdi={kildeTekst[kilde]}
                            />
                            <BehandlingSaksopplysning navn={'Status'} verdi={deltakelseStatus} />
                            <BehandlingSaksopplysning
                                navn={'Antall dager i uka'}
                                verdi={antallDagerPerUke?.toString() ?? 'Ukjent'}
                            />
                            <BehandlingSaksopplysning
                                navn={'Deltakelsesprosent'}
                                verdi={prosentTekst(deltakelseProsent)}
                            />
                            <BehandlingSaksopplysning
                                navn={'Gjennomføringsprosent'}
                                verdi={prosentTekst(gjennomforingsprosent) ?? 'Ukjent'}
                            />
                            {visIder && (
                                <TiltakIder
                                    eksternDeltakelseId={eksternDeltagelseId}
                                    gjennomføringId={gjennomføringId}
                                    internDeltakelseId={internDeltakelseId}
                                />
                            )}
                        </div>
                    </VStack>
                );
            })}
        </VStack>
    );
};

/**
 * Lange gjennomføringsnavn avkortes, og hele navnet vises i en tooltip ved mouseover.
 */
const Gjennomføringsnavn = ({ navn }: { navn: string }) => {
    const { visning, avkortet } = avkortGjennomføringsnavn(navn);
    const opplysning = <BehandlingSaksopplysning navn={'Gjennomføringsnavn'} verdi={visning} />;

    return avkortet ? (
        <RichTooltip content={navn} holdÅpenVedHover>
            <div>{opplysning}</div>
        </RichTooltip>
    ) : (
        opplysning
    );
};

const TiltakHeader = ({ typeNavn }: { typeNavn: string }) => (
    <Heading size={'xsmall'} level={'4'}>
        {typeNavn}
    </Heading>
);

/**
 * Id-ene til deltakelsen, til feilsøking.
 * Deltakelser som fratar rett har verken gjennomføring eller intern id.
 */
const TiltakIder = ({
    eksternDeltakelseId,
    gjennomføringId,
    internDeltakelseId,
}: {
    eksternDeltakelseId: string;
    gjennomføringId?: string | null;
    internDeltakelseId?: string;
}) => (
    <>
        <BehandlingSaksopplysning brytLangeOrd navn={'Deltakelse-id'} verdi={eksternDeltakelseId} />
        {gjennomføringId !== undefined && (
            <BehandlingSaksopplysning
                brytLangeOrd
                navn={'Gjennomføring-id'}
                verdi={gjennomføringId ?? 'Ukjent'}
            />
        )}
        {internDeltakelseId !== undefined && (
            <BehandlingSaksopplysning brytLangeOrd navn={'Intern id'} verdi={internDeltakelseId} />
        )}
    </>
);
