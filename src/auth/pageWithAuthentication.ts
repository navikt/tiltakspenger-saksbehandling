import {
    GetServerSidePropsContext,
    GetServerSideProps,
    NextApiRequest,
    NextApiResponse,
} from 'next';
import { logger } from '@navikt/next-logger';
import { IncomingMessage } from 'node:http';
import { validerToken } from '~/auth/tokens';
import { fetchSaksbehandler } from '~/utils/fetch/fetch-server';
import { JULEEFFEKTER_COOKIE_NAME, juleeffekterErPå } from '~/lib/interndekoratør/jul/juletid';
import { Feilinfo, httpStatusForFeil, lagFeilinfo } from '~/lib/_felles/feilside/feilinfo';
import { hentTraceId } from '~/utils/tracing';

const LOGIN_API_URL = `${process.env.WONDERWALL_ORIGIN || ''}/oauth2/login`;

/**
 * Inspirert av løsningen til sykepenger: https://github.com/navikt/sykmeldinger/pull/548/files
 */

const defaultProps = {
    deployEnv: process.env.NAIS_CLUSTER_NAME ?? null,
    gosysUrl: process.env.GOSYS_URL ?? null,
    modiaPersonoversiktUrl: process.env.MODIA_PERSONOVERSIKT_URL ?? null,
};

const defaultGetServerSideProps: GetServerSideProps = async () => ({ props: {} });

type ApiHandler = (req: NextApiRequest, res: NextApiResponse) => Promise<unknown> | unknown;

/**
 * Brukes for å autentisere Next.JS pages. Forutsetter at applikasjonen ligger bak
 * Wonderwall (https://doc.nais.io/security/auth/idporten/sidecar/). Vil automatisk omdirigere til innlogging dersom
 * Wonderwall-cookie mangler.
 */

export const pageWithAuthentication = (
    getServerSideProps: GetServerSideProps = defaultGetServerSideProps,
) => {
    return async (context: GetServerSidePropsContext) => {
        const token = await validerToken(context.req);

        if (!token) {
            return {
                redirect: {
                    destination: `${LOGIN_API_URL}?redirect=${context.resolvedUrl}`,
                    permanent: false,
                },
            };
        }

        const [saksbehandler, serverSidePropsResult] = await Promise.all([
            // TODO: vi kan få data for innlogget saksbehandler fra obo-tokenet, så trenger egentlig ikke dette kallet
            fetchSaksbehandler(context.req).catch((e) => {
                logger.error(`Feil under henting av saksbehandler - ${e}`);
                return null;
            }),
            getServerSideProps(context).catch((e) => tilFeilsideProps(e, context)),
        ]);

        return {
            ...serverSidePropsResult,
            props: {
                ...defaultProps,
                ...(serverSidePropsResult && 'props' in serverSidePropsResult
                    ? serverSidePropsResult.props
                    : {}),
                saksbehandler,
                juleeffekter: juleeffekterErPå(context.req.cookies[JULEEFFEKTER_COOKIE_NAME]),
            },
        };
    };
};

/**
 * Klientnavigering henter props via /_next/data. Next prøver slike kall på nytt ved 5xx og laster
 * deretter hele siden på nytt, så der svarer vi 200 og lar feilsiden vises fra props i stedet.
 */
const erDataRequest = (req: IncomingMessage) =>
    req.headers['x-nextjs-data'] === '1' || (req.url?.startsWith('/_next/data/') ?? false);

/**
 * Feil under henting av data til en side (tidsavbrudd, nettverksfeil, manglende tilgang, 5xx o.l.)
 * vises som en feilside med en kort forklaring og teknisk informasjon, både ved første innlasting
 * og ved klientnavigering.
 */
const tilFeilsideProps = (
    error: unknown,
    context: GetServerSidePropsContext,
): { props: { feil: Feilinfo } } => {
    const feil = lagFeilinfo(error, { side: context.resolvedUrl, traceId: hentTraceId() });
    const status = httpStatusForFeil(feil);

    if (!erDataRequest(context.req)) {
        context.res.statusCode = status;
    }

    const loggmelding = `Kunne ikke laste siden ${context.resolvedUrl} (${feil.kategori}), viser feilside med status ${status}`;
    if (status >= 500) {
        logger.error({ err: error }, loggmelding);
    } else {
        logger.warn({ err: error }, loggmelding);
    }

    return { props: { feil } };
};

/**
 * Brukes for å autentisere api requests. Forutsetter at applikasjonen ligger bak
 * Wonderwall (https://doc.nais.io/security/auth/idporten/sidecar/).
 */
export const withAuthenticatedApi = (handler: ApiHandler): ApiHandler => {
    return async function withBearerTokenHandler(req, res, ...rest) {
        const token = await validerToken(req);
        if (!token) {
            res.status(401).json({ message: 'Ingen tilgang' });
            return;
        }

        return handler(req, res, ...rest);
    };
};
