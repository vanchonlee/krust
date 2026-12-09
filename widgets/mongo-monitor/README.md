# MongoDB monitor

## Shows

- Connections (current and active) and operations queued for the global lock, with the storage
  engine's read and write tickets in use.
- The WiredTiger cache: the share in use and the share dirty.
- Documents returned, inserted, updated, deleted and examined per second, and documents examined
  per document returned: far above 1 means queries without a fitting index.
- Network bytes in and out per second.
- The operations clients are running now, longest first: namespace, how long, client and app, plan
  (a collection scan is marked) and the command.
- From Prometheus: the server's pods (ready, restarts, the last termination reason such as
  `OOMKilled`, CPU), their memory against the limit, and the fullest data volume. Without
  Prometheus, disk use comes from `dbStats` and memory from `mongod`'s resident size.

MongoDB live shows operations per second by type, their latency, and each collection's documents,
size and activity. This widget shows none of those: it shows whether the server runs short of
connections, tickets, cache, memory or disk, which queries scan, and what runs right now. The two
fit side by side.

Every number is the server's, across all its databases, and the board says so. Disk use from
`dbStats` is the filesystem that holds the connection's database.

## Needs

- A MongoDB connection in Krust (plugin `mongodb`).
- A login that may run `serverStatus` and `$currentOp` for all users, such as one with
  `clusterMonitor`. Without the `inprog` privilege, the widget shows the login's own operations
  and says so.
- For the pod, memory and volume tiles: Prometheus with kube-state-metrics, the kubelet's cAdvisor
  metrics and its volume statistics. When a query fails, one line names it and the other tiles
  keep showing.
- The cache tiles need WiredTiger. Through a `mongos`, which has no storage engine, they stay
  empty; this has not been tried.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The MongoDB connection |
| `prometheus` | the cluster's Prometheus in Krust Settings | Where Prometheus is |
| `namespace` | none | The namespace of the server's pods |
| `pod` | `mongodb-[0-9]+\|mongodb-[a-z0-9]{8,10}-[a-z0-9]{5}` | Its pods' names, a regular expression |
| `pvc` | `.*mongodb.*` | Its data volumes' PersistentVolumeClaims, a regular expression |
| `every` | 5 | Seconds between polls: 2, 5, 10 or 30 |
| `window` | 900 | Seconds of chart history: 300, 900 or 1800 |

## Reads

Through `krust_plugin__mongodb__command`, on `admin`: `serverStatus` without its large sections
(the WiredTiger section every third poll only), and one `aggregate` with `$currentOp` (no idle
connections, at most 100 operations). On the connection's database, `dbStats` once a minute. It
reads no documents, but a running operation's command can hold values from the application's
queries, so whoever sees the board sees them too.

From Prometheus: `kube_pod_info`, `kube_pod_status_ready`, `kube_pod_container_status_restarts_total`,
`kube_pod_container_status_last_terminated_reason`, `kube_pod_container_resource_limits`,
`container_cpu_usage_seconds_total`, `container_memory_working_set_bytes`,
`kubelet_volume_stats_used_bytes` and `kubelet_volume_stats_capacity_bytes`.

## Load

- Every 5 seconds by default: `serverStatus`, then `$currentOp`, one after the other.
- Once a minute: `dbStats`.
- Every 30 seconds: 9 Prometheus instant queries.

The widget subtracts its own `serverStatus` from active connections and leaves its own commands
out of the operations table. Its commands and their replies are included in network bytes; the
`serverStatus` reply is the largest, and larger every third poll, when the WiredTiger section
comes along.

## Tested on

Stand-in only; has not run in Krust yet.
