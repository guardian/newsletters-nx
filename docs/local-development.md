# Local development

## Prerequisites

- [Node](https://nodejs.org/) and [pnpm](https://pnpm.io/) — versions are pinned in [`.nvmrc`](../.nvmrc) and the `packageManager` field in [`package.json`](../package.json)
- [dev-nginx](https://github.com/guardian/dev-nginx), for the local HTTPS domain
- [Janus](https://janus.gutools.co.uk/) credentials, if you want to use a real S3 bucket or integrate with the permissions tool.

## Setup

```bash
pnpm install
./scripts/setup.sh
pnpm run dev
```

Run these from the **workspace root**, not from a package directory such as
`apps/newsletters-api/`.

[`scripts/setup.sh`](../scripts/setup.sh) creates `apps/newsletters-api/.env.local`
from the example file and registers the domain with `dev-nginx`.

Out of the box you get in-memory storage, a fake developer profile and no
outbound email, so no AWS credentials are needed.

The UI is at https://newsletters-tool.local.dev-gutools.co.uk/ and the API at
http://localhost:3000/.

## Configuration

Every variable is documented inline in
[`env.local.example.txt`](../apps/newsletters-api/env.local.example.txt) — that
file is the reference. Two things it doesn't tell you:

- `NEWSLETTERS_UI_SERVE`, `NEWSLETTERS_API_READ` and `NEWSLETTERS_API_READ_WRITE`
  control which routes are registered. Each **defaults to enabled when unset and
  `NODE_ENV !== 'production'`**, which is why they're absent from the example
  file. See [`apiDeploymentSettings.ts`](../apps/newsletters-api/src/apiDeploymentSettings.ts).
- To test different permissions, set `LOCAL_USER_PROFILE_EMAIL` to a matching
  key in `USER_PERMISSIONS`. Each user must have both boolean fields,
  `editEverything` and `useJsonEditor`. Unlisted or invalid users have no
  editing permissions. Replace any numeric access levels in an existing
  `.env.local` with permission objects, as shown in the example file.

For migration, the old levels map to:

| Old level | `editEverything` | `useJsonEditor` |
| --------- | ---------------- | --------------- |
| 0         | `true`           | `true`          |
| 1         | `true`           | `false`         |
| 3         | `false`          | `false`         |

⚠️ Never point a local instance at the PROD bucket, and don't commit real bucket
names. `.env.local` is gitignored.

## Using a real S3 bucket

> [!NOTE]
> You'll need following [janus](https://janus.gutools.co.uk/) credentials:
>
> **Frontend** > **Run newsletters tool locally**

`pnpm run dev:s3` starts the app with `USE_IN_MEMORY_STORAGE=false`. You'll also
need the S3 variables set in `.env.local`:

```
# The AWS profile with access to the bucket
# Use 'frontend' for the standard DEV bucket.
AWS_PROFILE=<aws-profile-with-bucket-access>
# Either use a custom bucket in developerPlayground
# or use the dev bucket in frontend. Get the name for this bucket from the /DEV/newsletters/newsletters-api/s3BucketName' SSM parameter.
NEWSLETTER_BUCKET_NAME=<bucket-to-use>
```

Locally `STAGE=DEV`, which is what causes anything you write via `pnpm run
dev:s3` to land in AWS tagged as `DEV`. See
[Infrastructure](./infrastructure.md#stages-and-domains) for what `DEV`
artifacts exist and why they aren't managed by CDK.

## Using the permissions tool

> [!NOTE]
> You'll need following [janus](https://janus.gutools.co.uk/) credentials:
>
> - Permissions App: **Workflow** > **Run Permissions App locally**
> - Newsletters Tool: **Frontend** > **Run newsletters tool locally**

The newsletters tool can be configured to manage authorisation against a local instance of the [permissions tool](https://github.com/guardian/permissions).

To configure this, update your `apps/newsletters-api/.env.local` file:

```
# Disable local permissions
USE_LOCAL_USER_PERMISSIONS=false
# Choose which user to authorize as
LOCAL_USER_PROFILE_EMAIL=<your_guardian_email>
```

This will cause the newsletters tool to load permissions from the `arn:aws:s3:::permissions-cache/LOCAL/permissions.json` s3 object.

> [!NOTE]
> Although the permissions app has only 2 stages (CODE + PROD), it has 3 caches, LOCAL, CODE and PROD

The `LOCAL/permissions.json` permissions cache is only updated when changes are made on a **local** instance of the permissions tool, even though the underlying data is shared with the **CODE** instance of the tool.

## Using email-rendering

The layout preview and template list are served by the [email-rendering](https://github.com/guardian/email-rendering) API, which requires an API key (sent as the `x-gu-api-key` header). The key is loaded from AWS Secrets Manager each time a request is made, so the requests fail with an error if the secret cannot be read.

> [!NOTE]
> You'll need the following [janus](https://janus.gutools.co.uk/) credentials: **Frontend** > **Run newsletters tool locally**. It grants read access to the `CODE/newsletters/email-rendering/api-keys/internal` secret.

When `STAGE=DEV`, the `CODE` secret is used. Deployed instances use the secret for their own stage (`CODE` or `PROD`): `<STAGE>/newsletters/email-rendering/api-keys/internal`.

To use a local instance of email-rendering on port 3010 instead, set the following in `apps/newsletters-api/.env.local`. No API key is loaded or sent in this case.

```
USE_LOCAL_EMAIL_RENDERING=true
```

## Testing

See [Testing](./testing.md) for the testing strategy, command matrix, and CI expectations.
