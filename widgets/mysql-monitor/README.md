# MySQL monitor

## Shows

- Statements per second by kind (select, insert, update, delete), InnoDB rows read, inserted,
  updated and deleted per second, threads connected and running, and the buffer pool hit rate,
  over the last 5, 15 or 30 minutes.
- Tiles: queries per second, connections (connected of `max_connections`, running, peak, aborted),
  buffer pool hit, row lock waits now, slow queries, the longest running statement, the oldest open
  transaction, and network bytes per second.
- Charts open empty ("collecting…") until there are two samples. After the page was hidden or
  paused for more than 3 polls, rates start again and the charts show a gap.
- The largest tables of the server: rows (an estimate), and data plus index size.

It shows no statement text and no user or host name: sessions and transactions are counts and
ages only. The charts and tiles are the server's, across all its schemas. The table list covers
every schema except `mysql`, `sys`, `information_schema` and `performance_schema`.

## Needs

- A MySQL connection in Krust (plugin `mysql`), to MySQL or MariaDB. The same statements run on
  both; the title line says which one answered.
- To count other users' sessions and statements: a login with the `PROCESS` privilege. Without it
  the server shows the login only its own sessions, and the connections tile says that sessions of
  other users are hidden.
- To read open transactions: the `PROCESS` privilege as well. Without it the server refuses
  `information_schema.innodb_trx`. The page then asks again without that table, keeps doing so until
  it is reopened, and the oldest transaction tile says "needs PROCESS" (for any other
  error, the tile's title holds the server's message). The rest of the page works.
  The counters in `SHOW GLOBAL STATUS` need no privilege.
- To read table sizes the login needs some privilege on a table; `information_schema.tables` lists
  only the tables the login can see. MySQL 8 keeps the sizes and row counts it measured for up to
  `information_schema_stats_expiry` seconds (24 hours by default), so the list can be that old
  however often the widget reads it.
- The page fills in the connection's name from its parameters. The default is the lab's
  `krust-lab-mysql-widget-lab`.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The MySQL connection |
| `every` | 5 | Seconds between polls: 2, 5, 10 or 30 |
| `window` | 900 | Seconds of chart history: 300, 900 or 1800 |
| `maxTables` | 30 | Largest tables listed at most |

## Reads

Through `krust_plugin__mysql__query`, one statement per call, all read-only:

- every poll, `SHOW GLOBAL STATUS` for 22 counters (`Uptime`, `Questions`, the `Com_` counts,
  `Threads_`, `Innodb_buffer_pool_`, `Innodb_row_lock_`, `Innodb_rows_`, `Bytes_`, and a few more;
  the exact list is in `widget.json`);
- every poll, one `SELECT` over one scan of `information_schema.processlist` and over
  `information_schema.innodb_trx` (counts and ages, leaving out its own session with
  `CONNECTION_ID()`), `@@max_connections`, `@@read_only` and the server's clock. A running statement
  is one whose `COMMAND` is `Query` or `Execute` and whose `USER` is not `system user` or
  `event_scheduler`; the page filters on those two columns and returns neither. Without the `PROCESS`
  privilege the same statement is asked again without `innodb_trx`;
- every 6th poll, `information_schema.tables`: schema, name, row estimate, `data_length + index_length`.

It reads no table data, no statement text and no user or client names. Table names show on the board.

## Load

Two calls per poll, three on every 6th poll, every 5 seconds by default. One more call, once, when
the session read is refused and asked again without `innodb_trx`. Nothing is polled while the page
is hidden or paused.

Krust runs each call as `START TRANSACTION READ ONLY`, the statement and `ROLLBACK`: three
statements for the server. The widget counts its own calls and takes them off queries per second
and the select rate. Each read of the session list makes one temporary table on disk on the server:
it takes those off temporary tables per second. It subtracts nothing else, and never shows less
than 0. A call that failed before it
reached the server is still subtracted, so after failures the rate can read a little low. Its own
reads of `information_schema` are still counted in rows per second and buffer pool hit, and its own
bytes in network, which shows on an idle server. Running threads is the server's `Threads_running`,
which also counts threads of the server itself: it can be higher than the sessions that run a
statement. It does not subtract other widgets' or Claude's
statements to the same server.

`information_schema.tables` can be slow on a server with very many tables, which is why it is read
every 6th poll.

## Tested on

MySQL 8.4 on the test lab, through Krust's MySQL connector and its approval policy, from a browser
page outside the Krust app: every statement, an idle server, reads and writes, a row lock wait, a
long statement and an open transaction. It has not run inside the Krust app yet, and not on
MariaDB.

On a stand-in for Krust only: a login without `PROCESS`, a table list the server refuses, a server
that does not answer, a page hidden for a while, and tiles from 380 by 180 to a full page.
