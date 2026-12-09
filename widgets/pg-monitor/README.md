# Postgres monitor

## Shows

- Rows returned, fetched, inserted, updated and deleted per second, cache hit, WAL and temporary
  files written per second, and sessions waiting (on a lock or on anything else) with the most
  common wait events, over the last 5, 15 or 30 minutes.
- Tiles: transactions per second, rows per second, cache hit, WAL with checkpoints (timed and
  requested), locks not granted and deadlocks, the longest open transaction, replication (replay
  lag in bytes on a primary, delay on a standby), and the size of the connection's database.
- The busiest tables of the connection's database: rows read and written, sequential and index
  scans per second, live rows and the share of dead rows.

Postgres live lists sessions, their statements and who blocks whom, and connections by state.
This widget shows no session and no statement: it shows what the server does with its rows,
cache, WAL, locks and replicas, and which tables carry the load. The two fit side by side.

The charts and the TPS, rows, cache, WAL, lock and transaction tiles are the server's, across all
its databases, and say so. The database size and the table list are the connection's database
only, and say so too.

## Needs

- A Postgres connection in Krust (plugin `postgres`), to Postgres 10 or later.
- WAL bytes need Postgres 14 or later (`pg_stat_wal`); before 14 the tile says so and the rest
  works. Checkpoints come from `pg_stat_checkpointer` on 17 and later, `pg_stat_bgwriter` before.
- To count other users' waiting sessions and open transactions, and their replicas' lag: a login
  with `pg_monitor` or `pg_read_all_stats`, or a superuser. Without it, Postgres hides those
  columns and the tiles count only this login's sessions.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The Postgres connection |
| `every` | 5 | Seconds between polls: 2, 5, 10 or 30 |
| `window` | 900 | Seconds of chart history: 300, 900 or 1800 |
| `maxTables` | 30 | Busiest tables of the connection's database listed at most |

## Reads

Through `krust_plugin__postgres__query`: once, the version and whether the server is a standby
(`server_version_num`, `pg_is_in_recovery()`); then one statement per poll that reads
`version()`, `current_database()`, `pg_stat_database` (summed), `pg_stat_activity` and `pg_locks`
(counts and wait event names only, leaving out its own session with `pg_backend_pid()`),
`pg_stat_wal`, `pg_stat_checkpointer` or `pg_stat_bgwriter`, `pg_stat_replication` with
`pg_current_wal_lsn()` and `pg_wal_lsn_diff()` (or `pg_last_wal_receive_lsn()`,
`pg_last_wal_replay_lsn()` and `pg_last_xact_replay_timestamp()` on a standby), `pg_database_size`
and `pg_stat_user_tables`.
It reads no table data, no statements and no user or client names. Table names show on the board.

## Load

One read-only transaction per poll, every 5 seconds by default. Postgres counts each one as a
rollback; the widget subtracts its own from TPS. Its own reads of the catalog behind the statistics
views are included in rows per second and cache hit: a few hundred rows per poll, which shows on
an idle server. It does not subtract other widgets' or Claude's statements to the same server.

## Tested on

Stand-in only; has not run in Krust yet.
