import { JsonError } from './fetch';

const feilmeldinger: Record<string, string> = {
    fant_ikke_fnr: 'Fant ikke fødselsnummeret',
    ugyldig_fnr: 'Fødselsnummeret er ugyldig',
    fnr_parsing_feil: 'Teknisk feil: Kunne ikke hente fødselsnummer fra forespørselen',
    fant_ikke_sak: 'Fant ikke saken',
    fant_ikke_meldekort: 'Fant ikke meldekortet',
    må_være_beslutter_eller_saksbehandler:
        'Ingen tilgang. Har ikke påkrevd rolle for å kunne gjennomføre handlingen',
    må_ha_beslutter_rolle:
        'Ingen tilgang. Må ha beslutter-rolle for å kunne gjennomføre handlingen',
    for_mange_dager_utfylt: 'Det er fylt ut flere dager enn tillatt på dette meldekortet',
    kan_ikke_distribuere_vedtaksbrev_uten_journalføring:
        'Vedtaksbrevet kan ikke sendes til bruker når det ikke skal journalføres',
    støtter_ikke_delvis_innvilgelse_eller_avslag:
        'Vi støtter ikke å opprette en behandling som vil føre til delvis innvilgelse eller avslag',
    beslutter_og_saksbehandler_kan_ikke_være_lik:
        'Beslutter kan ikke være den samme som saksbehandler',
    støtter_ikke_barnetillegg: 'Vi støtter ikke søknader om barnetillegg',
    ugyldig_barnetillegg:
        'Barnetillegget er ugyldig. Sjekk at valgte perioder er innenfor innvilgelsesperioden og perioden barnet har rett til barnetillegg, og at opplysningene om barna er gyldige.',
    fant_ikke_tiltak: 'Fant ikke tiltaket bruker har søkt på',
    saksopplysningsperiode_må_være_lik:
        'Perioden til saksopplysningen er forskjellig fra vurderingsperioden',
    server_feil: 'Noe gikk galt på serversiden',
    tidsavbrudd: 'Serveren brukte for lang tid på å svare. Vent litt og prøv igjen.',
    nettverksfeil: 'Fikk ikke kontakt med serveren. Vent litt og prøv igjen.',
    innlogging_feilet:
        'Klarte ikke å bekrefte innloggingen din. Last siden på nytt for å logge inn igjen.',
    ikke_tilgang: 'Bruker har ikke tilgang',
    ugyldig_request: 'Noe gikk galt under prosessering av data på server siden.',
    ikke_funnet: 'Finner ikke resursen handlingen ber om',
    ikke_implementert: 'Vi mangler en implementasjon for å gjennomføre denne handlingen',
    kan_ikke_stanse_utbetalt_dag: 'Kan ikke stanse utbetalt dag',
    meldeperioden_er_utdatert: 'Meldeperioden er utdatert',
    ugyldig_status_for_legg_tilbake:
        'Behandlingen har endret status etter at siden ble lastet. Last siden på nytt og prøv igjen.',
    pdf_krever_fagrolle: 'Brev i PDF kan ikke sladdes og krever fagrolle',
    forvaltningsmelding_allerede_sendt:
        'Det er allerede sendt en forvaltningsmelding for denne klagebehandlingen',
    forvaltningsmelding_mangler_tekst:
        'Forvaltningsmeldingen må ha minst ett avsnitt, og tittel og tekst kan ikke være tomme',
    innvilgelsen_passer_ikke_med_tiltaksdeltakelsene:
        'Innvilgelsen passer ikke med tiltaksdeltakelsene i saksopplysningene. Tiltaksdeltakelsen kan ha blitt endret, se tiltakshistorikken og rett innvilgelsesperiodene.',
} as const;

export const finnFetchFeilmelding = (error?: JsonError): string => {
    return error ? (feilmeldinger[error.kode] ?? error.melding) : feilmeldinger.server_feil;
};
