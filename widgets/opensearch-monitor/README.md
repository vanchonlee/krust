# OpenSearch monitor

## Shows

The cluster as it works, sampled every few seconds: rates, and the pressure on each node.
[opensearch-explorer](../opensearch-explorer/) is the other OpenSearch widget: it shows the cluster's
state (nodes, indices, shards, documents) and lets you browse it, but measures no rates.

- **Health**: the cluster's status, shards (active, unassigned, initializing, relocating) and pending
  tasks.
- **Indexing / s** and **Search / s**: documents indexed into primaries and search query phases per
  second, across the cluster, with the time per document or per query and the peak in the chart's
  window. A search over 5 shards counts 5.
- **Throughput chart**: index, search, fetch and get per second over 2, 5 or 15 minutes.
- **JVM heap & CPU chart**: each node's heap and CPU over the same window.
- **Nodes**: each node's roles; heap; CPU cores used of the processors OpenSearch may use; host load;
  RAM; disk against the low, high and flood-stage watermarks; documents; young GCs per minute and new
  old GCs; write and search thread pools (active, queued, rejected).
- **Indices**: each index of the pattern, with health, shards, documents and their trend, documents
  per minute, index and search rates, query time, size and deleted documents. Sort by any column,
  filter by name, show system indices on request.

Rates need two samples: they show from the second poll. Pause with ❚❚ or P.

## Needs

- An OpenSearch Operations connection in Krust (plugin `opensearch-operations` 1.2.1 or later).
- The plugin's policy runs GET and HEAD without asking, and a widget cannot run a request that would
  need approval. The widget sends GET only.
- The disk watermarks come from `_cluster/settings`. If that read fails, for example under a
  stricter policy in Krust, the widget uses OpenSearch's defaults (85%, 90%, 95%) and says nothing.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The OpenSearch Operations connection |
| `indices` | `*` | The index pattern the Indices table and the Documents total read, such as `logs-*,orders` |
| `every` | `5` | Seconds between polls of health, nodes and cluster rates: 2, 5 or 10 (also in the header) |
| `indexEvery` | `10` | Seconds between refreshes of the Indices table |

Krust passes at most 64 KB of an answer to a widget. With many indices, the Indices table's answer can
be larger: the widget then says so, and a narrower `indices` pattern fixes it. The rest of the widget
keeps working.

## Reads

Through `krust_plugin__opensearch_operations__request`, GET only:

- `/_cluster/health`, and `/` for the version.
- `/_nodes/stats/jvm,os,fs,indices,thread_pool,process` and `/_nodes/os`, with `filter_path`.
- `/_stats/indexing,search,get` for the cluster's totals, and `/<pattern>/_stats/indexing,search` per
  index, with `filter_path`.
- `/_cat/indices/<pattern>`.
- `/_cluster/settings` with `include_defaults`, filtered to the disk watermarks.

It reads index names, sizes and counters, not documents.

## Load

- Every 5 seconds (the page polls until you pause it, whether or not it is on screen): `_cluster/health`, `_nodes/stats` and `_stats`, so 36
  requests a minute. At 2 seconds, 90.
- Every 10 seconds: `_cat/indices` and `_stats` for the pattern, 12 requests a minute.
- Every 5 minutes: `_cluster/settings` and `_nodes/os`.
- `_nodes/stats` and `_stats` gather counters on every node; on a cluster with many nodes or
  thousands of shards, poll every 10 seconds and narrow `indices`.
- The widget's own requests are not searches or indexing, so they do not show in its rates.

## Tested on

Tried against a stand-in for Krust only: rates over several polls, a failing node-stats read (the
rest kept showing), an Indices answer cut at 64 KB, an HTTP error, and a small tile. The page it
comes from has run in Krust on the test lab; this version has not run in Krust yet. To try it on the
test lab (OpenSearch 3.10), see [widget-dev](../../widget-dev/).
