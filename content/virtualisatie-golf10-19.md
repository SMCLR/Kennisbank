---
id: virt-k8s-kube-prometheus-stack-monitoring
title: Kubernetes-cluster monitoren met kube-prometheus-stack, kube-state-metrics en cAdvisor
category: virtualisatie
subcategory: Kubernetes
description: Volledige observability-stack opzetten in Kubernetes met Prometheus Operator, kube-state-metrics, node-exporter, cAdvisor en Grafana.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Prometheus, Grafana, Helm]
tags: [kubernetes, monitoring, prometheus, grafana, kube-prometheus-stack, kube-state-metrics, cadvisor, servicemonitor, alertmanager, observability]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-k8s-metrics-server-kubectl-top, kubernetes-resource-requests-limits, kubernetes-probes-liveness-readiness-startup]
status: practice
errorcodes: []
source: Prometheus Operator Documentation | https://prometheus-operator.dev/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een complete, declaratieve monitoring- en alerting-stack uitrollen in een Kubernetes-cluster met de `kube-prometheus-stack` Helm-chart. Waar `metrics-server` alleen korte tijd CPU- en geheugenverbruik bijhoudt voor autoscaling, biedt deze stack langdurige tijdreeksopslag, dashboards en alerting op zowel infrastructuur- als Kubernetes-objectniveau.

## Architectuur en kernbegrippen

De `kube-prometheus-stack` combineert de Prometheus Operator met voorgeconfigureerde exporters, Alertmanager en Grafana. De Operator vertaalt Kubernetes Custom Resources zoals `ServiceMonitor`, `PodMonitor` en `PrometheusRule` automatisch naar Prometheus-scrape- en alertconfiguraties. Zo hoeven applicatieteams geen centrale `prometheus.yml` handmatig te bewerken.

| Component | Databron / taak | Voorbeeldmetrics |
| --- | --- | --- |
| Prometheus Operator | Beheert Prometheus- en Alertmanager-instanties via CRD's | `prometheus_operator_reconcile_errors_total` |
| `kube-state-metrics` | Leest de Kubernetes API-status van objecten (Pods, Deployments, Nodes) | `kube_pod_status_phase`, `kube_deployment_status_replicas_unavailable` |
| `cAdvisor` (in kubelet) | Meet daadwerkelijk CPU-, RAM-, netwerk- en schijfverbruik per container | `container_cpu_usage_seconds_total`, `container_memory_working_set_bytes` |
| `prometheus-node-exporter` | DaemonSet die Linux-kernelmetrics per host blootstelt | `node_cpu_seconds_total`, `node_filesystem_avail_bytes` |
| Alertmanager & Grafana | Groepeert en routeert alerts; visualiseert tijdreeksen in dashboards | Voorgebouwde dashboards voor API Server, etcd, CoreDNS en workloads |

## Configuratie en commando's

Voeg de officiële `prometheus-community` Helm-repository toe en installeer de stack in een eigen namespace met een aangepast `values-monitoring.yaml`-bestand:

```yaml
# values-monitoring.yaml
prometheus:
  prometheusSpec:
    retention: 15d
    storageSpec:
      volumeClaimTemplate:
        spec:
          storageClassName: fast-ssd
          accessModes: ["ReadWriteOnce"]
          resources:
            requests:
              storage: 50Gi
    serviceMonitorSelectorNilUsesHelmValues: false
grafana:
  persistence:
    enabled: true
    size: 10Gi
```

Installeer de chart en controleer de uitrol van de pods en CRD's:

```bash change admin
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install kube-prom prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace \
  -f values-monitoring.yaml
```

Om een eigen applicatie te laten scrapen definieer je een `ServiceMonitor` die op de labels van de applicatie-Service selecteert:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: web-api-metrics
  namespace: monitoring
  labels:
    release: kube-prom
spec:
  namespaceSelector:
    matchNames:
      - productie
  selector:
    matchLabels:
      app: web-api
  endpoints:
    - port: http-metrics
      path: /metrics
      interval: 30s
```

Controleer vervolgens de status van de monitoring-pods en de aangemaakte `ServiceMonitor`-objecten:

```bash safe
kubectl get pods -n monitoring
kubectl get servicemonitors -A
kubectl get prometheusrules -n monitoring
```

## Voorbeeld

Uitvoer van `kubectl get pods -n monitoring` na een geslaagde installatie:

```text output
NAME                                                     READY   STATUS    RESTARTS   AGE
alertmanager-kube-prom-kube-prometheus-alertmanager-0    2/2     Running   0          4m12s
kube-prom-grafana-6b8d7f9c4b-x9k2m                       3/3     Running   0          4m18s
kube-prom-kube-prometheus-operator-7c9f5b6d8-l4p2q       1/1     Running   0          4m18s
kube-prom-kube-state-metrics-5f9d8c7b6-w8n3r             1/1     Running   0          4m18s
kube-prom-prometheus-node-exporter-9v2k4                 1/1     Running   0          4m18s
kube-prom-prometheus-node-exporter-m7t5x                 1/1     Running   0          4m18s
prometheus-kube-prom-kube-prometheus-prometheus-0        2/2     Running   0          4m10s
```

## Veelvoorkomende fouten

- **ServiceMonitor wordt niet opgepikt**: Standaard filtert de Helm-chart op het label `release: <helm-release-naam>`. Zet `serviceMonitorSelectorNilUsesHelmValues: false` of voeg het juiste label toe aan de `ServiceMonitor`.
- **Verkeerde poortnaam in ServiceMonitor**: `endpoints[].port` verwacht de **naam** van de poort uit de Kubernetes `Service` (bijv. `http-metrics`), niet het poortnummer (`8080`).
- **Control-plane targets op `DOWN` in managed clusters**: In AKS, EKS of GKE zijn `kube-controller-manager`, `kube-scheduler` en `etcd` niet direct bereikbaar; schakel deze scrape-targets uit in `values-monitoring.yaml` om valse alerts te voorkomen.
- **Geen persistente opslag geconfigureerd**: Zonder `storageSpec` gebruikt Prometheus `emptyDir`, waardoor alle historische metrics verdwijnen bij een herstart of node-drain.

## Controle achteraf

- Alle pods in de namespace `monitoring` hebben status `Running` en alle containers zijn `READY`.
- Via `kubectl port-forward -n monitoring svc/kube-prom-kube-prometheus-prometheus 9090:9090` tonen de actieve targets onder **Status -> Targets** de status `UP`, inclusief `kube-state-metrics`, `kubelet` (cAdvisor) en `node-exporter`.
- Een PromQL-query zoals `sum(rate(container_cpu_usage_seconds_total{container!=""}[5m])) by (namespace)` geeft directe tijdreeksdata terug.

---
id: virt-k8s-metrics-server-kubectl-top
title: Kubernetes Metrics Server installeren en CPU/RAM-pieken per node en pod meten met kubectl top
category: virtualisatie
subcategory: Kubernetes
description: Kubernetes Metrics Server uitrollen, TLS-certificaatproblemen op self-managed clusters oplossen en live CPU- en RAM-verbruik analyseren met kubectl top.
kind: procedure
platform: Kubernetes
difficulty: beginner
tech: [Kubernetes, Linux]
tags: [kubernetes, metrics-server, kubectl-top, hpa, cpu, geheugen, resource-monitoring, kubelet, troubleshooting, autoscaling]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-k8s-kube-prometheus-stack-monitoring, kubernetes-resource-requests-limits, kubernetes-node-drain-onderhoud]
status: practice
errorcodes: []
source: Kubernetes Metrics Server Documentation | https://github.com/kubernetes-sigs/metrics-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De officiële Kubernetes `metrics-server` installeren en gebruiken om actueel CPU- en geheugenverbruik per node, pod en container op te vragen via `kubectl top`. Daarnaast is `metrics-server` een harde vereiste voor de *HorizontalPodAutoscaler* (HPA) en *VerticalPodAutoscaler* (VPA).

## Architectuur en kernbegrippen

`metrics-server` is een lichtgewicht, in-memory aggregator die elke 15 tot 60 seconden de Summary API van elke `kubelet` (intern gevoed door cAdvisor) uitleest. Via de Kubernetes Aggregation Layer registreert `metrics-server` het API-pad `metrics.k8s.io/v1beta1`, zodat `kubectl top` en de HPA-controller actuele waarden via de standaard API Server kunnen opvragen.

| Onderdeel | Functie | Belangrijk detail |
| --- | --- | --- |
| `metrics-server` Deployment | Scrapet elke kubelet via poort `10250` en aggregeert metrics in RAM | Geen persistente opslag; geen vervanging voor Prometheus |
| `APIService` (`v1beta1.metrics.k8s.io`) | Koppelt de Metrics API aan de Kubernetes API Server | Moet `AVAILABLE: True` tonen |
| `kubectl top node` | Toont CPU (millicores / %) en geheugen (MiB / %) per node | Berekent percentage t.o.v. `Allocatable` capaciteit |
| `kubectl top pod` | Toont verbruik per pod of container (`--containers`) | Ondersteunt sorteren op `--sort-by=cpu` of `--sort-by=memory` |

## Configuratie en commando's

Installeer de meest recente officiële release van `metrics-server` in de namespace `kube-system`:

```bash change admin
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

Op self-managed clusters (zoals kubeadm-labs) gebruiken kubelets vaak zelfondertekende certificaten, waardoor `metrics-server` geen verbinding kan maken. In test- en labomgevingen voeg je `--kubelet-insecure-tls` toe aan het Deployment (in productie schakel je in plaats daarvan `serverTLSBootstrap: true` in op elke kubelet):

```bash change admin
kubectl patch deployment metrics-server -n kube-system --type='json' \
  -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
```

Zodra de pod gereed is, meet je live resourcepieken per node, pod en individuele container:

```bash safe
kubectl top nodes --sort-by=memory
kubectl top pods -A --sort-by=cpu
kubectl top pods -n productie --containers --sort-by=memory
kubectl get apiservice v1beta1.metrics.k8s.io
```

## Voorbeeld

Uitvoer van `kubectl top nodes` en `kubectl top pods -n productie --containers`:

```text output
NAME        CPU(cores)   CPU%   MEMORY(bytes)   MEMORY%
k8s-cp01    245m         12%    1842Mi          48%
k8s-wk01    1320m        33%    5410Mi          69%
k8s-wk02    980m         24%    4290Mi          55%

POD                        CONTAINER    CPU(cores)   MEMORY(bytes)
checkout-api-6d8f9-k2m9p   app          410m         612Mi
checkout-api-6d8f9-k2m9p   istio-proxy  45m          98Mi
worker-queue-7f4c2-x8n1q   worker       790m         1420Mi
```

## Veelvoorkomende fouten

- **`error: Metrics API not available`**: De `metrics-server`-pod draait niet of de `APIService` is niet beschikbaar. Controleer `kubectl logs -n kube-system deploy/metrics-server` op TLS-fouten (`x509: cannot validate certificate`).
- **Node-IP versus DNS-naam niet bereikbaar**: Als kubelet-hostnamen niet via CoreDNS oplossen, voeg `--kubelet-preferred-address-types=InternalIP,Hostname,ExternalIP` toe aan de argumenten van `metrics-server`.
- **Verwarring tussen `workingSet` en `RSS` geheugen**: `kubectl top` toont het *working set*-geheugen (inclusief actieve page cache die niet vrijgegeven kan worden), niet alleen RSS; dit is ook de waarde waarop de OOM-killer beslist.
- **Te weinig resources voor `metrics-server` in grote clusters**: Bij clusters boven 100 nodes kan de standaard geheugenlimiet te krap zijn; verhoog `requests` en `limits` voor `metrics-server` om throttling of OOMKills te voorkomen.

## Controle achteraf

- `kubectl get apiservice v1beta1.metrics.k8s.io` geeft `AVAILABLE: True`.
- `kubectl top nodes` en `kubectl top pods -A` tonen voor elke node en draaiende pod actuele waarden zonder `<unknown>`.
- Een geconfigureerde `HorizontalPodAutoscaler` toont onder `TARGETS` actuele percentages in plaats van `<unknown>/80%`.

---
id: virt-k8s-audit-logging-api-server
title: Kubernetes API Server Audit Logging configureren om wijzigingen en toegang te traceren
category: virtualisatie
subcategory: Kubernetes
description: Audit-beleid en logrotatie inschakelen op kube-apiserver om beheeracties, Secret-toegang en ongeautoriseerde verzoeken forensisch vast te leggen.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Linux]
tags: [kubernetes, audit-logging, kube-apiserver, security, compliance, forensisch, rbac, secrets, logging, control-plane]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-kubeconfig-contexts-certificaten, virt-k8s-admission-webhooks-opa-gatekeeper, kubernetes-basisbegrippen-pods-services]
status: practice
errorcodes: []
source: Kubernetes Documentation - Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes API Server Audit Logging configureren op een control-plane node zodat elke relevante API-aanroep — wie voerde welke actie uit, op welk object, vanaf welk IP-adres en met welk resultaat — betrouwbaar wordt vastgelegd voor beveiligingsonderzoek en compliance.

## Architectuur en kernbegrippen

Elke wijziging of leesactie in Kubernetes verloopt via `kube-apiserver`. Audit logging onderschept verzoeken in vier fasen (`RequestReceived`, `ResponseStarted`, `ResponseComplete`, `Panic`) en evalueert een geordende lijst van regels in een *Audit Policy*-bestand. De eerste overeenkomende regel bepaalt het detailniveau dat naar een lokaal JSON-logbestand of een externe webhook wordt geschreven.

| Audit-niveau | Wat wordt gelogd | Typische toepassing |
| --- | --- | --- |
| `None` | Niets | Hoog-frequente read-only endpoints zoals `/healthz` en `watch`-verzoeken |
| `Metadata` | Gebruiker, tijdstip, verb, resource, namespace, bron-IP en HTTP-status | Toegang tot `Secrets` en `ConfigMaps` (zonder inhoud te lekken) |
| `Request` | Metadata plus de volledige request-payload | Mutaties (`create`, `update`, `patch`, `delete`) op werklasten en RBAC |
| `RequestResponse` | Metadata, request-payload én response-payload | Strikte forensische logging voor kritieke objecten (hoge schijfbelasting) |

## Configuratie en commando's

Maak op elke control-plane node een beleidsbestand `/etc/kubernetes/audit-policy.yaml` aan dat geheimen beschermt (`Metadata`), ruis onderdrukt (`None`) en beheerwijzigingen vastlegt (`Request`):

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages:
  - "RequestReceived"
rules:
  - level: None
    nonResourceURLs:
      - "/healthz*"
      - "/livez*"
      - "/readyz*"
      - "/version"
  - level: Metadata
    resources:
      - group: ""
        resources: ["secrets", "configmaps"]
  - level: Request
    verbs: ["create", "update", "patch", "delete"]
    resources:
      - group: ""
        resources: ["pods", "services", "serviceaccounts"]
      - group: "rbac.authorization.k8s.io"
        resources: ["roles", "rolebindings", "clusterroles", "clusterrolebindings"]
  - level: Metadata
    omitStages:
      - "RequestReceived"
```

Maak de logdirectory aan en voeg de audit-vlaggen en volume-mounts toe aan het statische pod-manifest `/etc/kubernetes/manifests/kube-apiserver.yaml`:

```bash change admin
sudo mkdir -p /var/log/kubernetes/audit
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
```

Voeg in `/etc/kubernetes/manifests/kube-apiserver.yaml` onder `spec.containers[0].command` deze vlaggen toe (inclusief `volumeMounts` en `volumes` voor `/etc/kubernetes/audit-policy.yaml` als `readOnly: true` en `/var/log/kubernetes/audit`):

```yaml
    - --audit-policy-file=/etc/kubernetes/audit-policy.yaml
    - --audit-log-path=/var/log/kubernetes/audit/audit.log
    - --audit-log-maxage=30
    - --audit-log-maxbackup=10
    - --audit-log-maxsize=100
```

Na het opslaan herstart `kubelet` de statische pod automatisch. Filter daarna recente verwijderacties of geweigerde verzoeken (HTTP `403`) uit het JSON-logbestand met `jq`:

```bash safe
sudo tail -n 50 /var/log/kubernetes/audit/audit.log | jq -c 'select(.responseStatus.code == 403 or .verb == "delete") | {time:.requestReceivedTimestamp, user:.user.username, verb:.verb, resource:.objectRef.resource, ns:.objectRef.namespace, name:.objectRef.name, code:.responseStatus.code}'
```

## Voorbeeld

Gefilterde JSON-uitvoer van een verwijderde pod en een geweigerde Secret-aanvraag:

```text output
{"time":"2026-12-10T14:22:08.412Z","user":"admin-jan@bedrijf.nl","verb":"delete","resource":"pods","ns":"productie","name":"checkout-api-6d8f9-k2m9p","code":200}
{"time":"2026-12-10T14:23:19.104Z","user":"system:serviceaccount:dev:ci-runner","verb":"get","resource":"secrets","ns":"productie","name":"db-credentials","code":403}
```

## Veelvoorkomende fouten

- **Secrets loggen op niveau `Request` of `RequestResponse`**: Hierdoor komen base64-gecodeerde wachtwoorden en certificaten in platte tekst in het auditlog terecht. Gebruik voor `secrets` altijd maximaal `Metadata`.
- **Vergeten de `hostPath`-volumes te mounten in `kube-apiserver.yaml`**: De API Server draait in een container en kan `/etc/kubernetes/audit-policy.yaml` niet lezen zonder bijbehorende `volumeMounts` en `volumes`, waardoor de API Server in een crashloop raakt.
- **Geen logrotatie instellen**: Zonder `--audit-log-maxsize` en `--audit-log-maxbackup` kan een druk cluster de `/var/log`-partitie op de control-plane binnen enkele uren volschrijven.
- **Audit-beleid maar op één control-plane node aanpassen**: In een HA-cluster met drie control-plane nodes moet het beleid en manifest identiek op alle drie de nodes staan.

## Controle achteraf

- `kubectl get pods -n kube-system -l component=kube-apiserver` toont alle API Server-pods als `Running`.
- `/var/log/kubernetes/audit/audit.log` groeit en bevat geldige JSON-regels met `apiVersion: audit.k8s.io/v1`.
- Een testactie op een Secret verschijnt met `level: "Metadata"` zonder `requestObject`- of `responseObject`-inhoud.

---
id: virt-k8s-admission-webhooks-opa-gatekeeper
title: Beleid afdwingen bij pod-creatie met ValidatingAdmissionPolicy en OPA Gatekeeper
category: virtualisatie
subcategory: Kubernetes
description: Policy-as-Code afdwingen in Kubernetes om onveilige pods (zoals privileged containers of latest-tags) automatisch te weigeren via ValidatingAdmissionPolicy en OPA Gatekeeper.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, OPA Gatekeeper, CEL]
tags: [kubernetes, admission-control, opa-gatekeeper, validatingadmissionpolicy, cel, policy-as-code, security, governance, rego, compliance]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-audit-logging-api-server, kubernetes-resource-requests-limits, kubernetes-networkpolicy-pod-isolatie]
status: practice
errorcodes: []
source: Kubernetes Documentation - Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat niet-conforme of onveilige workloads het cluster binnenkomen door beleidsregels rechtstreeks in de Kubernetes Admission-fase af te dwingen. Je leert wanneer je de ingebouwde `ValidatingAdmissionPolicy` (CEL, stabiel sinds Kubernetes 1.30) gebruikt en wanneer je kiest voor OPA Gatekeeper met Rego-templates.

## Architectuur en kernbegrippen

Nadat een API-verzoek is geauthenticeerd en geautoriseerd via RBAC, doorloopt het de Admission-keten voordat het object in `etcd` wordt opgeslagen. Eerst draaien *Mutating* webhooks (die velden mogen aanvullen), gevolgd door *Validating* policies en webhooks (die een verzoek mogen goedkeuren of afwijzen).

| Kenmerk | ValidatingAdmissionPolicy (CEL) | OPA Gatekeeper (Webhook) |
| --- | --- | --- |
| Uitvoering | In-process binnen `kube-apiserver` | Externe pods via `ValidatingWebhookConfiguration` |
| Beleidstaal | CEL (*Common Expression Language*) | Rego (`ConstraintTemplate` + `Constraint`) |
| Latency & beschikbaarheid | Minimaal; geen netwerk-hop of webhook-uitval | Extra HTTP-aanroep; vereist `failurePolicy`-keuze |
| Audit van bestaande objecten | Niet ingebouwd (alleen bij admission) | Periodieke cluster-audit met overtredingsrapporten |
| Externe data / mutatie | Alleen validatie op het object + optionele params | Ondersteunt mutatie, sync van andere objecten en rijke bibliotheken |

## Configuratie en commando's

Met de ingebouwde `ValidatingAdmissionPolicy` blokkeer je zonder extra componenten alle Deployments die containers met de `:latest`-tag of zonder expliciete tag gebruiken:

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: verbied-latest-image-tag
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
      - apiGroups: ["apps"]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["deployments"]
  validations:
    - expression: "object.spec.template.spec.containers.all(c, c.image.contains(':') && !c.image.endsWith(':latest'))"
      message: "Container-images mogen geen ':latest'-tag of ontbrekende tag gebruiken."
```

Koppel het beleid met een `ValidatingAdmissionPolicyBinding` aan specifieke namespaces (met `validationActions: [Deny]` of eerst `[Warn, Audit]` voor veilige uitrol):

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: verbied-latest-binding
spec:
  policyName: verbied-latest-image-tag
  validationActions: [Deny]
  matchResources:
    namespaceSelector:
      matchLabels:
        environment: productie
```

Wil je ook bestaande workloads auditen en herbruikbare beleidsbibliotheken inzetten, installeer dan OPA Gatekeeper via Helm en inspecteer schendingen:

```bash change admin
helm repo add gatekeeper https://open-policy-agent.github.io/gatekeeper/charts
helm repo update
helm upgrade --install gatekeeper gatekeeper/gatekeeper --namespace gatekeeper-system --create-namespace
```

Pas het beleid toe en test een niet-conforme Deployment in de namespace `productie`:

```bash change admin
kubectl apply -f validating-policy.yaml
kubectl create deployment test-nginx --image=nginx:latest -n productie
```

Inspecteer actieve policies en Gatekeeper-overtredingen:

```bash safe
kubectl get validatingadmissionpolicies,validatingadmissionpolicybindings
kubectl get constraints -A
```

## Voorbeeld

Uitvoer wanneer een gebruiker een Deployment met `nginx:latest` probeert aan te maken in een beschermde namespace:

```text output
Error from server (Forbidden): deployments.apps "test-nginx" is forbidden: ValidatingAdmissionPolicy 'verbied-latest-image-tag' with binding 'verbied-latest-binding' denied request: Container-images mogen geen ':latest'-tag of ontbrekende tag gebruiken.
```

## Veelvoorkomende fouten

- **`kube-system` per ongeluk meenemen in de scope**: Als een strenge policy of een falende webhook (`failurePolicy: Fail`) ook op `kube-system` van toepassing is, kunnen kritieke systeem-pods (zoals CoreDNS of CNI) niet meer opnieuw starten. Sluit systeem-namespaces altijd expliciet uit via `namespaceSelector`.
- **Direct op `Deny` zetten in productie**: Zonder voorafgaande `Warn`- of `dryrun`-fase breken bestaande CI/CD-pipelines direct bij de eerstvolgende rollout.
- **Init-containers vergeten in CEL-expressies**: Een regel die alleen `spec.containers` controleert, laat `spec.initContainers` en `ephemeralContainers` ongemoeid.
- **Webhook-deadlock bij node-uitval**: Draai OPA Gatekeeper altijd met minimaal 2 replica's en een `PodDisruptionBudget` zodat een node-drain de admission-keten niet blokkeert.

## Controle achteraf

- `kubectl create deployment test-ok --image=nginx:1.27.3 -n productie --dry-run=server` slaagt zonder foutmelding.
- `kubectl create deployment test-fail --image=nginx:latest -n productie --dry-run=server` wordt geblokkeerd met de geconfigureerde foutmelding.
- In `gatekeeper-system` draaien de controller-manager en audit-pods met status `Running`.

---
id: virt-k8s-kubeconfig-contexts-certificaten
title: Meerdere Kubernetes-clusters veilig beheren in ~/.kube/config met contexts en kortlevende OIDC-tokens
category: virtualisatie
subcategory: Kubernetes
description: Meerdere Kubernetes-clusters gestructureerd beheren via kubeconfig-contexts, gescheiden configuratiebestanden en kortlevende OIDC-authenticatie zonder statische admin-certificaten.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, OIDC, kubectl]
tags: [kubernetes, kubeconfig, contexts, oidc, kubelogin, certificaten, security, multi-cluster, rbac, authenticatie]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-audit-logging-api-server, kubernetes-basisbegrippen-pods-services, kubernetes-node-drain-onderhoud]
status: practice
errorcodes: []
source: Kubernetes Documentation - Organizing Cluster Access Using kubeconfig Files | https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veilig en foutloos schakelen tussen ontwikkel-, acceptatie- en productieclusters vanuit één werkstation. Door aparte kubeconfig-bestanden te combineren via `KUBECONFIG` en kortlevende OIDC-tokens te gebruiken in plaats van een gedeeld `cluster-admin`-clientcertificaat, beperk je zowel menselijke fouten als het risico bij een gelekte configuratie.

## Architectuur en kernbegrippen

Een `kubeconfig`-bestand koppelt drie secties aan elkaar: `clusters` (API-serveradres en CA-certificaat), `users` (authenticatiemethode zoals OIDC exec-plugin of clientcertificaat) en `contexts` (de combinatie van één cluster, één gebruiker en een standaard namespace).

| Sectie / mechanisme | Functie | Beveiligingsrichtlijn |
| --- | --- | --- |
| `clusters` | Bevat `server`-URL en `certificate-authority-data` | Gebruik nooit `insecure-skip-tls-verify: true` in productie |
| `users` (clientcertificaat) | Statisch X.509-certificaat met vaste geldigheid | Moeilijk in te trekken; alleen voor noodtoegang (*break-glass*) |
| `users` (`exec` + OIDC) | Haalt dynamisch kortlevende JWT-tokens op via IdP (Entra ID, Keycloak) | Voorkeursmethode: ondersteunt MFA, groeps-RBAC en centrale intrekking |
| `contexts` | Bindt cluster + user + default namespace | Geef productie-contexts een duidelijke naam zoals `prod-eu-west` |

## Configuratie en commando's

Bewaar elk cluster in een eigen bestand met strikte bestandsrechten (`0600`) en laad ze samen via de omgevingsvariabele `KUBECONFIG`:

```bash change admin
mkdir -p ~/.kube/configs
chmod 700 ~/.kube ~/.kube/configs
chmod 600 ~/.kube/configs/*.yaml
export KUBECONFIG="$HOME/.kube/configs/dev.yaml:$HOME/.kube/configs/prod.yaml"
```

Configureer een `user`-blok met de `oidc-login` (`kubelogin`) exec-plugin zodat `kubectl` automatisch via de browser een kortlevend OIDC-token ophaalt en vernieuwt:

```yaml
apiVersion: v1
kind: Config
clusters:
  - name: prod-eu-west
    cluster:
      server: https://k8s-prod.bedrijf.intern:6443
      certificate-authority: /home/beheerder/.kube/certs/prod-ca.crt
contexts:
  - name: prod-eu-west
    context:
      cluster: prod-eu-west
      user: oidc-beheerder
      namespace: default
current-context: prod-eu-west
users:
  - name: oidc-beheerder
    user:
      exec:
        apiVersion: client.authentication.k8s.io/v1beta1
        command: kubectl
        args:
          - oidc-login
          - get-token
          - --oidc-issuer-url=https://sso.bedrijf.intern/realms/infra
          - --oidc-client-id=kubernetes-cli
```

Schakel bewust tussen contexts en controleer altijd eerst op welk cluster en met welke rechten je werkt:

```bash safe
kubectl config get-contexts
kubectl config current-context
kubectl auth whoami
kubectl auth can-i delete pods -n productie
```

Om van context of standaard namespace te wisselen:

```bash change admin
kubectl config use-context dev-eu-west
kubectl config set-context --current --namespace=staging
```

## Voorbeeld

Uitvoer van `kubectl config get-contexts` en `kubectl auth whoami`:

```text output
CURRENT   NAME           CLUSTER        AUTHINFO         NAMESPACE
          dev-eu-west    dev-eu-west    oidc-beheerder   staging
*         prod-eu-west   prod-eu-west   oidc-beheerder   default

ATTRIBUTE   VALUE
Username    oidc:jan.jansen@bedrijf.nl
Groups      [oidc:k8s-platform-admins system:authenticated]
```

## Veelvoorkomende fouten

- **Commando uitvoeren in het verkeerde cluster**: Doordat `current-context` globaal in de kubeconfig staat, kan een `kubectl delete` in een ander terminalvenster op productie belanden. Toon de actieve context in je shell-prompt of gebruik `--context=dev-eu-west` expliciet bij wijzigingen.
- **Te ruime bestandsrechten op kubeconfig**: Als `~/.kube/config` leesbaar is voor anderen (`0644`), waarschuwt Helm (`WARNING: Kubernetes configuration file is group-readable`) en kunnen lokale gebruikers tokens of sleutels stelen. Zet altijd `chmod 600`.
- **Verlopen kubeadm `admin.conf`-certificaat**: Standaard vervallen kubeadm-clientcertificaten na 1 jaar. Gebruik OIDC voor dagelijks beheer en bewaak certificaatvervaldata via `kubeadm certs check-expiration`.
- **`KUBECONFIG` met verkeerde scheidingsteken op Windows**: Op Linux/macOS scheid je paden met een dubbele punt (`:`), maar op Windows PowerShell met een puntkomma (`;`).

## Controle achteraf

- `ls -l ~/.kube/configs/` toont rechten `-rw-------` (`600`) op elk configuratiebestand.
- `kubectl auth whoami` toont je persoonlijke OIDC-gebruikersnaam en verwachte groepen in plaats van `kubernetes-admin`.
- `kubectl config view --minify` toont uitsluitend het actief geselecteerde cluster zonder ingebedde statische privésleutels.

---
id: virt-k8s-dns-ndots-externalname-tuning
title: CoreDNS-belasting verlagen door ndots:5 te begrijpen en FQDN's met trailing dot te gebruiken
category: virtualisatie
subcategory: Kubernetes
description: Overbodige DNS-lookups en CoreDNS-latency verhelpen door de werking van ndots:5 in /etc/resolv.conf, trailing dots en NodeLocal DNSCache gericht af te stemmen.
kind: troubleshooting
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, CoreDNS, Linux]
tags: [kubernetes, coredns, dns, ndots, resolv-conf, fqdn, externalname, latency, networking, performance]
wp: [B1-K2-W2, P2-K1-W2]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-kube-prometheus-stack-monitoring]
status: practice
errorcodes: []
source: Kubernetes Documentation - DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hoge CPU-belasting op CoreDNS, intermitterende DNS-timeouts en verhoogde applicatielatency oplossen. Standaard genereert elke pod met `dnsPolicy: ClusterFirst` door `options ndots:5` tot wel vier onnodige zoekdomein-queries (NXDOMAIN) per externe domeinnaam voordat het echte externe adres wordt opgevraagd.

## Architectuur en kernbegrippen

In een pod bevat `/etc/resolv.conf` standaard drie zoekdomeinen (`<ns>.svc.cluster.local`, `svc.cluster.local`, `cluster.local`) en `options ndots:5`. Bevat een opgevraagde hostnaam **minder dan 5 punten** (zoals `api.stripe.com` met 2 punten), dan plakt de resolver eerst elk zoekdomein achter de naam. Pas als die allemaal `NXDOMAIN` teruggeven, volgt de absolute query. Omdat veel applicaties zowel IPv4 (`A`) als IPv6 (`AAAA`) opvragen, levert één externe aanroep al snel 8 tot 10 DNS-pakketten op.

| Strategie | Hoe het werkt | Voordeel / aandachtspunt |
| --- | --- | --- |
| Trailing dot (`api.extern.nl.`) | Een punt aan het eind markeert een FQDN en slaat zoekdomeinen over | Direct 1 lookup; controleer of TLS/HTTP-clients de punt in de `Host`-header correct afhandelen |
| `ndots: 2` in `dnsConfig` | Hostnamen met 2 of meer punten worden direct absoluut opgevraagd | Korte namen (`redis`) en `redis.ns` blijven werken; grote daling in CoreDNS-QPS |
| `Service` type `ExternalName` | CoreDNS geeft een `CNAME`-record terug voor een interne servicenaam | Handig voor abstraheren van externe SaaS-eindpunten, maar gebruikt geen kube-proxy |
| NodeLocal DNSCache | Draait een lokale DNS-cache als DaemonSet op elke node | Vermindert conntrack-uitputting en netwerk-hops naar centrale CoreDNS-pods |

## Configuratie en commando's

Inspecteer eerst `/etc/resolv.conf` in een draaiende pod en meet hoeveel lookups een externe hostnaam genereert:

```bash safe
kubectl exec -n productie deploy/checkout-api -- cat /etc/resolv.conf
kubectl logs -n kube-system -l k8s-app=kube-dns --tail=50
```

Verlaag `ndots` naar `2` in het Pod-template van een Deployment dat veel externe API's aanroept (zo blijft `service-naam` en `service-naam.namespace` via search-domeinen werken, terwijl `api.leverancier.nl` direct als externe FQDN wordt opgelost):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payment-gateway
  namespace: productie
spec:
  replicas: 2
  selector:
    matchLabels:
      app: payment-gateway
  template:
    metadata:
      labels:
        app: payment-gateway
    spec:
      dnsPolicy: ClusterFirst
      dnsConfig:
        options:
          - name: ndots
            value: "2"
          - name: single-request-reopen
      containers:
        - name: gateway
          image: registry.bedrijf.intern/payment-gateway:2.4.1
          env:
            - name: PSP_HOST
              value: "api.betaalprovider.nl."
```

Voor het netjes abstraheren van een externe database of SaaS-dienst gebruik je een `ExternalName`-Service:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: externe-mailrelay
  namespace: productie
spec:
  type: ExternalName
  externalName: smtp.mailprovider.nl
```

Controleer de CoreDNS-configuratie en het aantal NXDOMAIN-antwoorden in het cluster:

```bash safe
kubectl get configmap coredns -n kube-system -o yaml
kubectl top pods -n kube-system -l k8s-app=kube-dns
```

## Voorbeeld

Verschil in `/etc/resolv.conf` en het aantal DNS-antwoorden na aanpassing van `ndots:5` naar `ndots:2`:

```text output
# Voorheen (ndots:5) -> 4 lookups voor api.betaalprovider.nl:
1. api.betaalprovider.nl.productie.svc.cluster.local -> NXDOMAIN
2. api.betaalprovider.nl.svc.cluster.local           -> NXDOMAIN
3. api.betaalprovider.nl.cluster.local               -> NXDOMAIN
4. api.betaalprovider.nl.                            -> NOERROR (203.0.113.42)

# Na aanpassing (ndots:2) in /etc/resolv.conf:
search productie.svc.cluster.local svc.cluster.local cluster.local
nameserver 10.96.0.10
options ndots:2 single-request-reopen
# Resultaat: 1 directe lookup -> NOERROR (203.0.113.42)
```

## Veelvoorkomende fouten

- **`ndots: 1` instellen terwijl workloads `service.namespace` gebruiken**: Met `ndots: 1` wordt `db.productie` (1 punt) direct extern opgevraagd en niet meer aangevuld met `.svc.cluster.local`, waardoor interne verbindingen falen. Gebruik minimaal `ndots: 2` als je `service.namespace` gebruikt.
- **Trailing dot breekt TLS SNI of HTTP-routers**: Sommige proxy's, WAF's of oudere HTTP-bibliotheken sturen `Host: api.voorbeeld.nl.` letterlijk mee en krijgen dan een `404` of certificaatfout. Test trailing dots altijd per clientbibliotheek.
- **Vergeten dat `ExternalName` alleen een DNS-CNAME is**: Een `ExternalName`-Service werkt niet met `NetworkPolicy`-selectoren op Service-niveau en herschrijft geen HTTP `Host`-headers.
- **CoreDNS-cache en replicas te laag laten staan**: Schaal CoreDNS naar minimaal 2 replica's op verschillende nodes (via `topologySpreadConstraints`) en verifieer dat de `cache 30`-plugin actief is in de Corefile.

## Controle achteraf

- `kubectl exec <pod> -- cat /etc/resolv.conf` toont `options ndots:2`.
- In Prometheus/Grafana daalt het percentage `coredns_dns_responses_total{rcode="NXDOMAIN"}` drastisch ten opzichte van `NOERROR`.
- Zowel interne korte namen (`redis.productie`) als externe domeinen (`api.betaalprovider.nl`) lossen zonder fouten en met lagere responstijd op.

---
id: virt-k8s-priorityclass-preemption-workloads
title: Kritieke pods voorrang geven bij resourceschaarste met PriorityClass en preemption
category: virtualisatie
subcategory: Kubernetes
description: Scheduling-prioriteit en gecontroleerde preemption configureren met PriorityClass zodat bedrijfskritische workloads altijd voorrang krijgen op batch- en testpods.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes]
tags: [kubernetes, priorityclass, preemption, scheduler, resource-management, qos, multi-tenancy, workload-isolation, stability, resourcequota]
wp: [B1-K2-W1, P2-K1-W2]
related: [kubernetes-resource-requests-limits, virt-k8s-topology-spread-constraints, kubernetes-node-drain-onderhoud]
status: practice
errorcodes: []
source: Kubernetes Documentation - Pod Priority and Preemption | https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zorgen dat kritieke productie-workloads (zoals ingress-controllers, databases of betaal-API's) bij geheugen- of CPU-schaarste altijd als eerste worden ingepland, en indien nodig minder belangrijke pods (zoals rapportage-jobs of dev-workloads) netjes mogen verdringen (*preemption*).

## Architectuur en kernbegrippen

Een `PriorityClass` is een cluster-breed (niet-namespaced) object dat een naam koppelt aan een geheel getal (`value`). Hoe hoger het getal, hoe hoger de prioriteit in de wachtrij van `kube-scheduler`. Wanneer een hoge-prioriteitspod niet op een node past, zoekt de scheduler een node waar het beëindigen van een of meer lagere-prioriteitspods voldoende ruimte vrijmaakt.

| PriorityClass / veld | Waarde / gedrag | Toepassing |
| --- | --- | --- |
| `system-cluster-critical` | `2000000000` (ingebouwd) | CoreDNS, Calico/Cilium, CSI-controllers |
| `system-node-critical` | `2000001000` (ingebouwd) | `kube-proxy`, CNI-node-agents, kritieke DaemonSets |
| Eigen gebruikersklassen | `0` t/m `1000000000` | Bijv. `prod-kritiek` (`100000`), `prod-standaard` (`50000`), `batch-laag` (`10000`) |
| `preemptionPolicy: PreemptLowerPriority` | Standaard; mag lagere pods verdringen | Kritieke productie-API's en stateful databases |
| `preemptionPolicy: Never` | Krijgt voorrang in de wachtrij, maar verdringt niets | Belangrijke batch-jobs die lopende pods niet mogen afbreken |

## Configuratie en commando's

Definieer drie duidelijke `PriorityClass`-niveaus met `globalDefault: true` op de middelste of laagste klasse zodat pods zonder expliciete prioriteit voorspelbaar gedrag vertonen:

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: prod-kritiek
value: 100000
globalDefault: false
preemptionPolicy: PreemptLowerPriority
description: "Bedrijfskritische productie-workloads die lagere pods mogen verdringen."
```

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: batch-laag
value: 10000
globalDefault: false
preemptionPolicy: Never
description: "Verwerkbare batch- en ontwikkelworkloads die verdrongen mogen worden."
```

Koppel de prioriteit aan een Deployment via `spec.template.spec.priorityClassName` en beperk misbruik in een multi-tenant namespace met een `ResourceQuota`:

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: blokkeer-kritieke-prioriteit-in-dev
  namespace: development
spec:
  hard:
    pods: "0"
  scopeSelector:
    matchExpressions:
      - operator: In
        scopeName: PriorityClass
        values: ["prod-kritiek"]
```

Pas de manifesten toe en controleer de actieve klassen en scheduling-events:

```bash change admin
kubectl apply -f priorityclasses.yaml
kubectl apply -f dev-quota.yaml
```

```bash safe
kubectl get priorityclasses
kubectl get pods -A -o custom-columns=NS:.metadata.namespace,POD:.metadata.name,PRIORITY:.spec.priorityClassName,VAL:.spec.priority
kubectl get events -A --field-selector reason=Preempted
```

## Voorbeeld

Uitvoer van `kubectl get priorityclasses` en een geregistreerd preemption-event:

```text output
NAME                      VALUE        GLOBAL-DEFAULT   AGE
batch-laag                10000        false            2m
prod-kritiek              100000       false            2m
system-cluster-critical   2000000000   false            45d
system-node-critical      2000001000   false            45d

NAMESPACE   LAST SEEN   TYPE     REASON      OBJECT                      MESSAGE
dev         18s         Normal   Preempted   pod/report-job-7f9b2-x4m1p  Preempted by productie/checkout-api-6d8f9-k2m9p on node k8s-wk01
```

## Veelvoorkomende fouten

- **Gebruikerspods op `system-cluster-critical` zetten**: Hierdoor kunnen applicatiepods kritieke infrastructuurpods zoals CoreDNS of storage-drivers verdringen. Houd gebruikersklassen altijd onder `1000000000`.
- **Geen `ResourceQuota` per `PriorityClass` in multi-tenant clusters**: Zonder quotum kan elk team `priorityClassName: prod-kritiek` in zijn eigen manifest zetten, waardoor de hele prioritering waardeloos wordt.
- **Verwarring tussen Scheduling-preemption en Kubelet-eviction**: `PriorityClass` stuurt de scheduler én helpt kubelet bij node-pressure, maar voorkomt niet dat een pod zonder geheugenlimiet door de Linux OOM-killer wordt beëindigd. Combineer `PriorityClass` altijd met juiste `requests` en `limits` (`Guaranteed` QoS).
- **Vergeten van `PodDisruptionBudget` (PDB)**: Preemption respecteert PDB's zoveel mogelijk (*best-effort*), maar als er geen andere node beschikbaar is kan een hoge-prioriteitspod een PDB alsnog doorbreken.

## Controle achteraf

- `kubectl get priorityclasses` toont de eigen klassen met de juiste numerieke waarden en maximaal één `globalDefault: true`.
- Een poging om een pod met `priorityClassName: prod-kritiek` in namespace `development` te starten wordt geweigerd door de `ResourceQuota`.
- Kritieke pods tonen via `kubectl describe pod` de verwachte `Priority Class Name` en numerieke `Priority`.

---
id: virt-k8s-topology-spread-constraints
title: Pods gelijkmatig spreiden over Availability Zones en racks met topologySpreadConstraints
category: virtualisatie
subcategory: Kubernetes
description: Hoge beschikbaarheid afdwingen door pod-replica's gebalanceerd te verdelen over foutdomeinen zoals zones, racks en nodes met topologySpreadConstraints.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes]
tags: [kubernetes, topologyspreadconstraints, high-availability, scheduler, availability-zones, anti-affinity, failover, multi-az, pods, resilience]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-k8s-priorityclass-preemption-workloads, kubernetes-node-drain-onderhoud, kubernetes-deployment-rollout-rollback]
status: practice
errorcodes: []
source: Kubernetes Documentation - Pod Topology Spread Constraints | https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat alle replica's van een kritieke applicatie op één enkele node, één fysiek rack of binnen één Availability Zone belanden. Met `topologySpreadConstraints` dwing je een gelijkmatige verdeling af die schaalbaarder en flexibeler is dan klassieke `podAntiAffinity`.

## Architectuur en kernbegrippen

`kube-scheduler` groepeert nodes op basis van een gekozen node-label (`topologyKey`), zoals `topology.kubernetes.io/zone` of `kubernetes.io/hostname`. Per domein telt de scheduler hoeveel overeenkomende pods (`labelSelector`) er al draaien en bewaakt dat het verschil (*skew*) tussen het drukste en het rustigste domein niet groter wordt dan `maxSkew`.

| Parameter | Functie | Aanbevolen waarde |
| --- | --- | --- |
| `maxSkew` | Maximaal toegestaan verschil in aantal pods tussen twee topologiedomeinen | `1` voor strakke balans |
| `topologyKey` | Node-label dat het foutdomein definieert | `topology.kubernetes.io/zone` en/of `kubernetes.io/hostname` |
| `whenUnsatisfiable` | Gedrag als aan `maxSkew` niet voldaan kan worden | `DoNotSchedule` (hard) of `ScheduleAnyway` (voorkeur) |
| `labelSelector` | Selecteert welke pods worden meegeteld in de verdeling | Gelijk aan de pod-labels van het Deployment |
| `matchLabelKeys` | Voorkomt dat oude en nieuwe ReplicaSet-pods elkaar tijdens een rollout verstoren | `[pod-template-hash]` (stabiel sinds Kubernetes 1.27) |

## Configuratie en commando's

Controleer eerst welke topologielabels op je worker-nodes aanwezig zijn (in on-premises clusters kun je bijvoorbeeld een eigen label `topology.bedrijf.nl/rack` toevoegen):

```bash safe
kubectl get nodes --show-labels
kubectl get nodes -L topology.kubernetes.io/zone,kubernetes.io/hostname
```

Voeg twee gecombineerde `topologySpreadConstraints` toe aan een Deployment: harde spreiding over zones (`DoNotSchedule`) en voorkeursspreiding over losse nodes (`ScheduleAnyway`):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-frontend
  namespace: productie
spec:
  replicas: 6
  selector:
    matchLabels:
      app: web-frontend
  template:
    metadata:
      labels:
        app: web-frontend
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: web-frontend
          matchLabelKeys:
            - pod-template-hash
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app: web-frontend
          matchLabelKeys:
            - pod-template-hash
      containers:
        - name: frontend
          image: registry.bedrijf.intern/web-frontend:3.1.0
          resources:
            requests:
              cpu: "250m"
              memory: "256Mi"
```

Rol het Deployment uit en controleer de verdeling van de pods over nodes en zones:

```bash change admin
kubectl apply -f web-frontend-deployment.yaml
kubectl rollout status deployment/web-frontend -n productie
```

```bash safe
kubectl get pods -n productie -l app=web-frontend -o wide
```

## Voorbeeld

Verdeling van 6 replica's over 3 zones (elk 2 pods) en 6 verschillende worker-nodes:

```text output
NAME                            READY   STATUS    RESTARTS   AGE   IP            NODE
web-frontend-7b9d4c6f8-2k8m9    1/1     Running   0          42s   10.244.1.14   wk-az1-01
web-frontend-7b9d4c6f8-5p3q1    1/1     Running   0          42s   10.244.2.19   wk-az1-02
web-frontend-7b9d4c6f8-8v7x2    1/1     Running   0          42s   10.244.3.11   wk-az2-01
web-frontend-7b9d4c6f8-9r4n6    1/1     Running   0          42s   10.244.4.22   wk-az2-02
web-frontend-7b9d4c6f8-c6t8w    1/1     Running   0          42s   10.244.5.15   wk-az3-01
web-frontend-7b9d4c6f8-m2j5z    1/1     Running   0          42s   10.244.6.18   wk-az3-02
```

## Veelvoorkomende fouten

- **Pods blijven `Pending` bij een zone-uitval door `DoNotSchedule`**: Als één van drie zones volledig uitvalt, kan een nieuwe replica met `maxSkew: 1` en `DoNotSchedule` niet in de twee overgebleven zones worden gepland omdat de uitgevallen zone nog als 0 wordt geteld (als er nog nodes met het zonelabel bestaan). Overweeg `ScheduleAnyway` of `nodeTaintsPolicy: Honor` in combinatie met taints.
- **`matchLabelKeys: [pod-template-hash]` vergeten**: Tijdens een rolling update tellen oude én nieuwe pods mee in dezelfde `labelSelector`, wat kan leiden tot een scheve verdeling zodra de oude ReplicaSet wordt opgeruimd.
- **Ontbrekende topologielabels op nieuwe nodes**: Nodes zonder het opgegeven `topologyKey`-label worden bij `DoNotSchedule` compleet overgeslagen. Borg node-labeling in je cluster-provisioning (Ansible, Cluster API of cloud-provider).
- **Vergeten dat `topologySpreadConstraints` niet automatisch herbalanceert**: Als een zone later terugkomt of wordt bijgeplaatst, verplaatst Kubernetes lopende pods niet vanzelf; gebruik hiervoor eventueel de Kubernetes `descheduler`.

## Controle achteraf

- `kubectl get pods -n productie -l app=web-frontend -o wide` laat zien dat het verschil tussen zones maximaal 1 pod bedraagt.
- Geen enkele pod blijft hangen in status `Pending` met reden `FailedScheduling`.
- Bij een gesimuleerde `kubectl drain` van één node neemt een andere node de pod over zonder dat alle replica's op één host samenkomen.

---
id: virt-k8s-init-containers-sidecar-containers
title: Init containers en native Sidecar containers (Kubernetes 1.29+) gebruiken voor opstartvolgorde en proxies
category: virtualisatie
subcategory: Kubernetes
description: Betrouwbare opstartvolgorde en sidecar-levenscyclus (zoals log-collectors en service-mesh proxies) configureren met initContainers en native sidecars met restartPolicy Always.
kind: concept
platform: Kubernetes 1.29+
difficulty: gemiddeld
tech: [Kubernetes, Containers]
tags: [kubernetes, init-containers, sidecar-containers, restartpolicy, pods, jobs, probes, lifecycle, proxies, kubernetes-1-29]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-probes-liveness-readiness-startup, kubernetes-basisbegrippen-pods-services, kubernetes-statefulset-stabiele-identiteit]
status: practice
errorcodes: []
source: Kubernetes Documentation - Sidecar Containers | https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe je opstartafhankelijkheden (zoals databasemigraties of configuratie ophalen) scheidt met `initContainers` en hoe je vanaf Kubernetes 1.29 **native sidecar containers** gebruikt voor ondersteunende processen (proxies, log-shippers, secret-agents) zonder dat Kubernetes `Jobs` blijven hangen of de hoofdapplicatie te vroeg start.

## Architectuur en kernbegrippen

Vóór Kubernetes 1.29 draaiden sidecars als gewone containers in `spec.containers`. Dat gaf twee beruchte problemen: de hoofdapplicatie startte vaak voordat de netwerkproxy klaar was, en bij een `Job` eindigde de pod nooit omdat de sidecar bleef draaien. Een **native sidecar** wordt gedefinieerd onder `spec.initContainers` met `restartPolicy: Always`. Kubelet start deze op volgorde, wacht tot de `startupProbe` slaagt, laat de sidecar doorlopen tijdens de volledige levensduur van de hoofdcontainer en stopt de sidecar pas nádat alle hoofdcontainers zijn afgesloten.

| Type container | Locatie in Pod-spec | `restartPolicy` | Levenscyclus |
| --- | --- | --- | --- |
| Reguliere Init Container | `spec.initContainers` | Niet gezet | Draait sequentieel tot exitcode `0` vóór de hoofdcontainers starten |
| Native Sidecar Container | `spec.initContainers` | `Always` | Start vóór hoofdcontainers, blijft draaien naast hoofdcontainers, stopt als laatste |
| Hoofdcontainer (App) | `spec.containers` | Op Pod-niveau | Start pas nadat alle voorafgaande init- en sidecar-containers gereed zijn |

## Configuratie en commando's

In onderstaande `Job` haalt een reguliere init-container eerst configuratie op, start daarna een native sidecar-proxy (met `startupProbe`), en voert ten slotte de hoofdcontainer de batchtaak uit. Zodra `batch-taak` eindigt, beëindigt kubelet de sidecar automatisch zodat de Job de status `Completed` bereikt:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: dagelijkse-export
  namespace: productie
spec:
  template:
    spec:
      restartPolicy: OnFailure
      initContainers:
        - name: wacht-op-db
          image: busybox:1.36
          command: ["sh", "-c", "until nc -z postgres.productie.svc 5432; do sleep 2; done"]
        - name: cloud-sql-proxy
          image: gcr.io/cloud-sql-connectors/cloud-sql-proxy:2.14.0
          restartPolicy: Always
          args: ["--health-check", "--http-port=9090", "project:region:instance"]
          startupProbe:
            httpGet:
              path: /startup
              port: 9090
            periodSeconds: 2
            failureThreshold: 15
      containers:
        - name: batch-taak
          image: registry.bedrijf.intern/export-worker:1.8.0
          command: ["/app/run-export"]
```

Pas het manifest toe en volg de opstartvolgorde en containerstatussen:

```bash change admin
kubectl apply -f dagelijkse-export-job.yaml
```

```bash safe
kubectl get pods -n productie -l job-name=dagelijkse-export
kubectl describe pod -n productie -l job-name=dagelijkse-export
kubectl logs -n productie -l job-name=dagelijkse-export -c cloud-sql-proxy
```

## Voorbeeld

Statusoverzicht tijdens en na voltooiing van de Job met een native sidecar:

```text output
# Tijdens uitvoering: init 1/1 klaar, sidecar en app draaien samen
NAME                      READY   STATUS      RESTARTS   AGE
dagelijkse-export-7m2k9   2/2     Running     0          14s

# Na afloop van batch-taak: sidecar netjes afgesloten door kubelet
NAME                      READY   STATUS      RESTARTS   AGE
dagelijkse-export-7m2k9   0/2     Completed   0          58s
```

## Veelvoorkomende fouten

- **`startupProbe` vergeten op een native sidecar**: Zonder `startupProbe` beschouwt kubelet de sidecar als gestart zodra het proces is aangemaakt, nog voordat de proxy daadwerkelijk op zijn poort luistert.
- **Native sidecars gebruiken op Kubernetes < 1.28**: De feature `SidecarContainers` is vanaf 1.29 standaard ingeschakeld (bèta) en stabiel vanaf 1.33. Op oudere clusters wordt `restartPolicy` op container-niveau geweigerd door de API Server.
- **Te krappe resource-berekening voor de Pod**: De totale `requests` van een pod tellen de `requests` van een native sidecar **op** bij die van de hoofdcontainers (anders dan bij een reguliere init-container, waar alleen het maximum telt).
- **Oneindige lus in een reguliere init-container zonder timeout**: Als een afhankelijke dienst onbereikbaar is, blijft de pod oneindig in `Init:0/1` hangen. Voeg duidelijke logging en indien nodig een `activeDeadlineSeconds` toe.

## Controle achteraf

- `kubectl describe pod` toont de sidecar onder `Init Containers` met `Restart Policy: Always` en `Started: true`.
- De hoofdcontainer start aantoonbaar pas nádat de `startupProbe` van de sidecar is geslaagd (controleer timestamps in `kubectl describe pod`).
- Een `Job` met native sidecar bereikt na afloop van de hoofdcontainer automatisch de status `Completed`.

---
id: virt-k8s-backup-disaster-recovery-strategie
title: Complete Kubernetes DR-strategie: GitOps-manifesten, etcd-snapshots en Velero PV-back-ups combineren
category: virtualisatie
subcategory: Kubernetes
description: Een gelaagde Disaster Recovery-strategie voor Kubernetes ontwerpen en testen door GitOps, etcd-snapshots en Velero-volume-back-ups te combineren.
kind: reference
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, etcd, Velero, GitOps]
tags: [kubernetes, disaster-recovery, backup, etcd, velero, gitops, restore, rpo, rto, persistent-volumes]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-pvc-storageclass-diagnose, kubernetes-statefulset-stabiele-identiteit, kubernetes-deployment-rollout-rollback]
status: practice
errorcodes: []
source: Velero Documentation | https://velero.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een waterdichte Disaster Recovery (DR)-strategie inrichten voor Kubernetes-productieclusters. Een enkele back-uptool is zelden voldoende: `etcd` bewaart alleen clusterstatus (geen Persistent Volume-data), GitOps herstelt alleen declaratieve manifesten, en Velero overbrugt de kloof door zowel Kubernetes-objecten als persistente schijven en snapshots te beveiligen.

## Architectuur en kernbegrippen

Een volwassen Kubernetes DR-architectuur combineert drie complementaire lagen, elk met een eigen hersteldoel (RPO/RTO) en faalscenario:

| DR-laag | Wat wordt opgeslagen | Dekking van faalscenario's | Beperking |
| --- | --- | --- | --- |
| GitOps (Argo CD / Flux) | Alle YAML-manifesten, Helm-values en RBAC in Git | Cluster herbouwen, configuratiefouten terugdraaien | Bevat geen applicatiedata uit PVC's of dynamische Secrets |
| `etcd`-snapshot | Volledige key-value staat van de Kubernetes API Server | Corrupte control-plane, per ongeluk verwijderde namespaces/CRD's | Bevat géén PV-data; restore zet het hele cluster terug naar één tijdstip |
| Velero + CSI-snapshots / Kopia | Namespaced objecten + Persistent Volume snapshots naar S3 | Granulair herstel van één namespace of PVC, migratie naar nieuw cluster | Vereist consistente applicatie-hooks (bijv. `fsfreeze` of database-dump) voor drukke DB's |

## Configuratie en commando's

Maak een geautomatiseerde, versleutelde `etcd`-snapshot op een control-plane node en verifieer direct de integriteit van het snapshot-bestand:

```bash change admin
ETCDCTL_API=3 etcdctl snapshot save /var/backups/etcd/snapshot-$(date +%F-%H%M).db \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key
```

```bash safe
ETCDCTL_API=3 etcdctl snapshot status /var/backups/etcd/snapshot-2026-12-10-0200.db --write-out=table
```

Plan in Velero een dagelijkse back-up van de namespace `productie` inclusief volume-snapshots (met 30 dagen retentie) en test een restore naar een aparte herstel-namespace (`productie-dr-test`) zonder productie te raken:

```bash change admin
velero schedule create dagelijks-productie \
  --schedule="0 2 * * *" \
  --include-namespaces productie \
  --snapshot-volumes=true \
  --ttl 720h0m0s
```

Voer een periodieke DR-hersteloefening uit door de laatste back-up in een geïsoleerde test-namespace terug te zetten en de status te controleren:

```bash change admin
velero restore create dr-oefening-2026-12 \
  --from-backup dagelijks-productie-20261210020000 \
  --namespace-mappings productie:productie-dr-test
```

```bash safe
velero backup get
velero restore describe dr-oefening-2026-12 --details
kubectl get pods,pvc -n productie-dr-test
```

## Voorbeeld

Uitvoer van `etcdctl snapshot status` en `velero backup get`:

```text output
+----------+----------+------------+------------+
|   HASH   | REVISION | TOTAL KEYS | TOTAL SIZE |
+----------+----------+------------+------------+
| 8a4f2c19 |   482910 |       2841 |      46 MB |
+----------+----------+------------+------------+

NAME                                   STATUS      ERRORS   WARNINGS   CREATED                         EXPIRES   STORAGE LOCATION
dagelijks-productie-20261210020000     Completed   0        0          2026-12-10 02:00:02 +0100 CET   29d       s3-offsite-eu
```

## Veelvoorkomende fouten

- **Back-ups lokaal op dezelfde node of hetzelfde storage-array bewaren**: Bij een volledige datacenter- of ransomware-uitval zijn zowel het cluster als de back-ups verloren. Kopieer `etcd`-snapshots en Velero-back-ups altijd naar een off-site, immutable (Object Lock) S3-bucket.
- **Alleen een `etcd`-snapshot maken voor stateful databases**: `etcd` slaat alleen het `PersistentVolumeClaim`-object op, niet de bestanden op de schijf. Zonder Velero, CSI-snapshots of native database-back-ups (`pg_dump`/WAL-archivering) is de data weg.
- **Crash-consistente volume-snapshots op drukke databases zonder pre-hook**: Een schijfsnapshot midden in een database-transactie kan corruptie veroorzaken; gebruik Velero `pre.hook.backup.velero.io`-annotaties of een database-specifieke backup-operator.
- **Nooit een restore testen**: Een back-up met status `Completed` garandeert niet dat een restore slaagt (bijv. door gewijzigde `StorageClass`-namen of ontbrekende CRD's in een nieuw cluster). Voer elk kwartaal een volledige hersteloefening uit.

## Controle achteraf

- `etcdctl snapshot status` toont een geldige hash, revisie en realistische grootte zonder foutmeldingen.
- `velero backup get` meldt `STATUS: Completed` met `0` errors op de geplande schema's.
- De hersteloefening in `productie-dr-test` levert werkende pods en gekoppelde PVC's (`Bound`) op met verifieerbare applicatiedata.
