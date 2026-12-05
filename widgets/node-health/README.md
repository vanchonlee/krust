# Node health

## Shows

- Every node: CPU and memory used against what pods request, load, pods, and its conditions
  (Ready, pressure, cordoned).
- The cluster's CPU and memory, and its busiest node.
- CPU and memory of every node over the last hour or more, with one node highlighted on click.

## Needs

- Prometheus with node-exporter and kube-state-metrics 2 or later.
- node-exporter's series must name the node in one label: `node` with the `prometheus` Helm chart,
  `instance` with kube-prometheus. Check which one with `count by (node) (node_uname_info)`.
  When that label holds an address (such as `192.0.2.15:9100`) rather than a name, the widget
  matches it to kube-state-metrics' nodes through `node_uname_info` and `kube_node_info`.

## Parameters

| Parameter | Default | |
|---|---|---|
| `prometheus` | the cluster's Prometheus in Krust Settings | Where Prometheus is |
| `nodeLabel` | `node` | The label of node-exporter's series that names the node |
| `warn` | 75 | Percent from which a bar turns amber |
| `crit` | 90 | Percent from which it turns red |

## Reads

Prometheus only: `node_cpu_seconds_total`, `node_memory_MemTotal_bytes`,
`node_memory_MemAvailable_bytes`, `node_load1`, `node_uname_info`, `kube_node_info`,
`kube_node_status_allocatable`, `kube_node_status_condition`, `kube_node_spec_unschedulable`,
`kube_pod_container_resource_requests`, `kube_pod_status_phase` and `kube_pod_info`.

## Load

Every 15 seconds: 12 instant queries, and 2 range queries of about 240 points per node.

## Tested on

A cluster with the `prometheus` Helm chart, node-exporter and kube-state-metrics (label `node`),
Krust 2.0.0. Matching addresses to node names (`instance` labels) has been tried against a stand-in
for Krust only.
