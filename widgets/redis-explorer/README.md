# Redis explorer

## Shows

- A tree of the keys, split by the separator, with their types, filtered by pattern and type.
- The value of the key you open, a page at a time, with its TTL, encoding and memory.
- Operations per second, memory, clients, hit rate and network, over the last 1, 5 or 15 minutes.
- The slow log, with what each slow command was and who sent it.

## Needs

- A Redis connection in Krust (plugin `redis`), to Redis 6 or later (`SCAN … TYPE`).
- Redis Cluster and Sentinel are not supported by Krust's Redis tool yet: a `MOVED` answer is shown as an error.
- Key names that are not UTF-8 are skipped and counted in the key list's footer. Values that are not text open in the hex view, and a value cut at 64 KiB says so.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The Redis connection |
| `separator` | `:` | What splits key names into the tree |

The header of the slow log shows the server's `slowlog-log-slower-than` and `slowlog-max-len`
when `CONFIG` holds them. A widget may not run `CONFIG GET`, so whoever installs the widget reads
them and sets `slowlogSlowerThanUs` and `slowlogMaxLen`; they stay empty otherwise.

## Reads

Through `krust_plugin__redis__command`: `INFO`, `DBSIZE`, `SCAN`, `TYPE`, `TTL`, `OBJECT ENCODING`,
`MEMORY USAGE`, `GET`, `GETRANGE`, `STRLEN`, `HLEN`, `LLEN`, `SCARD`, `ZCARD`, `XLEN`, `HSCAN`,
`LRANGE`, `SSCAN`, `ZRANGE`, `XRANGE`, `SLOWLOG GET` and `SLOWLOG LEN`.

It reads the values of keys, which can be sessions or tokens: whoever sees the board sees them.

## Load

- Every 2 seconds by default: `INFO`. Every 10 seconds: `SLOWLOG GET 128` and `SLOWLOG LEN`.
- Listing keys: `DBSIZE`, then `SCAN` with `COUNT 1000`, stopping at 5,000 keys or 200 calls.
  Up to 20,000 keys it runs one `SCAN … TYPE` per type, six at a time.
- Opening a key: five reads about it (`TYPE`, `TTL`, `OBJECT ENCODING`, `MEMORY USAGE` and its size), then a page of 200 elements.

Redis counts each call in `total_commands_processed`; the widget subtracts its own. With a
password, Krust also sends `AUTH` each time it opens a connection (at most every 5 minutes per
connection), which the widget does not count.

## Tested on

Redis 8 without a password on the test lab, Krust 2.0.0.
