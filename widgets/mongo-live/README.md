# MongoDB live

## Shows

- Operations per second by type (query, getmore, insert, update, delete, command) and their
  latency, over the last 2, 5 or 15 minutes.
- Every collection: documents and how they change, data size, average document, indexes, and its
  reads, writes and latency per second.

## Needs

- A MongoDB connection in Krust (plugin `mongodb`).
- A login that may run `serverStatus`, `top` and `$collStats`, such as one with `clusterMonitor`.
- Operations per collection come from `top`, which only a `mongod` answers. Through a `mongos`,
  those columns stay empty and the rest works.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The MongoDB connection |
| `collEvery` | 30 | Seconds between collection counts |
| `maxCollections` | 100 | Collections measured at most |

## Reads

Through `krust_plugin__mongodb__command`: `serverStatus` without its large sections (WiredTiger,
metrics, locks and others), `top`, `listDatabases` and `listCollections` (names only), and one
`aggregate` with `$collStats` per collection. It reads no documents.

## Load

- Every 5 seconds by default (2 to 10 in the page): `serverStatus` and `top`.
- Every `collEvery` seconds: `listDatabases`, one `listCollections` per database, and one
  `$collStats` per collection, six at a time, up to `maxCollections`. With 100 collections and
  the defaults, that is about 3 commands a second.

MongoDB counts each call in `opcounters.command`; the widget subtracts its own. Signing in is not
counted.

## Tested on

MongoDB 8.0, a single `mongod`, on the test lab, Krust 2.0.0. Reading through a `mongos` (no `top`)
has been tried against a stand-in for Krust only.
