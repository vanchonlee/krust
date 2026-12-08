# OpenSearch explorer

## Shows

- **Overview**: the cluster's health, nodes, shards (active, relocating, initializing, unassigned),
  pending tasks, indices by health, documents, store size, segments, JVM heap, disk and memory.
- **Nodes**: each node's roles, address, zone, version, heap, RAM, CPU, load, disk, shards and uptime.
- **Indices**: each index's health, aliases, shards, documents, size and creation date, with links to
  its settings, mapping, stats and shards.
- **Shards**: a grid of indices by data node, with primaries, replicas and unassigned shards.
- **Documents**: search an index or alias with a Lucene query, sort by a field, page through the
  results and open a document. Read-only.
- **REST**: send any GET to the cluster and read the answer, with examples and a history.

Only the open tab refreshes, every 30 seconds while the board is shown.

## Needs

- An OpenSearch Operations connection in Krust (plugin `opensearch-operations` 1.2.1 or later).
- The plugin's policy runs GET and HEAD without asking, and a widget cannot run a request that would
  need approval. So the widget sends GET only: it searches with `q=` in the URL, not with a body.

## Parameters

| Parameter | Default | |
|---|---|---|
| `connection` | none | The OpenSearch Operations connection |
| `indices` | `*` | The index pattern the Overview, Indices, Shards and Documents tabs list, such as `logs-*,orders` |
| `excludeFields` | `*embedding*` | Fields left out of documents by default (`_source_excludes`), such as vectors |

Krust passes at most 64 KB of an answer to a widget. On a large cluster, the list of shards or
indices can be larger: the widget then says so, and a narrower `indices` pattern fixes it.

## Reads

Through `krust_plugin__opensearch_operations__request`, GET only:

- `/`, `/_cluster/health`, and `/_cluster/stats` with `filter_path`.
- `/_cat/nodes`, `/_cat/nodeattrs`, `/_cat/indices/<pattern>`, `/_cat/aliases`, `/_cat/shards/<pattern>`.
- `/<index>/_mapping` and `/<index>/_search`, when you browse documents.
- Any GET path you type in the REST tab.

It reads documents, which can hold personal data, and any GET path, such as cluster settings:
whoever sees the board sees them. A GET can still act on the cluster (`_refresh`, `_flush`, `_cache/clear`), so the REST tab
is not read-only; only the Documents tab is.

## Load

- Overview (the tiles count the whole cluster; the index health counts follow `indices`), every 30 seconds while it is open: `/_cluster/health`, `/`, `/_cluster/stats` and
  `/_cat/indices`. Nodes, Indices and Shards: two `_cat` requests each, every 30 seconds while open.
- Documents and REST send a request only when you search or press Send. A search asks for 10 to 100
  documents with `track_total_hits` and a 15-second timeout.
- `_cat/shards` and `_cluster/stats` read the cluster state; on a cluster with many thousands of
  shards, keep the Shards tab closed or narrow `indices`.

## Tested on

Tried against a stand-in for Krust only. The page it comes from has run in Krust 2.0.0 against
real OpenSearch clusters; this version has not run in Krust yet. To try it on the test lab
(OpenSearch 3.10), see [widget-dev](../../widget-dev/).
