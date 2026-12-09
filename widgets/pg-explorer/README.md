# Postgres explorer

## Shows

- The database's tables, views, materialized views and foreign tables, by schema, with estimated
  rows and size. Filter them by name; show the system schemas on request.
- **Data**: the rows of the open table, 50 to 500 a page, with a `WHERE` filter and a sort on any
  column. Click a row for all its values; press count for the exact number of rows.
- **Columns**: each column's type, `NOT NULL`, default, primary key, the column a foreign key
  references, and its comment.
- **Indexes & constraints**: each index with its definition, size and scans; each constraint; and the
  foreign keys of other tables that reference this one.
- **Definition**: a `CREATE TABLE` or `CREATE VIEW` statement put together from the catalog, to read.
  It is not a dump: it leaves out owners, grants, triggers, partitions and storage settings.
- **SQL**: run a statement you type, or `EXPLAIN` it, with the last 15 in a history.

Nothing refreshes by itself.

## Needs

- A Postgres connection in Krust (plugin `postgres`). One connection is one database.
- The connection's user needs `SELECT` on the tables you open. Every user can read the catalog.
- Krust runs each statement in a read-only transaction, with a 20-second timeout. From a widget it
  runs only `SELECT`, `WITH`, `VALUES`, `TABLE`, `SHOW` and `EXPLAIN`, and only when they call no
  function that acts on the server. It refuses anything else, and the widget says why.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The Postgres connection |
| `pageSize` | `100` | Rows per page in the Data tab: 50, 100, 250 or 500 |
| `maxTables` | `1000` | Tables and views listed at most |

Krust passes at most 1000 rows and about 256 KiB of them. A page of a wide table can come back
short: the widget then says so, and a smaller page fixes it. A text value over 64 KiB comes cut, and the
widget shows its size; a `json` or `jsonb` value is not cut. A single row over 256 KiB comes back
empty and cannot be shown in the Data tab: the widget says so, and the SQL tab can name fewer columns.

## Reads

Through `krust_plugin__postgres__query`:

- `current_database()`, `current_user`, `version()`, `pg_database_size()` and `pg_size_pretty()`.
- `pg_class`, `pg_namespace`, `obj_description()` and `pg_total_relation_size()`: the tables and
  views.
- The rows of the table you open: `SELECT *` with your `WHERE` and sort, one page at a time, and
  `count(*)` when you press count.
- `pg_attribute`, `pg_attrdef`, `pg_index`, `pg_constraint` and `pg_stat_all_indexes`, with
  `format_type()`, `col_description()`, `pg_get_expr()`, `pg_get_indexdef()`,
  `pg_get_constraintdef()`, `pg_relation_size()` and `pg_get_viewdef()`, for the Columns, Indexes &
  constraints and Definition tabs.
- Any statement you type in the SQL tab.

It reads the rows of any table the connection's user may read, which can hold personal data, and
the result of any read-only statement you type: whoever sees the board sees them.

## Load

- Opening the widget: two statements on the catalog. Opening a table: one page of rows. Columns,
  Indexes & constraints and Definition: one to three statements on the catalog each, once per table.
- Your `WHERE` and sort run as you wrote them. On a large table without an index for them, one page
  can mean reading the whole table, which Krust stops after 20 seconds. Count runs `count(*)`,
  which reads the whole table or an index: it runs only when you press it.
- Each statement is one read-only transaction, which Postgres counts as one rollback
  (`xact_rollback`).

## Tested on

Tried against a stand-in for Krust only: every tab, a `WHERE` filter, a sort, paging, a count, a
view, an answer cut at 256 KiB, a value cut at 64 KiB, a refused `DELETE` and a syntax error. The
page it comes from was made in Krust on the test lab (Postgres 17); this version has not run in
Krust yet. To try it on the lab, see [widget-dev](../../widget-dev/).
