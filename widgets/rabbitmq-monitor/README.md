# RabbitMQ monitor

## Shows

- Tiles: messages ready and unacked, publish, deliver and ack rates, connections and channels,
  consumers, queues, messages dropped or returned because no queue took them, redelivered messages,
  nodes up with the ones that are down and the alarms they raise, the node closest to its memory
  limit, and the node closest to its disk free limit.
- Charts over the last 15 minutes to 6 hours: messages ready and unacked, publish, deliver and ack
  rates, connections and channels, and memory used by each node.
- A table of the queues with the most ready messages: queue, vhost, ready, unacked and consumers.
  A queue with messages and no consumer is marked in red.

## Needs

- A Prometheus (2.26 or later) that scrapes RabbitMQ's `rabbitmq_prometheus` plugin. The plugin
  listens on port 15692 and is on by default in the RabbitMQ Cluster Operator.
- RabbitMQ 3.9 or later for the message rates: they come from the `rabbitmq_global_messages_*`
  counters that 3.9 added. On an older server those tiles and the rates chart show –.
- The series `rabbitmq_identity_info` names the cluster and its nodes. The widget finds the nodes
  through it, by the `instance` label, so every scrape of a node must carry the same `instance`.
- Numbers per queue (the table) need one of these, because the default endpoint only gives totals:
  Prometheus scraping `/metrics/detailed` with the families `queue_coarse_metrics` and
  `queue_consumer_count`, or `/metrics/per-object`, or `prometheus.return_per_object_metrics = true`
  in `rabbitmq.conf`. Without them the table says so and the rest of the widget keeps working.
  Per-queue series cost Prometheus memory on a server with many queues.

Nodes up counts the nodes Prometheus saw in the last hour: a node that stops answering stays in
the count, as down, for as long as Prometheus keeps trying it. A node scraped by more than one job
is counted once.

## Parameters

| Parameter | Default | |
|---|---|---|
| `prometheus` | the cluster's Prometheus in Krust Settings | Where Prometheus is |
| `cluster` | empty | The `rabbitmq_cluster` label to show. Empty: every RabbitMQ cluster this Prometheus scrapes, added together |
| `rate` | `5m` | Window of the rates; at least 4 scrapes |
| `maxQueues` | 20 | Queues listed at most |
| `warn` | 75 | Percent of its memory limit from which a node's memory turns amber |
| `crit` | 90 | Percent from which it turns red |

## Reads

Prometheus only: `rabbitmq_identity_info`, `rabbitmq_build_info`, `up`, `rabbitmq_queues`,
`rabbitmq_connections`, `rabbitmq_channels`, `rabbitmq_consumers`, `rabbitmq_queue_messages_ready`,
`rabbitmq_queue_messages_unacked`, `rabbitmq_global_messages_received_total`,
`rabbitmq_global_messages_delivered_total`, `rabbitmq_global_messages_acknowledged_total`,
`rabbitmq_global_messages_redelivered_total`, `rabbitmq_global_messages_unroutable_dropped_total`,
`rabbitmq_global_messages_unroutable_returned_total`, `rabbitmq_process_resident_memory_bytes`,
`rabbitmq_resident_memory_limit_bytes`, `rabbitmq_disk_space_available_bytes`,
`rabbitmq_disk_space_available_limit_bytes`, `rabbitmq_alarms_memory_used_watermark`,
`rabbitmq_alarms_free_disk_space_watermark`, `rabbitmq_alarms_file_descriptor_limit`, and for the
table `rabbitmq_detailed_queue_messages_ready`, `rabbitmq_detailed_queue_messages_unacked`,
`rabbitmq_detailed_queue_consumers` and `rabbitmq_queue_consumers`. Nothing is read from RabbitMQ
itself. Queue, vhost and node names show on the board.

## Load

Every 15 seconds (5 seconds to 1 minute, your choice): 6 instant queries, and 4 range queries of 60
to 240 points per line, 2 or 3 lines each (the lines of a chart are sent as one query). One more
instant query, for the table, at most every 30 seconds: it returns at most `maxQueues` queues, but
Prometheus looks at every queue's series to find them, three times over. On a server with thousands
of queues, that query is the expensive one. Nothing is asked while the board is not in view.

## Tested on

RabbitMQ 4.1 on the test lab, with a Prometheus 3.5 that scraped it through two jobs (`/metrics` with
per-object metrics, and `/metrics/detailed`), from a browser page outside the Krust app: every
query, every tile and chart, messages moving, the node stopped, and the node back under another
name. The lab has no Prometheus of its own: the test added one and removed it. It has not run inside
the Krust app yet.

On a stand-in for Krust and Prometheus only: three nodes, an alarm, no per-queue series, no message
rates (a server before 3.9), no `up` series, a Prometheus that does not answer, and tiles from 380
by 180 to a full page.
