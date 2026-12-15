<p align="center">
  <img src="assets/krust-pods-inspector.png" alt="Krust native macOS Kubernetes GUI showing the Pods view with a live pod inspector" />
</p>

<h1 align="center">Krust</h1>

<p align="center">
  The native Kubernetes GUI for Mac that keeps cluster credentials off disk.
  <br />
  A lighter Lens alternative with no Electron runtime, cloud account or cluster agent, and Claude Code with only the access you approve.
</p>

<p align="center">
  <a href="https://krust.io/">Website</a>
  |
  <a href="https://krust.io/docs/">Docs</a>
  |
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/latest">Download</a>
  |
  <a href="https://krust.io/widgets/">Widgets</a>
  |
  <a href="https://krust.io/docs/vs-lens/">Krust vs Lens</a>
  |
  <a href="https://krust.io/docs/changelog/">Changelog</a>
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
  <a href="https://github.com/vanchonlee/homebrew-tap/releases/latest">
    <img alt="Download DMG" src="https://img.shields.io/badge/download-DMG-blue" />
  </a>
  <a href="https://krust.io/docs/licensing/">
    <img alt="License model" src="https://img.shields.io/badge/license-Free%20%2B%20Pro-lightgrey" />
  </a>
</p>

---

## Download

- [Download the latest DMG](https://github.com/vanchonlee/homebrew-tap/releases/latest)

Or install with Homebrew:

```bash
brew install --cask vanchonlee/tap/krust
```

Homebrew also installs `k9r`, Krust's terminal UI. Builds are signed and notarized, and Krust
updates itself through **Check for Updates** in the app menu. With Homebrew, update with
`brew upgrade --cask vanchonlee/tap/krust`.

Krust requires macOS 14 or later. It is free with no time limit; [Pro](https://krust.io/pricing/)
adds the features marked **Pro** below.

## What's New

- **2.1**: a **Widget Store** in the sidebar installs ready-made widgets, and shows Krust
  Official, the Krust team's signed library, with nothing to set up. New ClickHouse, MySQL,
  Kafka, Prometheus, Google Cloud and HTTP API plugins, and Local Routing on a small helper
  instead of a network extension.
- **2.0**: Claude Code shows what it finds as live **widgets**. Credentials are kept in the
  Keychain under IDs that Claude sees instead of the values. New Redis, Postgres and MongoDB
  plugins.
- **1.10**: Claude Code tabs on kubeconfig contexts go through Krust's proxy too, protected
  clusters, cluster enforcement with a smaller RBAC user, and Forward All Pods.
- **1.9**: Claude Code tabs on GKE and EKS reach the cluster through Krust, in Read-only, Ask or
  Write mode, and Secret values stay hidden in Read-only and Ask.
- **1.8**: Claude Code replaces the in-app AI Assistant, Claude Code sessions live in the
  MacBook notch, and Amazon EKS clusters can be added with AWS sign-in.

See the full [changelog](https://krust.io/docs/changelog/).

## What Is Krust?

Krust is a native Kubernetes desktop app for macOS. It reads your kubeconfig, or signs in to
Google Cloud and AWS itself, and gives you a fast local workspace for resources, logs, YAML,
Helm, Argo CD, metrics, port forwarding and security checks.

It runs Claude Code next to your clusters: Claude reaches a cluster through Krust, in the mode
you choose, and can show what it finds as live widgets.

Krust is designed for Mac-first DevOps and SRE work, where a GUI should feel like a native tool,
not a browser runtime in a window.

## Features

- **Native macOS app**: Rust core with a SwiftUI and AppKit interface, and no Electron runtime.
- **Your kubeconfig**: existing and imported kubeconfig contexts for EKS, AKS, GKE and on-prem
  clusters, with multi-cluster views.
- **Credentials off disk** (Pro): sign in to Google Cloud and AWS inside Krust to add GKE and
  EKS clusters, without `gcloud` or the AWS CLI. Sign-ins stay in the macOS Keychain, and
  terminals, `kubectl` and Claude Code get tokens from Krust, not credentials.
- **Resource workspace**: workloads, networking, configuration, storage, RBAC, CRDs and Gateway
  API, with live watchers and a native Describe inspector.
- **Logs**: streaming logs with text, `key=value` and `/regex/` filters, levels, a histogram,
  bookmarks and export. Multi-pod aggregation is Pro.
- **YAML and diffs**: live YAML editing, resource and revision diffs. Cross-cluster diff is Pro.
- **Helm**: releases, history, values, manifests, diffs, upgrade and rollback.
- **Argo CD**: browse applications through their CRDs, or connect to the Argo CD API (Pro) to
  inspect health, sync state, diffs and history, and to sync or roll back with confirmation.
- **Port forwarding and Local Routing**: reach Services from any app on your Mac by their
  cluster names (`<service>.<namespace>.svc`), including while a VPN handles DNS. Forward All
  Pods (Pro) gives every pod of a StatefulSet its own name, for apps such as Kafka and MongoDB.
- **Security audit**: workload, RBAC, image and configuration checks, Trivy CVE scanning and
  SARIF export.
- **k9r**: a terminal UI for Kubernetes on the same Rust core, installed with Krust.

## Claude Code in Krust

Krust runs your own Claude Code (`claude`) in its terminal panel, one session per cluster.
Claude Code in Krust is not a Pro feature.

- **You choose the access**: each Claude tab reaches its cluster through Krust's proxy in
  **Read-only**, **Ask** or **Write** mode, and never holds the cluster credential. In Ask,
  each change waits for your answer.
- **Secrets stay hidden**: in Read-only and Ask, Secret values read as `<hidden by Krust>`,
  while their keys, sizes and metadata stay real.
- **Protected clusters**: your deletes need the name typed, and Claude tabs can't stay in
  Write. [Cluster enforcement](https://krust.io/docs/claude-code-cluster-enforcement/) makes
  Claude's requests reach the cluster as a smaller RBAC user (free during early access).
- **Quick Ask**: ask about a resource or selected log lines, and read the answer in a card in a
  corner of the window, where you can also allow or deny Claude's requests.
- **The notch**: on a MacBook with a notch, Claude Code sessions and their permission requests
  show there while Krust is in the background.

Read more: [Claude Code security for Kubernetes](https://krust.io/docs/claude-code-kubernetes/).

## Widgets

Ask Claude Code for a dashboard, and Krust keeps it live. A widget is a small page that Claude
writes and Krust shows as a floating panel or as a tile on the cluster's **Widgets** board. It
reads Prometheus, the Kubernetes API and the connections you saved in Krust. It has no network
access of its own and cannot change anything.

<p align="center">
  <img src="widgets/k8s-overview/screenshot.png" alt="The k8s-overview widget: nodes, pods, workloads, CPU and memory by namespace, failing objects and the busiest pods" width="720" />
</p>

The **Widget Store** installs ready-made widgets without a Claude Code session. Its official
library is the [`widgets/`](widgets/) folder of this repository: Krust fetches it from
`widgets.krust.io`, uses it only when its signature is the Krust team's, and checks every file
before it installs a widget. To add a widget, see [CONTRIBUTING.md](CONTRIBUTING.md) and
[widget-dev](widget-dev/).

Claude Code and widgets read data through Krust's plugins: **Prometheus**, **Postgres**,
**MySQL**, **MongoDB**, **Redis**, **ClickHouse**, **Kafka**, **OpenSearch**, **Google Cloud**
and **HTTP API**. Krust opens each connection itself and keeps its credentials in the Keychain
under an ID; Claude sees only the ID. Postgres and MySQL connections are read-only.

## Why Teams Try Krust

Krust is for teams and individual engineers who like the speed of terminal tools but still want
a visual workspace during production work.

Common reasons people evaluate Krust:

- Kubeconfig files and cloud CLI tokens sit on disk, where any script or package can read them.
- They want Claude Code to help on a cluster without handing it credentials or the power to
  change things unasked.
- Lens or Electron-based Kubernetes tools feel heavy on large clusters.
- OpenLens/Freelens maintenance or packaging creates uncertainty.
- k9s is excellent for terminal users but harder for mixed-experience teams.
- Kubernetes Dashboard requires in-cluster installation that some teams avoid.
- Mac-first operators want a local app that feels like it belongs on macOS.

## Krust vs Other Kubernetes Tools

| Need | Good Fit |
| --- | --- |
| Native macOS Kubernetes GUI | Krust |
| Claude Code on a cluster with access you approve | Krust |
| Cross-platform Kubernetes IDE | Lens, Freelens, Aptakube, Headlamp |
| Terminal-first workflows | k9s, kubectl, k9r |
| In-cluster web dashboard | Kubernetes Dashboard, Headlamp |

Read more:

- [Krust vs Lens](https://krust.io/docs/vs-lens/)
- [Krust vs Freelens](https://krust.io/docs/vs-freelens/)
- [Krust vs k9s](https://krust.io/docs/vs-k9s/)
- [Krust vs Headlamp](https://krust.io/docs/vs-headlamp/)
- [Kubernetes dashboard alternatives](https://krust.io/docs/kubernetes-dashboard-alternative/)

## Links

- Website: https://krust.io/
- Documentation: https://krust.io/docs/
- Quick start: https://krust.io/docs/quick-start/
- Features: https://krust.io/docs/features/
- Widgets: https://krust.io/widgets/
- Changelog: https://krust.io/docs/changelog/
- Pricing: https://krust.io/pricing/
- Licensing: https://krust.io/docs/licensing/
- Latest release: https://github.com/vanchonlee/homebrew-tap/releases/latest

## Repository Scope

This repository is the public home of Krust: its issue tracker and its official widget library.
Releases are published on [vanchonlee/homebrew-tap](https://github.com/vanchonlee/homebrew-tap/releases).

It is for:

- Reporting product bugs
- Requesting features and widgets
- Asking setup and usage questions
- Sharing widgets in the [widget library](widgets/)

It is not for:

- Browsing the Krust application source code
- Opening pull requests for the app itself

## Support

- Bug report: use the [bug report issue form](https://github.com/vanchonlee/krust/issues/new?template=bug_report.yml)
- Feature request: use the [feature request issue form](https://github.com/vanchonlee/krust/issues/new?template=feature_request.yml)
- Widget request: use the [widget request issue form](https://github.com/vanchonlee/krust/issues/new?template=widget_request.yml)
- Question: use the [question issue form](https://github.com/vanchonlee/krust/issues/new?template=question.yml)
- Docs: https://krust.io/docs/

## Security

Please do not open public issues for security vulnerabilities.

Report sensitive security issues to **security@krust.io**.

## License and Trademark

Krust is proprietary software with a Free tier and optional Pro plans; use of official builds is
governed by the [Terms of Service](https://krust.io/terms/). The files under
[`widgets/`](widgets/) and [`widget-dev/`](widget-dev/) are under the MIT License.

Krust and associated marks are proprietary to the Krust team.
