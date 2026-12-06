# Contributing to Krust (Public Repo)

Thanks for helping improve Krust.

This repository is used for:

- bug reports
- feature requests
- product feedback
- docs and website feedback
- widgets: pull requests to [`widgets/`](widgets/) and [`widget-dev/`](widget-dev/)

This repository is **not** used for application source code pull requests.

## Before opening an issue

1. Search existing issues first.
2. Use the appropriate issue template.
3. Add clear reproduction steps and environment details.

## Bug report checklist

- Krust version
- macOS version
- Kubernetes cluster version
- Steps to reproduce
- Expected vs actual behavior
- Screenshots/logs if available

## Widgets

A widget is a folder under `widgets/`. To ask for one, open a
[widget request](https://github.com/vanchonlee/krust/issues/new?template=widget_request.yml).
To add or change one, open a pull request.

### Before you start

- **The code must be yours to share.** A widget written at work may belong to your
  employer: check before you send it.
- **Sign off every commit** (`git commit -s`). It states that you may contribute the code
  under the [MIT License](widgets/LICENSE), as the
  [Developer Certificate of Origin](https://developercertificate.org/) describes.
- **Build and test on the lab**, not on a real system: [widget-dev](widget-dev/) explains how
  to run it and what widgets have learned the hard way.

### What can be shared, and what cannot

| Part of a widget | In this library? |
|---|---|
| Drawing code: layout, charts, number formats | Yes |
| Reads of standard data: `pg_stat_*`, Redis `INFO`, MongoDB `serverStatus`, node-exporter, kube-state-metrics, common exporters | Yes |
| Values of your cluster: connection names, namespaces, Services, the Prometheus target | Only as parameters in `widget.json`, with the lab's values as defaults |
| Queries about your business: internal metric names, tables, collections, key patterns, service names, SLO thresholds | No. Keep that widget in your team's own private library, or make what is general a parameter |
| Comments and strings with internal hostnames, IP addresses, cluster or team names, ticket IDs | No |
| Screenshots, or data files, from a real system | No. Take the screenshot on the lab, or on the widget's sample-data demo |
| The history of your own repository | No. Copy the folder; do not bring its commits |
| Passwords and tokens | Never. Krust keeps connections in the Keychain; a widget never needs one |

Before you push, run the checks with a list of words that only your company uses (its
domains, system and team names), one per line, in a file you keep outside this repository:

```bash
node widget-dev/check.mjs --deny ~/my-deny-words.txt
```

### A pull request

1. Add or change `widgets/<name>/`: `index.html`, `widget.json`, `README.md` and
   `screenshot.png`. [widget-dev](widget-dev/) describes each file.
2. Record the version: `node widget-dev/bump.mjs <name> --by <your GitHub handle> --note "<what changed>"`.
   A change to the page or to `widget.json` is a new version; a change to `README.md` or
   the screenshot alone is not.
3. For a new widget, add its line to [`.github/CODEOWNERS`](.github/CODEOWNERS) and to the
   table in [widgets/README.md](widgets/README.md).
4. Run `node widget-dev/check.mjs` and fix what it reports.
5. Open the pull request and fill in its checklist.

Every pull request is read by a person before it is merged: a widget runs in other people's
Krust and reads their clusters. When it is merged, the version is tagged `<name>/v<version>`
and cannot change again.

## Security reports

Please do not post security vulnerabilities publicly.
Email: **security@krust.io**
