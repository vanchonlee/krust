<!-- For a widget. For anything else, delete this and describe the change. -->

## Widget

- Name: `widgets/<name>/`
- New widget, or what changed:

## Checklist

- [ ] The code is mine to share under the MIT License, and every commit is signed off (`git commit -s`)
- [ ] No value of a real system: connection names, namespaces, hostnames, IP addresses, internal metric, table or key names
- [ ] `screenshot.png` was taken on the lab
- [ ] `widget.json` lists every parameter and everything the page reads
- [ ] `README.md` states the load the widget puts on a server at its default refresh
- [ ] Refresh intervals are seconds to minutes, not faster
- [ ] `node widget-dev/check.mjs` passes
- [ ] Version recorded with `node widget-dev/bump.mjs` (not needed for a change to `README.md` or the screenshot alone)

## Tested on

<!-- Krust version, and the server versions: Postgres 17, Redis 8, MongoDB 8.0 mongod, kube-prometheus-stack 65… -->
