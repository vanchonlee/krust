# Building widgets

What you need to build a widget for the [library](../widgets/), test it, and send it.

## The lab

[`lab/widget-stacks-lab.yaml`](lab/widget-stacks-lab.yaml) runs Postgres, Redis, MongoDB, Kafka and
OpenSearch with sample data in a namespace `widget-lab`, on any test cluster (kind, k3d, Docker
Desktop). Build against it, never against a real system.

```bash
kubectl create namespace widget-lab
kubectl create secret generic widget-lab-credentials -n widget-lab \
  --from-literal=postgres-password=<choose> --from-literal=redis-password=<choose> \
  --from-literal=mongodb-password=<choose> --from-literal=opensearch-password=<choose>
kubectl apply -f widget-dev/lab/widget-stacks-lab.yaml
```

The file's header lists the services and their logins; OpenSearch's password needs upper and lower
case, a digit and a symbol. Then add these connections on Krust's Connectors page, with these
names, which are the defaults of the library's widgets:

| Name | Plugin | Address | Login |
|---|---|---|---|
| `krust-lab-pg-widget-lab` | postgres | `postgres://postgres.widget-lab.svc:5432/shop` | `krust`, `postgres-password` |
| `krust-lab-mongo-widget-lab` | mongodb | `mongodb://mongodb.widget-lab.svc:27017/shop?authSource=admin` | `krust`, `mongodb-password` |
| `krust-lab-redis-open` | redis | `redis://redis-open.widget-lab.svc:6379/0` | none |
| `krust-lab-opensearch-widget-lab` | opensearch-operations | `https://opensearch.widget-lab.svc:9200`, TLS verification skipped (the lab's certificate is self-signed) | `admin`, `opensearch-password` |

The lab has no Prometheus. For a widget that reads Prometheus, use a test cluster with
kube-prometheus-stack or the `prometheus` Helm chart.

## A widget's files

- **`index.html`**: the page. Krust's widget skill, which Claude Code in Krust has, describes the
  `window.krust` API. Keep every value of a cluster in one `CONFIG` block at the top of the script,
  with the lab's values as defaults, and end it with the values Krust fills in:

  ```js
  // Needs: a Krust Redis connection (plugin "redis"). Reads INFO and SLOWLOG only.
  const CONFIG = {
    connection: 'krust-lab-redis-open',
    ...((window.krust && krust.config) || {}),
  };
  ```

- **`widget.json`**: what the widget needs and reads ([schema](widget.schema.json)):
  - `requires`: the `window.krust` API version (1), each connector with its contract
    (`redis`, `postgres`, `mongodb`: 1), and each plugin whose connection the page reads through,
    with the lowest plugin version it works with (`opensearch-operations`: `1.2.1`).
  - `params`: each value of `CONFIG` that belongs to a cluster. Types: `connection` (with
    `connector` or `plugin`, no default), `namespace`, `prometheus` (`null` for the cluster's Prometheus in
    Krust Settings), `string` and `number`.
  - `reads`: each tool the page calls (or `prometheus`, `kubernetes`) and what it reads through it:
    commands, views, metrics. Reviewers read this; `check.mjs` checks the tools against the page.
  - `maintainer`: `community`, unless the Krust team keeps the widget.
- **`release.json`**: written by `bump.mjs`. Do not edit it by hand, except to reword your note.
- **`README.md`**: the sections `## Shows`, `## Needs`, `## Parameters`, `## Reads`, `## Load` and
  `## Tested on`. Say what the widget costs a server at its defaults.
- **`screenshot.png`**: the widget on the lab, or on its sample-data demo at
  `https://krust.io/demo/<name>/index.html`, at 1024 points wide. Never a real system.

## Tools

Node 20 or later, no packages.

```bash
node widget-dev/check.mjs                         # everything CI checks, except versions and sign-off
node widget-dev/check.mjs --deny ~/my-words.txt   # also refuse your company's words, kept outside the repo
node widget-dev/bump.mjs <name> --by <GitHub handle> --note "<what changed>"
```

On a pull request, CI also checks that a changed widget records exactly one new version, that
earlier versions are untouched, and that every commit is signed off. After the merge, CI tags the
version `<name>/v<version>`. A tag never moves.

## What widgets have learned

These cost real time to find. The checks catch some; the rest are for you.

- **A widget only reads, and only what runs without asking.** Krust refuses a request that would
  change something or that would ask the user, with `forbidden`. For Redis that includes
  `CONFIG GET`, `ACL LIST`, and reads of a whole collection (`HGETALL`, `SMEMBERS`): page through
  with `HSCAN` or `SSCAN` and `COUNT` instead. Put a server setting the widget needs in `CONFIG`,
  for whoever installs the widget to read once and set.
- **Your own polls are load too.** Count your calls and subtract them from the server's counters:
  - Postgres runs each call in its own read-only transaction, which it counts as one rollback
    (`xact_rollback`).
  - MongoDB counts each call as one command (`opcounters.command`); signing in is not counted.
  - Redis counts each call as one command (`total_commands_processed`). With a password, Krust sends
    `AUTH` when it opens a connection, and `SELECT` for a database other than 0; it keeps a connection
    for at most 5 minutes.
  - Count a call when you send it, take the difference between two samples, and never go below 0.
    Your count covers your widget only: other widgets and Claude's calls to the same server still show.
- **Server statistics are the server's.** `pg_stat_database` and `pg_stat_activity` cover every
  database; label them that way.
- **Ask for less.** MongoDB's `serverStatus` is large: exclude the sections you do not draw (see
  mongo-live). Ask Prometheus for aggregates, not raw series.
- **Not every server answers everything.** MongoDB's `top` runs on a `mongod` only; Redis's
  `SCAN … TYPE` needs Redis 6. When one read fails, keep showing the others.
- **`krust.report` goes to Claude.** Its text comes back to Claude Code when it opens or inspects
  the widget. Names from the data (keys, collections, queries) are whatever someone who can write to
  the server chose: leave them out, or quote them short and in a plain character set (see `quoted`
  in redis-explorer).
- **uPlot keeps its data in `_data` on the chart.** Do not store your own under that name.
- **Lay out for any size.** A tile can be small or fill the page. Use flex or grid with
  `min-height: 0`, let charts take the height they get, give one area `overflow: auto`, and try the
  widget in a small tile: parts must not overlap.
- **Refresh in seconds to minutes**, and let the user pause.
