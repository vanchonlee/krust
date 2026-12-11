# ClickHouse monitor

## Shows

- Queries per second (select, insert, failed) and rows per second (inserted, selected), running
  queries with background merges, and the memory the server tracks, over the last 5, 15 or 30
  minutes.
- Tiles: queries per second, failed queries per second, running queries and the longest one,
  inserted rows per second, memory tracked, merges running, the most parts in one partition, replica
  delay, read-only replicas, and delayed and rejected inserts.
- The most parts in one partition is amber from the server's `parts_to_delay_insert` and red from
  its `parts_to_throw_insert`, which the widget reads once when it starts. If it cannot read them it
  uses 1000 and 3000, and says "assumed". The number covers every table of the server, system log
  tables included, and a table can set its own thresholds.
- The longest running query comes from the process list, which is read every 6th poll: the tile
  says how old it is, and colours itself only while it is at most one such period old.
- The largest tables outside the system databases: parts, rows and size on disk.

The queries per second leave out this widget's own statements: each one is a query, a SELECT. The
failed queries per second leave out its own statements that failed. The widget shows no query text
and no user name. Table names show on the board.

After a pause, or after the page was hidden for more than 3 poll intervals, the rates start again:
the charts show a gap, not a line across it. A server restart does the same.

## Needs

- A ClickHouse connection in Krust (plugin `clickhouse`) whose address is the server's HTTP
  interface: port 8123, or 8443 with TLS. Its user can read the `system` tables.
- Krust sends every statement read-only: with `readonly = 1` set for it, or as the read-only user
  the server already holds. A user whose profile sets `readonly = 1` is still the better one to
  give the connection.
- A user that may not read `system.processes`, `system.parts` or `system.merge_tree_settings` still
  gets the rest: the part the server refuses says so, and is not asked again until the page is
  reopened.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The ClickHouse connection |
| `every` | 5 | Seconds between polls: 2, 5, 10 or 30 |
| `window` | 900 | Seconds of chart history: 300, 900 or 1800 |
| `maxTables` | 30 | Largest tables listed at most |

## Reads

Through `krust_plugin__clickhouse__query`, only SELECT statements:

- Once: `version()`, and `parts_to_delay_insert` and `parts_to_throw_insert` from
  `system.merge_tree_settings`.
- Every poll, in one statement: `system.events` (Query, SelectQuery, InsertQuery, FailedQuery,
  InsertedRows, InsertedBytes, SelectedRows, MergedRows, DelayedInserts, RejectedInserts),
  `system.metrics` (Query, TCPConnection, HTTPConnection, Merge, PartMutation, ReplicatedChecks,
  MemoryTracking, ReadonlyReplica, DelayedInserts) and `system.asynchronous_metrics` (Uptime,
  MaxPartCountForPartition, ReplicasMaxAbsoluteDelay, ReplicasMaxQueueSize).
- On the first poll and every 6th after it: `system.parts` (active parts, summed per table) and
  `system.processes` (a count and the longest elapsed time).

It reads no table data, no query text and no user names.

## Load

At the start, two statements, once. Per poll, one statement of up to 23 rows (the server leaves out
an event counter that is still 0). On the first poll and every 6th after it, two more. Every 5
seconds by default. A page that is hidden does not poll, and polls once when it is shown again.

ClickHouse counts each statement as a query. The widget subtracts its own statements from queries
per second, select per second and running queries, and its own failed statements from failed per
second. It does not subtract other widgets' or Claude's statements to the same server, or the one
question Krust itself asks the server every few minutes. The TCP and HTTP connection counts include
Krust's own. A statement the server refuses is not sent again until the page is reopened. The
answers stay well under the 1000 rows and 256 KiB the tool returns.

## Tested on

ClickHouse 25.8 (one server, no replicas) on the test lab, through Krust's ClickHouse connector and
its approval policy, from a browser page outside the Krust app: every statement, an idle server,
and inserts, reads, failing and slow queries. It has not run inside the Krust app yet, and not on a
cluster with replicas.

On a stand-in for Krust only: a counter that first appears after the page opened, a user that may
not read the process list, one that may not read the part settings, a server that does not answer,
a page hidden for a while, and tiles from 380 by 180 to a full page.
