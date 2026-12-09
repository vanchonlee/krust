# Kubernetes overview

## Shows

- The cluster's workloads at a glance: nodes ready, pods by phase, deployments, statefulsets and
  daemonsets with their ready replicas, container restarts, persistent volume claims, and how much
  CPU and memory pods request of what the nodes can give.
- What needs attention: pods restarting, waiting (CrashLoopBackOff, ImagePullBackOff…), last killed
  for memory, pending or failed; deployments and statefulsets short of replicas; failed jobs; pods
  whose CPU is throttled.
- CPU and memory by namespace over the last hour, the busiest namespaces each in their own colour.
- The pods using most CPU, with their memory, CPU request and memory limit.

It is about workloads, not machines. Node health shows each node's CPU, memory, load and conditions;
Cluster resources shows the machines' CPU, memory, disk and network as one total from node-exporter.
This widget does not read node-exporter, and does not match nodes to anything.

## Needs

- Prometheus with kube-state-metrics 2 or later (`kube_*`), for nodes, pods, workloads, requests and
  most checks.
- cAdvisor's series (`container_*`, scraped from each kubelet), for usage, the charts, top pods and
  CPU throttling.

When one of them is missing the widget says so and shows what the other gives.

## Parameters

| Parameter | Default | |
|---|---|---|
| `prometheus` | the cluster's Prometheus in Krust Settings | Where Prometheus is |
| `window` | `1h` | Restarts are counted over this Prometheus duration |
| `topNamespaces` | 6 | Namespaces drawn in each chart; the rest are summed as one line |
| `topPods` | 10 | Pods in Top pods |

## Reads

Prometheus only: `kube_node_info`, `kube_node_status_condition`, `kube_node_status_allocatable`,
`kube_pod_status_phase`, `kube_pod_container_resource_requests`, `kube_pod_container_resource_limits`,
`kube_pod_container_status_restarts_total`, `kube_pod_container_status_waiting_reason`,
`kube_pod_container_status_last_terminated_reason`, `kube_deployment_spec_replicas`,
`kube_deployment_status_replicas_available`, `kube_statefulset_replicas`,
`kube_statefulset_status_replicas_ready`, `kube_daemonset_status_desired_number_scheduled`,
`kube_daemonset_status_number_ready`, `kube_job_status_failed`, `kube_job_status_succeeded`, `kube_pod_container_info`, `kube_persistentvolumeclaim_status_phase`,
`container_cpu_usage_seconds_total`, `container_memory_working_set_bytes`,
`container_cpu_cfs_periods_total` and `container_cpu_cfs_throttled_periods_total`.

## Load

Every 30 seconds: 3 instant queries (the totals, the checks, and the top pods, each a set of
aggregates sent as one query), and 2 range queries of 61 points per namespace. The checks return at
most 50 rows of each kind.

## Tested on

A stand-in for Krust and Prometheus only: it has not run in Krust yet. The test lab has no
Prometheus. Tried there: every panel, no kube-state-metrics, no cAdvisor, and a small tile.
