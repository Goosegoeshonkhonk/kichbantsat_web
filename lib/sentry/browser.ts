let sentryClient: Promise<typeof import("@sentry/nextjs")> | undefined;

function loadSentryClient() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return undefined;

  sentryClient ??= import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      dsn,
      tracesSampleRate: 0,
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
        stackFrameVariables: false,
      },
    });
    return Sentry;
  });

  return sentryClient;
}

export function initializeSentryClient() {
  void loadSentryClient()?.catch(() => {
    sentryClient = undefined;
  });
}

export function captureSentryException(error: unknown) {
  const client = loadSentryClient();
  if (client) {
    void client.then((Sentry) => Sentry.captureException(error)).catch(() => {
      sentryClient = undefined;
    });
  }
}
