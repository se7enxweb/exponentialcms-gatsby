# 10: Rebuild on a webhook

**Shows:** a small receiver that verifies Exponential's signed webhooks (`@exponentialcms/client`) and starts a
build, so the static site follows the content.

```bash
npm run build && npm run examples -- 10
```

Never point the webhook straight at an unsigned build hook: anybody who learns the URL could start builds. Put a
receiver like this one in between (a serverless function, a small server), and set the end point up on the CMS:

```bash
./console exp:graphql:webhooks --add=gatsby --url=https://hooks.example.com/exponential \
    --events=publish,update,move,hide,reveal,trash,delete --apply
```

See [docs/rebuilds-with-webhooks.md](../../docs/rebuilds-with-webhooks.md).
