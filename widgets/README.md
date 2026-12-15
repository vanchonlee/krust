# Krust widget library

A widget is a small HTML page that Krust shows on a cluster's Widgets board, with live data
from that cluster: Prometheus, the Kubernetes API, and the databases and queues connected in Krust.
Each folder here is one widget. A topic can have several: an explorer to browse the data, and
monitors for live numbers.

| Widget | Shows | Needs |
|---|---|---|
| [pg-live](pg-live/) | Transactions per second, connections and running queries of one Postgres server | A Postgres connection (plugin `postgres`) |
| [pg-explorer](pg-explorer/) | Tables, rows, columns, indexes and definitions of one Postgres database, and a read-only SQL box | A Postgres connection (plugin `postgres`) |
| [pg-monitor](pg-monitor/) | Throughput, cache hit, WAL, locks, replication and the busiest tables of one Postgres server | A Postgres connection (plugin `postgres`) |
| [mongo-live](mongo-live/) | Operations per second, latency, and documents and operations per collection | A MongoDB connection (plugin `mongodb`); per-collection operations need a `mongod`, not a `mongos` |
| [mongo-explorer](mongo-explorer/) | Documents with a filter, projection and sort, a sampled schema, indexes and their use, query plans and read-only aggregations | A MongoDB connection (plugin `mongodb`) |
| [mongo-monitor](mongo-monitor/) | Connections, queues, cache, documents examined per returned, network and running operations, with the server's pods from Prometheus | A MongoDB connection (plugin `mongodb`); Prometheus for the pods |
| [redis-explorer](redis-explorer/) | Key browser, value viewer, throughput and slow log | A Redis 6 or later connection (plugin `redis`) |
| [mysql-monitor](mysql-monitor/) | Queries, connections, buffer pool hit, row locks, slow queries and the largest tables of one MySQL or MariaDB server | A MySQL connection (plugin `mysql`); the `PROCESS` privilege to count other users' sessions |
| [clickhouse-monitor](clickhouse-monitor/) | Queries, inserts, failures, memory, merges, parts per partition, replica delay and the largest tables of one ClickHouse server | A ClickHouse connection (plugin `clickhouse`) to the server's HTTP interface |
| [kafka-explorer](kafka-explorer/) | Brokers, topics, partitions, consumer groups and their lag of one Kafka cluster, and the last messages of a partition you open | A Kafka connection (plugin `kafka`) |
| [opensearch-explorer](opensearch-explorer/) | Health, nodes, indices and shards of an OpenSearch cluster, a read-only document browser and a GET console | An OpenSearch Operations connection (plugin `opensearch-operations`) |
| [opensearch-monitor](opensearch-monitor/) | Live indexing and search rates, and each node's heap, CPU, disk, GC and thread pools | An OpenSearch Operations connection (plugin `opensearch-operations`) |
| [node-health](node-health/) | CPU, memory, requests and conditions of every node | Prometheus with node-exporter and kube-state-metrics |
| [k8s-overview](k8s-overview/) | Pods, deployments, statefulsets and daemonsets, what is failing, CPU and memory by namespace, the busiest pods | Prometheus with kube-state-metrics and cAdvisor |
| [cluster-resources](cluster-resources/) | The whole cluster's CPU, memory, disk and network, with an hour of history | Prometheus with node-exporter |
| [rabbitmq-monitor](rabbitmq-monitor/) | Messages, publish, deliver and ack rates, connections, alarms, memory and disk of RabbitMQ, and the queues with the most ready messages | Prometheus scraping RabbitMQ's `rabbitmq_prometheus` plugin (RabbitMQ 3.9 or later) |

Widgets only read. They run in Krust's sandbox: no network, and data only through Krust,
which refuses any request that would change something or ask the user.

## Install a widget

Open the **Widget Store** in Krust's sidebar, on the cluster you want the widget for. It shows
**Krust Official**, this library, with no folder to add (Krust 2.1.1 or later). Pick a widget,
give it the values it asks for, such as a connection or a namespace, and Krust installs it. No
Claude Code session is needed.

Krust fetches the library from `widgets.krust.io` when the Store opens and on **Check for
Updates**. It is built from what is merged here, and Krust uses it only when its signature is the
Krust team's, then checks every file of a widget before it installs it. Each version of a widget
is tagged `<name>/v<version>`: see [all tags](https://github.com/vanchonlee/krust/tags).

To try a widget before it is merged, add a clone of this repository as a library in the Store.
Its `krust-widgets.json` names it `krust-widgets`, so the Store shows it in place of Krust
Official.

## What a widget folder holds

| File | What |
|---|---|
| `index.html` | The page, plus any `.js`, `.css` or data files next to it |
| `widget.json` | What the widget needs: the Krust API, the connectors or plugins, its parameters, and what it reads |
| `release.json` | Its ID, owners and versions |
| `README.md` | What it shows, what it needs, what it reads, the load it puts on a server, and where it was tried |
| `screenshot.png` | The widget on the test lab, or on its sample-data demo on krust.io; never on a real system |

To add or change a widget, see [CONTRIBUTING.md](../CONTRIBUTING.md) and
[widget-dev](../widget-dev/).

## License

The files under `widgets/` and `widget-dev/` are under the MIT License in
[LICENSE](LICENSE). Krust itself is not open source.
