# Postgres live

## Shows

- Transactions per second (commits and rollbacks) over the last 2, 5 or 15 minutes, with the peak.
- Connections by state (active, idle, idle in transaction, background) against `max_connections`.
- Sessions that are running a query or holding a transaction open: how long, what they wait on, who
  blocks them, and the full statement on click.

Every number is the server's, across all its databases, not only the database the connection names.

## Needs

- A Postgres connection in Krust (plugin `postgres`).
- To see other users' statements: a login with `pg_read_all_stats` or a superuser. Without it,
  Postgres hides their statements and their state, so those sessions are not listed and not
  counted as active; the board says how many it cannot see.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The Postgres connection |
| `slow` | 5 | Seconds after which a duration turns amber |
| `verySlow` | 30 | Seconds after which it turns red |

## Reads

One statement, through `krust_plugin__postgres__query`: `pg_stat_activity` (counts over every
session, and a list of at most 50, with `pg_blocking_pids`), `pg_stat_database`,
`current_database()`, `pg_backend_pid()` to leave out its own session, and five settings with
`current_setting`: `server_version`, `server_version_num`, `max_connections`,
`superuser_reserved_connections` and, from Postgres 16, `reserved_connections`. The statements of
other sessions can hold literal values, so whoever sees the board sees them too.

## Load

One read-only transaction per poll, every 5 seconds by default (2 to 10 in the page). Postgres
counts each one as a rollback; the widget subtracts its own from the chart. It does not subtract
other widgets' or Claude's statements to the same server.

## Tested on

Postgres 17 on the test lab, Krust 2.0.0.
