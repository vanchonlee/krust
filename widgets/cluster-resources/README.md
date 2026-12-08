# Cluster resources

## Shows

- The whole cluster's CPU, memory, disk and network, each as one total over the last hour:
  CPU used and in iowait, memory used of the total, disk read and write with how full the nodes' root
  filesystems are, and network received and sent.
- The number of nodes and cores, and the peak of the hour for CPU and network received.

It shows the machines as one, from node-exporter. Node health shows each node apart, against what
pods request; Kubernetes overview shows workloads (pods, deployments, issues) from kube-state-metrics
and cAdvisor. This widget reads no Kubernetes series, and does not match nodes to anything.

## Needs

- Prometheus with node-exporter on every node.

When node-exporter's series are missing the widget says so; when no filesystem matches `fsFilter`
it says that under Disk and still draws read and write.

## Parameters

| Parameter | Default | |
|---|---|---|
| `prometheus` | the cluster's Prometheus in Krust Settings | Where Prometheus is |
| `fsFilter` | `fstype!~"tmpfs\|overlay\|squashfs\|nsfs\|vfat",mountpoint="/"` | Label matchers of the filesystems counted as Disk |
| `netFilter` | `device!~"lo\|veth.*\|cni.*\|flannel.*\|docker.*\|cali.*\|tunl.*\|vxlan.*\|kube-ipvs.*\|cilium.*\|lxc.*\|eni.*\|br-.*"` | Label matchers of the network devices counted |
| `diskFilter` | `device!~"dm-.*\|md.*\|loop.*\|sr.*\|ram.*"` | Label matchers of the disks counted in Disk I/O |

## Reads

Prometheus only: `node_cpu_seconds_total`, `node_memory_MemTotal_bytes`,
`node_memory_MemAvailable_bytes`, `node_filesystem_size_bytes`, `node_filesystem_avail_bytes`,
`node_disk_read_bytes_total`, `node_disk_written_bytes_total`, `node_network_receive_bytes_total`,
`node_network_transmit_bytes_total` and `node_uname_info`.

## Load

Every 30 seconds: 4 range queries of 61 points per line, 2 lines each (both lines of a card are sent as
one query), and 1 instant query for the totals.

## Tested on

A stand-in for Krust and Prometheus only: it has not run in Krust yet. The test lab has no
Prometheus. Tried there: every card, no node-exporter, no filesystem matching `fsFilter`, and a small
tile.
