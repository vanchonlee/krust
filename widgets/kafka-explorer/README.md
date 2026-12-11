# Kafka explorer

## Shows

- A header with the cluster id, the number of brokers, the controller and the pod or Mac the
  connection read through (`via`). A button lists each broker with its address and rack.
- **Topics**: the list with partitions and replication factor, a filter on the start of the name,
  and Kafka's own `__` topics hidden until you tick the box. Open a topic for a partitions table:
  leader, replicas, in-sync replicas, first and next offset, and messages held (next minus first).
  A partition with no leader, or with fewer in-sync replicas than replicas, is marked in red, and so
  is one with an offline replica. A partition whose leader did not answer shows why, and the rest
  stays. Below the messages, the settings set on the topic.
- **Last messages**: press "messages" on a partition. Read the latest 10 to 100, from the earliest
  offset, or on from where the last read stopped ("continue" is off when that read ended at the end
  of the partition). Each message shows its offset, time, key, value and headers. JSON is shown as
  text, indented when it is long; a key, value or header that is not text is marked base64; a message
  with no value is marked as a tombstone; a key, value or header cut at 64 KiB says so. Long values
  scroll inside their cell.
- **Groups**: the consumer groups and their state, with a filter on the start of the name. Open one
  for its state, members with the partitions they hold, and a table of committed offset, next offset
  and lag per partition, with the total lag. Partitions whose lag is unknown come first, with the
  reason, then the ones with most lag.

Counts that cannot be known are said so: a group with partitions of unknown lag, members that could
not be read or are more than the answer lists, a list that stopped at 1000 names, a broker that did
not answer (named), a topic that could not be described, settings the login may not read. Offsets
are numbers in the page: above 9,007,199,254,740,991 (2^53) they lose precision.
If the cluster, a list or an open topic or group cannot be read, each failure is shown on its own.

## Needs

- A Kafka connection in Krust (connector `kafka`).
- The login must be allowed to describe the cluster, topics and groups, and, for the messages view,
  to read the topic. What it may read is for the brokers' ACLs to say: a refusal is shown as it came.
- Avro and Protobuf values are bytes. The widget shows them as base64 and does not guess at fields.
- The page fills in the connection's name from its parameters. The default is the lab's
  `krust-lab-kafka-widget-lab`.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The Kafka connection |
| `every` | 30 | Seconds between refreshes: 10, 30 or 60 |

## Reads

Through `krust_plugin__kafka__read`, which only reads: it joins no consumer group, commits no
offset and cannot write.

- `cluster`: the cluster id, the controller and the brokers.
- `topics` and `groups`: names, counts, states; with the prefix you type.
- `topic` for the open topic, and `group` for the open group.
- `messages`, only when you press Read: the offsets, times, keys, values and headers of up to 100
  messages of the partition you opened. This is the content of the topic, which can hold personal
  data: whoever sees the board sees it. Messages are never read on the timer.

## Load

The page reads again by itself every 30 seconds (10, 30 or 60: your choice), and at least 10 seconds
apart. Each of these automatic reads sends `cluster`, the open list (`topics` or `groups`) and the open
topic or group: three calls, and two when nothing is open. `topic` and `group` ask several brokers,
and `groups` asks every broker, which is why the interval has a floor. While the page is hidden the
timer reads nothing; when you come back it reads at once, unless the last read was less than 10
seconds ago.

Two things read at once, whatever the gap: ↻ (the same calls as a timer read) and the filter box
(one list call, 0.4 seconds after you stop typing). Opening another topic or group is one call, and
switching tab reads that tab's list and its open item.

Messages are never read on the timer, by ↻ or when you come back. A messages read is one call for one
partition, when you press Read; a topic's partitions table is read again, but its messages are not.

## Tested on

Kafka 4.3 (one broker, no login) on the test lab, through Krust's Kafka connector and its approval
policy, from a browser page outside the Krust app: the cluster, topics, a topic's partitions,
messages, a group with lag, and a broker that is not running. It has not run inside the Krust app
yet.

On a stand-in for Krust only: a compacted topic, values that are not text or are cut, a broker that
left the cluster, a cluster read that fails while the lists work, a slow messages read, and tiles
from 380 by 180 to a full page.
