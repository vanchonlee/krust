<p align="center">
  <img src="assets/krust-multi-cluster.png" alt="Krust native macOS Kubernetes dashboard showing multi-cluster resource tables and inspectors" />
</p>

<h1 align="center">Krust</h1>

<p align="center">
  Native macOS Kubernetes dashboard for production operations.
  <br />
  Built for engineers who want a lighter Lens alternative without an Electron runtime, cloud account, or cluster agent.
</p>

<p align="center">
  <a href="https://krust.io/">Website</a>
  |
  <a href="https://krust.io/docs/">Docs</a>
  |
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/latest">Download</a>
  |
  <a href="https://krust.io/docs/vs-lens/">Krust vs Lens</a>
  |
  <a href="https://krust.io/docs/kubernetes-dashboard-alternative/">Dashboard Alternatives</a>
  |
  <a href="https://github.com/vanchonlee/krust/issues">Issues</a>
</p>

<p align="center">
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/latest">
    <img alt="Latest release" src="https://img.shields.io/github/v/release/vanchonlee/homebrew-tap?label=latest%20release" />
  </a>
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/latest">
    <img alt="macOS" src="https://img.shields.io/badge/macOS-14%2B-black" />
  </a>
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/download/v1.7.1/krust-1.7.1.dmg">
    <img alt="Download DMG" src="https://img.shields.io/badge/download-DMG-blue" />
  </a>
  <a href="https://krust.io/docs/licensing/">
    <img alt="License model" src="https://img.shields.io/badge/license-Free%20%2B%20Pro-lightgrey" />
  </a>
</p>

---

## Download

**Direct download**

- [Download the latest DMG](https://github.com/vanchonlee/homebrew-tap/releases/latest)
- [Download `krust-1.7.1.dmg`](https://github.com/vanchonlee/homebrew-tap/releases/download/v1.7.1/krust-1.7.1.dmg)

Builds are signed and notarized, and Krust updates itself through **Check for Updates** in the app menu.

**Homebrew**

```bash
brew install --cask vanchonlee/tap/krust
```

Homebrew also installs the `k9r` terminal command packaged with Krust. Update with `brew upgrade --cask vanchonlee/tap/krust`.

Krust requires macOS 14 or later.

## What's New

- **1.7.1**: fixes the toolbar pickers and search on macOS 26, keeps each tab's filter visible, and counts native sidecars in the Pod Ready column.
- **1.7.0**: Google Cloud sign-in leaves preview, the Cluster Overview becomes status grids, the toolbar search gains prefixes (`>` tabs, `@` clusters, `?` help), and views can be dragged into splits.
- **1.6.x**: native Argo CD workspace, persistent log and manifest panels, typed delete confirmation with protected contexts, a Describe window, and cluster names in multi-cluster views.

See the full [changelog](https://krust.io/docs/changelog/).

## What Is Krust?

Krust is a native Kubernetes desktop app for macOS. It reads your existing kubeconfig and gives you a fast local workspace for cluster resources, logs, YAML, Helm releases, CRDs, topology, metrics, port forwarding, security checks, and incident workflows.

Krust is designed for Mac-first DevOps and SRE workflows where a GUI should feel like a native tool, not a browser runtime in a window.

## Features

- **Native macOS app**: Rust core with a Swift/AppKit/SwiftUI interface.
- **No Electron runtime**: built for lower overhead and a more native desktop feel.
- **Existing kubeconfig**: works with normal Kubernetes auth flows for EKS, AKS, GKE, and on-prem clusters.
- **Google Cloud sign-in**: add GKE clusters with your Google account, no `gcloud` setup required.
- **Resource workspace**: inspect pods, deployments, services, config, RBAC, CRDs, Gateway API resources, and more.
- **Fast logs**: single-pod and incident-oriented log workflows with search, filters, bookmarks, and export.
- **YAML and diffs**: inspect live YAML, compare resources, review changes, and work through cluster state visually.
- **Helm workflows**: inspect releases, history, values, manifests, diffs, and rollback context.
- **Argo CD workspace**: connect to the Argo CD API to inspect application health, sync state, diffs, and history, and to sync or roll back with confirmation.
- **Topology and metrics**: understand workload relationships and Prometheus-backed resource signals.
- **Port forwarding**: manage local routes and service access from a desktop workflow.
- **Security checks**: review common workload, RBAC, image, and configuration issues.
- **AI agent**: bring your own model provider; cluster changes always need your explicit approval. Extend it with [official plugins](plugins/krust-official).
- **K9r terminal preview**: terminal-native Kubernetes navigation powered by the same product family.

## Widgets

Claude Code in Krust can build widgets: live charts, tables and dashboards of a cluster,
with data from Prometheus, the Kubernetes API and the databases connected in Krust. The
[widget library](widgets/) holds widgets anyone can install, and you can add your own:
see [CONTRIBUTING.md](CONTRIBUTING.md).

## Why Teams Try Krust

Krust is for teams and individual engineers who like the speed of terminal tools but still want a visual workspace during production work.

Common reasons people evaluate Krust:

- Lens or Electron-based Kubernetes tools feel heavy on large clusters.
- OpenLens/Freelens maintenance or packaging creates uncertainty.
- k9s is excellent for terminal users but harder for mixed-experience teams.
- Kubernetes Dashboard requires in-cluster installation that some teams avoid.
- Mac-first operators want a local app that feels like it belongs on macOS.

## Krust vs Other Kubernetes Tools

| Need | Good Fit |
| --- | --- |
| Native macOS Kubernetes dashboard | Krust |
| Cross-platform Kubernetes IDE | Lens, Aptakube, Headlamp |
| Terminal-first workflows | k9s, kubectl, k9r |
| In-cluster web dashboard | Kubernetes Dashboard, Headlamp |
| Local-first incident workspace | Krust |

Read more:

- [Krust vs Lens](https://krust.io/docs/vs-lens/)
- [Krust vs k9s](https://krust.io/docs/vs-k9s/)
- [Kubernetes dashboard alternatives](https://krust.io/docs/kubernetes-dashboard-alternative/)

## Links

- Website: https://krust.io/
- Documentation: https://krust.io/docs/
- Quick start: https://krust.io/docs/quick-start/
- Features: https://krust.io/docs/features/
- Changelog: https://krust.io/docs/changelog/
- Pricing and licensing: https://krust.io/docs/licensing/
- Latest release: https://github.com/vanchonlee/homebrew-tap/releases/latest

## Repository Scope

This repository is the public product, release, roadmap, and issue tracker for Krust.

It is for:

- Downloading releases
- Reporting product bugs
- Requesting features
- Asking setup and usage questions
- Following roadmap and changelog updates
- Sharing widgets in the [widget library](widgets/)

It is not for:

- Browsing the Krust application source code
- Opening pull requests for core app implementation

## Support

- Bug report: use the [bug report issue form](https://github.com/vanchonlee/krust/issues/new?template=bug_report.yml)
- Feature request: use the [feature request issue form](https://github.com/vanchonlee/krust/issues/new?template=feature_request.yml)
- Question: use the [question issue form](https://github.com/vanchonlee/krust/issues/new?template=question.yml)
- Docs: https://krust.io/docs/

## Security

Please do not open public issues for security vulnerabilities.

Report sensitive security issues to **security@krust.io**.

## Trademark

Krust and associated marks are proprietary to the Krust team.
