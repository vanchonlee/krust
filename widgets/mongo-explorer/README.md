# MongoDB explorer

## Shows

- The server's databases and their collections and views. Filter them by name; show `admin`,
  `config`, `local` and `system.*` on request.
- **Documents**: find with a filter, a projection and a sort, written as JSON or as in the mongo
  shell: `{ status: 'paid', createdAt: { $gte: ISODate('2026-12-01') } }`. 20 to 100 documents a
  page, as a table (click a column to sort by it) or as JSON. Click a row for the whole document;
  press count for the number that match.
- **Schema**: the fields of a sample of documents, the ones that match the filter: nested fields
  and fields in arrays too, their types, how many documents have them, and their most common values
  or their range.
- **Indexes**: each index's keys, whether it is unique, sparse, TTL or partial, its size, and how
  many operations used it (`$indexStats`). An index that no operation used is marked.
- **Explain**: the plan for the Documents query: which index, or a scan of the whole collection.
  With statistics: the keys and documents examined, and the time.
- **Aggregate**: run a pipeline you type on the open collection.

Nothing refreshes by itself.

## Needs

- A MongoDB connection in Krust (plugin `mongodb`).
- MongoDB has no read-only session: what a connection can change is up to its user's roles. A user
  with `read` (or `readAnyDatabase`) and `clusterMonitor` cannot write.
- The widget sends only commands Krust runs without asking. Krust refuses the rest from a widget,
  such as `$out`, `$merge` and server-side JavaScript (`$where`, `$function`), and the widget says why.
- Without the right to list databases, the widget shows the connection's database, or the one in
  parameter `database`.
- `$indexStats` needs the `indexStats` privilege, which `clusterMonitor` has. Without it, the
  Indexes tab shows the indexes without their use.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The MongoDB connection |
| `database` | empty | The database opened first; empty for the database in the connection's URL |
| `pageSize` | `20` | Documents per page: 20, 50 or 100 |
| `sampleSize` | `100` | Documents the Schema tab samples with `$sample`, at most 1000 |

Krust passes at most 1000 documents and about 256 KiB of them. A page of large documents can come
back short: the widget then says so, and a projection or a smaller page fixes it. A string over
64 KiB comes cut, and the widget shows its size.

## Reads

Through `krust_plugin__mongodb__command`:

- `buildInfo`; `listDatabases` (names only, of the databases the user may read); `listCollections`
  (names and types); `listIndexes`.
- `find` with your filter, projection, sort, skip and limit; `count` when you press count.
- `aggregate` with `$collStats` (storage statistics), `$indexStats`, and `$sample` for the Schema tab.
- `explain` of the find: `queryPlanner`, or `executionStats` when you ask for statistics.
- Any pipeline you type in the Aggregate tab, except one with `$out` or `$merge`.

It reads the documents of any collection the connection's user may read, which can hold personal
data: whoever sees the board sees them.

## Load

- Opening the widget: `buildInfo`, `listDatabases`, and `listCollections` of one database. Opening a
  collection: one `$collStats` and one page of `find`. Opening another database in the list: one
  `listCollections`.
- Schema, Indexes, Explain, count and Aggregate send their commands when you open the tab or press
  the button.
- Your filter and sort run as you wrote them. Without an index for them, one page can mean a scan of
  the whole collection, which Krust stops after 20 seconds; Explain shows which. "Run with
  statistics" runs the query. A `$sample` of more than 5% of a collection reads and sorts all of it.
- Each command counts as one command in `serverStatus` `opcounters`.

## Tested on

Tried against a stand-in for Krust only: every tab, filters in JSON and in shell syntax (`ISODate`,
`/regex/i`), a sort on two keys, a projection, paging, a view, an answer cut at 256 KiB, a refused
`$where` and `$out`, and syntax errors. It has not run in Krust yet. To try it on the test lab
(MongoDB 8.0, database `shop` with `orders` and `products`), see [widget-dev](../../widget-dev/).
