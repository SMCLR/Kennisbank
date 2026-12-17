---
id: virt-k8s-daemonset-job-cronjob-workloads
title: Kubernetes DaemonSet, Job en CronJob kiezen en configureren
category: virtualisatie
subcategory: Kubernetes
description: Uitleg en configuratie van DaemonSet, Job en CronJob in Kubernetes voor node-agents, eenmalige batchtaken en periodieke onderhoudsjobs.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Linux]
tags: [kubernetes, daemonset, job, cronjob, workloads, batch, agents, logging, scheduling, yaml]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-deployment-rollout-rollback, kubernetes-statefulset-stabiele-identiteit, virt-k8s-taints-tolerations-node-affinity]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/concepts/workloads/controllers/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste Kubernetes-workloadcontroller kiezen en configureren voor processen die geen klassieke stateless webapplicatie zijn. Waar een `Deployment` een gewenst aantal replica's over het cluster verdeelt, gebruik je een `DaemonSet` voor node-brede agents, een `Job` voor eenmalige taken tot voltooiing en een `CronJob` voor periodieke batchtaken.

## Architectuur en kernbegrippen

Elke controller bewaakt de gewenste status (*desired state*) op een andere manier. Een `DaemonSet` zorgt automatisch dat op elke geschikte node exact één Pod draait, ook wanneer nieuwe nodes aan het cluster worden toegevoegd. Een `Job` start één of meer Pods tot een vastgesteld aantal succesvolle afrondingen (`completions`) is bereikt. Een `CronJob` maakt volgens een 5-velds cron-schema periodiek nieuwe `Job`-objecten aan.

| Controller | Doel en gedrag | Belangrijke velden | Praktijkvoorbeeld |
| --- | --- | --- | --- |
| `DaemonSet` | Exact één Pod per (geselecteerde) node | `nodeSelector`, `tolerations`, `updateStrategy` | Log-collector (Fluent Bit), monitoring-agent (Node Exporter), CNI-plugin |
| `Job` | Voert Pods uit tot `Succeeded` (exitcode 0) | `completions`, `parallelism`, `backoffLimit`, `ttlSecondsAfterFinished` | Databasemigratie, eenmalige data-import, backup-script |
| `CronJob` | Plant periodiek nieuwe `Job`-objecten | `schedule`, `concurrencyPolicy`, `successfulJobsHistoryLimit`, `failedJobsHistoryLimit` | Nachtelijke database-dump, certificaatcontrole, opruimtaak |

Let bij `CronJob` op `concurrencyPolicy`: met `Forbid` voorkom je dat een nieuwe run start terwijl de vorige nog bezig is, en met `Replace` wordt de lopende Job vervangen door de nieuwe. Stel daarnaast `ttlSecondsAfterFinished` in op Jobs zodat afgeronde Pods de etcd-database niet onnodig vullen.

## Configuratie en commando's

Voorbeeld van een `CronJob`-manifest (`db-backup-cronjob.yaml`) dat elke nacht om 02:30 uur een backup-Job start met strikte opruim- en foutherstellimieten:

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: pg-nightly-backup
  namespace: ops
spec:
  schedule: "30 2 * * *"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 2
  jobTemplate:
    spec:
      backoffLimit: 2
      activeDeadlineSeconds: 1800
      ttlSecondsAfterFinished: 86400
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: backup
              image: postgres:16-alpine
              command: ["/bin/sh", "-c", "pg_dump -h pg-svc -U backup appdb > /backup/appdb.sql"]
              volumeMounts:
                - name: backup-vol
                  mountPath: /backup
          volumes:
            - name: backup-vol
              persistentVolumeClaim:
                claimName: backup-pvc
```

Manifest toepassen en een ad-hoc testrun direct vanuit de bestaande `CronJob` aanmaken zonder op het tijdschema te wachten:

```bash change admin
kubectl apply -f db-backup-cronjob.yaml
kubectl create job --from=cronjob/pg-nightly-backup pg-backup-manual-01 -n ops
```

Status van DaemonSets, Jobs en CronJobs inspecteren zonder wijzigingen aan te brengen:

```bash safe
kubectl get daemonset -A
kubectl get cronjob,job,pod -n ops
kubectl describe cronjob pg-nightly-backup -n ops
```

## Voorbeeld

Uitvoer van `kubectl get cronjob,job,pod -n ops` na een succesvolle handmatige testrun:

```text output
NAME                              SCHEDULE     TIMEZONE   SUSPEND   ACTIVE   LAST SCHEDULE   AGE
cronjob.batch/pg-nightly-backup   30 2 * * *   <none>     False     0        <none>          12m

NAME                                COMPLETIONS   DURATION   AGE
job.batch/pg-backup-manual-01       1/1           18s        2m

NAME                                READY   STATUS      RESTARTS   AGE
pod/pg-backup-manual-01-k9x2p       0/1     Completed   0          2m
```

## Veelvoorkomende fouten

- **`restartPolicy: Always` in een Job**: Jobs ondersteunen uitsluitend `OnFailure` of `Never`. Gebruik van `Always` wordt door de API-server direct geweigerd.
- **DaemonSet mist tolerations voor control-plane nodes**: Monitoring- of security-agents worden niet op control-plane nodes gepland tenzij de juiste `toleration` voor `node-role.kubernetes.io/control-plane:NoSchedule` is opgenomen.
- **Geen `concurrencyPolicy: Forbid` bij trage CronJobs**: Wanneer een backup langer duurt dan het interval, stapelen overlappende Jobs zich op en raken CPU, RAM of opslag uitgeput.
- **Ontbrekende `ttlSecondsAfterFinished` of history-limieten**: Honderden oude `Completed`-Pods blijven bestaan en belasten de API-server en het maximale aantal Pods per node.

## Controle achteraf

- `kubectl get ds -A` toont gelijke aantallen bij `DESIRED`, `CURRENT`, `READY` en `AVAILABLE`.
- De handmatige test-Job uit `kubectl create job --from=cronjob/...` bereikt `COMPLETIONS 1/1` en de Pod eindigt met status `Completed`.
- `kubectl logs job/pg-backup-manual-01 -n ops` bevestigt een foutloze uitvoering zonder exitcode ongelijk aan 0.

---
id: virt-k8s-hpa-vpa-autoscaling
title: Pods automatisch schalen met HPA, Metrics Server en VPA
category: virtualisatie
subcategory: Kubernetes
description: Horizontaal en verticaal autoscalen in Kubernetes configureren met HorizontalPodAutoscaler, Metrics Server en VerticalPodAutoscaler.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Metrics Server]
tags: [kubernetes, hpa, vpa, autoscaling, metrics-server, cpu, memory, scaling, requests, performance]
wp: [B1-K2-W1, P2-K1-W2]
related: [kubernetes-resource-requests-limits, kubernetes-deployment-rollout-rollback, kubernetes-probes-liveness-readiness-startup, virt-k8s-pod-disruption-budget-pdb]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Workloads in Kubernetes automatisch laten meeschalen met wisselende belasting zonder handmatig ingrijpen. Met de `HorizontalPodAutoscaler` (HPA) pas je het aantal replica's aan op basis van CPU-, geheugen- of custom metrics, terwijl de `VerticalPodAutoscaler` (VPA) de juiste CPU- en geheugen-`requests` aanbeveelt of automatisch bijstelt.

## Architectuur en kernbegrippen

De HPA-controller in de `kube-controller-manager` haalt standaard elke 15 seconden actuele verbruikscijfers op via de Kubernetes Metrics API (`metrics.k8s.io`), die door **Metrics Server** wordt aangeleverd. De HPA berekent het benodigde aantal replica's met de formule: `ceil(huidige_replicas * (huidige_metric / doel_metric))`. Cruciaal is dat het doelpercentage (bijvoorbeeld `70%` CPU) wordt berekend ten opzichte van de ingestelde `resources.requests` op elke container, niet ten opzichte van `limits`.

| Mechanisme | Schaalt | Vereiste component | Beste toepassing |
| --- | --- | --- | --- |
| `HPA` (`autoscaling/v2`) | Aantal Pod-replica's (horizontaal) | Metrics Server (of custom metrics adapter) | Stateless webservers, API's, workers met wisselend verkeer |
| `VPA` (`Off` / `Initial` / `Auto`) | CPU- en geheugen-`requests` (verticaal) | VPA Recommender, Updater en Admission Controller | Stateful workloads, monoliths of right-sizing van `requests` |
| `Cluster Autoscaler` | Aantal worker-nodes in het cluster | Cloud-provider of cluster-API integratie | Nodes bijschakelen wanneer nieuwe HPA-Pods `Pending` blijven |

Combineer HPA en VPA nooit tegelijkertijd op dezelfde CPU- of geheugenmetric; de twee controllers werken elkaar dan tegen. Gebruik VPA in de praktijk vaak in `updateMode: "Off"` om veilige aanbevelingen uit te lezen terwijl HPA op CPU schaalt.

## Configuratie en commando's

Controleer eerst of Metrics Server draait en gegevens levert via de Metrics API:

```bash safe
kubectl get deployment metrics-server -n kube-system
kubectl top nodes
kubectl top pods -n web
```

Maak een `HorizontalPodAutoscaler` (`api-hpa.yaml`) met `autoscaling/v2` en dempingsgedrag (`behavior`) om *thrashing* (snel op- en afschalen) te voorkomen:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: order-api-hpa
  namespace: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: order-api
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Percent
          value: 50
          periodSeconds: 60
```

Pas het HPA-manifest toe en controleer de berekende doelwaarden en schaalgebeurtenissen:

```bash change admin
kubectl apply -f api-hpa.yaml
```

```bash safe
kubectl get hpa -n web
kubectl describe hpa order-api-hpa -n web
```

## Voorbeeld

Uitvoer van `kubectl get hpa -n web` tijdens een piekbelasting waarbij het aantal replica's van 2 naar 4 opschaalt:

```text output
NAME            REFERENCE              TARGETS   MINPODS   MAXPODS   REPLICAS   AGE
order-api-hpa   Deployment/order-api   84%/70%   2         10        4          18m
```

## Veelvoorkomende fouten

- **`TARGETS` toont `<unknown>/70%`**: De containers in de Deployment hebben geen `resources.requests.cpu` gedefinieerd, of Metrics Server is niet bereikbaar. Zonder `requests` kan HPA geen percentage berekenen.
- **VPA en HPA beide op CPU actief**: VPA verlaagt `requests` terwijl HPA replica's toevoegt, wat leidt tot onvoorspelbare herstarts en schaalcycli. Zet VPA op `updateMode: "Off"` of schaal HPA op custom metrics.
- **Te korte `scaleDown.stabilizationWindowSeconds`**: Zonder stabilisatievenster (standaard 300 seconden) schaalt het cluster bij korte dipjes direct af en bij de volgende piek weer op.
- **Geen `readinessProbe` op doel-Pods**: Nieuw bijgeschaalde Pods ontvangen al verkeer voordat de applicatie is opgestart, waardoor foutpercentages tijdens pieken juist stijgen.

## Controle achteraf

- `kubectl get apiservice v1beta1.metrics.k8s.io` meldt `AVAILABLE: True`.
- `kubectl get hpa -n web` toont een numeriek percentage bij `TARGETS` in plaats van `<unknown>`.
- `kubectl describe hpa order-api-hpa -n web` vermeldt onder `Conditions` zowel `AbleToScale: True` als `ScalingActive: True`.

---
id: virt-k8s-rbac-serviceaccounts-clusterrole
title: Kubernetes RBAC inrichten met ServiceAccounts, Roles en ClusterRoles
category: virtualisatie
subcategory: Kubernetes
description: Toegangsbeheer in Kubernetes volgens least privilege configureren met ServiceAccounts, Role, ClusterRole, RoleBinding en kubectl auth can-i.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, RBAC]
tags: [kubernetes, rbac, serviceaccount, role, clusterrole, rolebinding, security, least-privilege, auth]
wp: [B1-K2-W2, P2-K1-W2]
related: [kubernetes-basisbegrippen-pods-services, virt-k8s-pod-security-standards-restricted, virtualisatie-kubernetes-configmap-secret-basisgebruik, virt-k8s-daemonset-job-cronjob-workloads]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/reference/access-authn-authz/rbac/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Toegang tot de Kubernetes API strikt beperken volgens het *least privilege*-principe met Role-Based Access Control (RBAC). Door aparte `ServiceAccounts` te koppelen aan fijnmazige `Roles` of `ClusterRoles` voorkom je dat een gecompromitteerde Pod of beheeraccount onnodig veel rechten in het cluster heeft.

## Architectuur en kernbegrippen

RBAC in Kubernetes is standaard *deny-by-default* en werkt uitsluitend additief: er bestaan geen *deny*-regels. Elke regel combineert een `apiGroup` (bijvoorbeeld `""` voor core-objecten zoals Pods en Services, of `apps` voor Deployments), een lijst van `resources` en toegestane `verbs` (`get`, `list`, `watch`, `create`, `update`, `patch`, `delete`).

| RBAC-object | Scope | Functie | Praktijkvoorbeeld |
| --- | --- | --- | --- |
| `ServiceAccount` | Namespace | Identiteit voor processen in Pods | `ci-deployer` of `metrics-reader` in namespace `app` |
| `Role` | Eén namespace | Definieert rechten binnen één namespace | Alleen Pods en logs lezen in namespace `app` |
| `ClusterRole` | Cluster-breed | Definieert rechten voor cluster-objecten of herbruikbare templates | Nodes lezen, of als herbruikbare `view`-rol |
| `RoleBinding` | Eén namespace | Koppelt subject (User/Group/SA) aan een `Role` of `ClusterRole` binnen één namespace | Geeft `ServiceAccount` alleen rechten in `app` |
| `ClusterRoleBinding` | Cluster-breed | Koppelt subject aan een `ClusterRole` voor het hele cluster | Cluster-beheerder of cluster-brede monitoring-agent |

Een krachtig patroon is het koppelen van een `ClusterRole` via een `RoleBinding`: je definieert de rechten één keer centraal, maar de toegang geldt uitsluitend binnen de namespace van de `RoleBinding`.

## Configuratie en commando's

Maak een dedicated `ServiceAccount` aan en definieer een leesrol voor Pods en logs (`pod-log-reader-role.yaml`):

```bash change admin
kubectl create serviceaccount app-inspector -n productie
```

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-log-reader
  namespace: productie
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
```

Koppel het `ServiceAccount` aan de `Role` met een `RoleBinding` (`pod-log-reader-binding.yaml`):

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: bind-app-inspector
  namespace: productie
subjects:
  - kind: ServiceAccount
    name: app-inspector
    namespace: productie
roleRef:
  kind: Role
  name: pod-log-reader
  apiGroup: rbac.authorization.k8s.io
```

Pas beide manifests toe en verifieer de effectieve rechten direct met `kubectl auth can-i` via impersonatie (`--as`):

```bash change admin
kubectl apply -f pod-log-reader-role.yaml
kubectl apply -f pod-log-reader-binding.yaml
```

```bash safe
kubectl auth can-i list pods --as=system:serviceaccount:productie:app-inspector -n productie
kubectl auth can-i get pods/log --as=system:serviceaccount:productie:app-inspector -n productie
kubectl auth can-i delete pods --as=system:serviceaccount:productie:app-inspector -n productie
kubectl auth can-i get secrets --as=system:serviceaccount:productie:app-inspector -n productie
```

## Voorbeeld

Uitvoer van de `kubectl auth can-i`-controles op het nieuwe `ServiceAccount`:

```text output
yes
yes
no
no
```

## Veelvoorkomende fouten

- **Het `default`-ServiceAccount extra rechten geven**: Elke Pod zonder expliciete `serviceAccountName` gebruikt `default`. Geef dit account nooit RBAC-rechten; maak per workload een eigen `ServiceAccount` aan.
- **Wildcards (`"*"`) gebruiken in `resources` of `verbs`**: Een regel met `resources: ["*"]` geeft onbedoeld ook leesrechten op `secrets`, waarmee andere tokens kunnen worden uitgelezen.
- **Vergeten subresources op te nemen**: Rechten op `pods` geven niet automatisch toegang tot `pods/log` of `pods/exec`. Subresources moeten expliciet in de `resources`-lijst staan.
- **Een `ClusterRoleBinding` aanmaken waar een `RoleBinding` bedoeld was**: Hierdoor krijgt een namespace-gebonden applicatie onbedoeld toegang tot alle namespaces in het cluster.

## Controle achteraf

- `kubectl auth can-i --list --as=system:serviceaccount:productie:app-inspector -n productie` toont uitsluitend de bedoelde `pods`- en `pods/log`-rechten.
- `kubectl get clusterrolebindings -o wide` bevat geen onbedoelde koppelingen naar `cluster-admin` voor applicatie-ServiceAccounts.
- Pods die geen API-toegang nodig hebben draaien met `automountServiceAccountToken: false`.

---
id: virt-k8s-pod-security-standards-restricted
title: Pod Security Admission afdwingen met Privileged, Baseline en Restricted
category: virtualisatie
subcategory: Kubernetes
description: Containerbeveiliging per namespace afdwingen met de ingebouwde Kubernetes Pod Security Admission controller en Pod Security Standards.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubectl, Linux]
tags: [kubernetes, pod-security, psa, pss, restricted, baseline, securitycontext, seccomp, non-root, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-k8s-rbac-serviceaccounts-clusterrole, kubernetes-networkpolicy-pod-isolatie, kubernetes-basisbegrippen-pods-services, virt-k8s-crashloopbackoff-imagepullbackoff]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/concepts/security/pod-security-standards/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onveilige containerconfiguraties zoals root-processen, `privileged: true` en host-mountpaden automatisch blokkeren op clusterniveau. Met de ingebouwde **Pod Security Admission** (PSA) controller dwing je de gestandaardiseerde **Pod Security Standards** (PSS) per namespace af via labels, zonder externe webhooks te hoeven installeren.

## Architectuur en kernbegrippen

Pod Security Admission vervangt het verwijderde `PodSecurityPolicy` (PSP) en werkt met drie profielen en drie handhavingsmodi. Door eerst `warn` en `audit` te activeren voordat je `enforce` aanzet, spoor je bestaande overtredingen op zonder lopende workloads direct te verstoren.

| PSS-profiel | Beschermingsniveau | Wat wordt geblokkeerd | Typische namespaces |
| --- | --- | --- | --- |
| `privileged` | Onbeperkt | Niets; volledige toegang toegestaan | `kube-system`, CNI- en storage-plugins |
| `baseline` | Basisbeveiliging | `hostNetwork`, `hostPID`, `privileged`, `hostPath`, gevaarlijke capabilities | Algemene workloads met legacy-images |
| `restricted` | Hardening best practice | Alles uit `baseline` plus: verplicht `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile: RuntimeDefault` | Productie-applicaties en multi-tenant namespaces |

De drie modi worden als namespace-labels gezet: `pod-security.kubernetes.io/enforce`, `pod-security.kubernetes.io/audit` en `pod-security.kubernetes.io/warn`. Optioneel pin je een Kubernetes-versie met `enforce-version: v1.30` om verrassingen bij cluster-upgrades te voorkomen.

## Configuratie en commando's

Test eerst met `--dry-run=server` welke bestaande Pods in een namespace overtredingen veroorzaken voordat je `restricted` afdwingt:

```bash safe
kubectl label --dry-run=server --overwrite ns web-prod \
  pod-security.kubernetes.io/enforce=restricted
```

Pas daarna `baseline` als harde eis en `restricted` als waarschuwing/audit toe, of schakel direct over naar volledig `restricted` zodra alle manifests voldoen:

```bash change admin
kubectl label --overwrite ns web-prod \
  pod-security.kubernetes.io/enforce=restricted \
  pod-security.kubernetes.io/warn=restricted \
  pod-security.kubernetes.io/audit=restricted
```

Voorbeeld van een `restricted`-compliant `securityContext` in een Pod- of Deployment-template:

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: api
      image: ghcr.io/example/api:1.4.2
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop:
            - ALL
```

## Voorbeeld

Uitvoer van `kubectl label --dry-run=server` wanneer een bestaande Pod nog niet voldoet aan het `restricted`-profiel:

```text output
Warning: existing pods in namespace "web-prod" violate the new PodSecurity enforce level "restricted:latest"
Warning: legacy-worker-6f8b9c4d7-xz2lk: allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile
namespace/web-prod labeled (server dry run)
```

## Veelvoorkomende fouten

- **`restricted` direct op `kube-system` zetten**: Systeemcomponenten zoals CNI-plugins, `kube-proxy` en CSI-node-drivers vereisen `hostNetwork` of `privileged`. Laat `kube-system` op `privileged` staan.
- **Alleen `runAsNonRoot: true` instellen zonder `runAsUser`**: Als de container-image in de Dockerfile geen niet-root `USER` heeft, faalt de Pod bij het starten met `CreateContainerConfigError`.
- **`Deployment` lijkt geslaagd maar Pods starten niet**: PSA blokkeert standaard op Pod-niveau; een `Deployment` wordt wel aangemaakt, maar de onderliggende `ReplicaSet` faalt bij het aanmaken van Pods. Controleer `kubectl describe rs`.
- **Schrijfpaden vergeten bij `readOnlyRootFilesystem: true`**: Applicaties die naar `/tmp` schrijven crashen tenzij je een `emptyDir`-volume op `/tmp` mount.

## Controle achteraf

- `kubectl get ns web-prod --show-labels` toont de gewenste `pod-security.kubernetes.io/*`-labels.
- Een test-Pod met `privileged: true` in `web-prod` wordt door de API-server direct geweigerd met een `forbidden: violates PodSecurity "restricted:latest"` foutmelding.
- Alle Pods in `web-prod` draaien in status `Running` zonder `CreateContainerConfigError` of waarschuwingen in de ReplicaSet-events.

---
id: virt-k8s-coredns-service-discovery-diagnose
title: Kubernetes interne DNS-resolutie (CoreDNS) en Services troubleshooten
category: virtualisatie
subcategory: Kubernetes
description: Systematische diagnose van CoreDNS, /etc/resolv.conf, ndots, Service-endpoints en netwerkconnectiviteit binnen een Kubernetes-cluster.
kind: troubleshooting
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, CoreDNS, DNS, Linux]
tags: [kubernetes, coredns, dns, service-discovery, ndots, endpoints, troubleshooting, kube-proxy, netwerk]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-crashloopbackoff-imagepullbackoff, virt-k8s-gateway-api-opvolger-ingress]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Oorzaken van falende naamresolutie (`NXDOMAIN`, timeouts of trage DNS-lookups) en onbereikbare Kubernetes Services snel isoleren. Door stapsgewijs de Pod-configuratie, CoreDNS-Pods, `kube-dns` Service en Service-Endpoints te controleren, vind je precies waar in de keten het verkeer stokt.

## Architectuur en kernbegrippen

Elke Pod met het standaard `dnsPolicy: ClusterFirst` krijgt van de kubelet een `/etc/resolv.conf` met het ClusterIP van de `kube-dns` Service (vaak `10.96.0.10`), zoekdomeinen voor de eigen namespace en `options ndots:5`. Een korte naam zoals `orders-db` wordt daardoor eerst aangevuld tot `orders-db.<namespace>.svc.cluster.local`.

| Schakel in de keten | Verantwoordelijkheid | Typisch symptoom bij storing |
| --- | --- | --- |
| Pod `/etc/resolv.conf` | Bevat `nameserver`, `search`-domeinen en `ndots:5` | Externe domeinen doen 4+ overbodige zoekopdrachten door `ndots:5` |
| `kube-dns` Service + Endpoints | Verdeelt UDP/TCP poort 53 naar CoreDNS-Pods | Timeout bij elke DNS-query vanuit Pods |
| `coredns` Pods + ConfigMap (`Corefile`) | Beantwoordt `cluster.local` en stuurt externe queries door naar upstream (`forward . /etc/resolv.conf`) | `SERVFAIL`, `CrashLoopBackOff` (forward-loop) of ontbrekende records |
| Doel-Service + `EndpointSlice` | Koppelt Service-IP aan gezonde backend-Pods via `selector` | DNS werkt wel, maar verbinding geeft `Connection refused` of timeout |

Wanneer een `NetworkPolicy` uitgaand verkeer (*egress*) beperkt, moet UDP en TCP poort 53 naar de `kube-system`-namespace expliciet worden toegestaan, anders falen alle DNS-queries stilzwijgend.

## Configuratie en commando's

Controleer eerst de gezondheid van CoreDNS, de `kube-dns` Endpoints en de `Corefile`-configuratie zonder iets te wijzigen:

```bash safe
kubectl get pods -n kube-system -l k8s-app=kube-dns -o wide
kubectl get svc,endpoints kube-dns -n kube-system
kubectl logs -n kube-system -l k8s-app=kube-dns --tail=50
kubectl get configmap coredns -n kube-system -o yaml
```

Start een tijdelijke debug-Pod met netwerk- en DNS-tools in de getroffen namespace om zowel interne als externe resolutie en `/etc/resolv.conf` te testen:

```bash change admin
kubectl run dns-debug --rm -it --restart=Never --image=nicolaka/netshoot -n app -- /bin/sh
```

Voer binnen de debug-Pod de volgende diagnosecommando's uit:

```bash safe
cat /etc/resolv.conf
nslookup kubernetes.default.svc.cluster.local
nslookup orders-db.app.svc.cluster.local
dig +short example.com
```

Controleer vervolgens of de doel-Service daadwerkelijk gezonde achterliggende Pod-IP's heeft:

```bash safe
kubectl get endpoints,endpointslice -n app -l kubernetes.io/service-name=orders-db
```

## Voorbeeld

Uitvoer van `kubectl get endpoints kube-dns -n kube-system` en een geslaagde lookup in de debug-Pod:

```text output
NAME       ENDPOINTS                                               AGE
kube-dns   10.244.0.4:53,10.244.1.7:53,10.244.0.4:53,10.244.1.7:53 21d

Server:         10.96.0.10
Address:        10.96.0.10#53

Name:   orders-db.app.svc.cluster.local
Address: 10.96.142.88
```

## Veelvoorkomende fouten

- **CoreDNS in `CrashLoopBackOff` door forwarding-loop**: De host gebruikt `127.0.0.53` (systemd-resolved) als resolver, waardoor CoreDNS queries naar zichzelf terugstuurt en de `loop`-plugin de Pod stopt. Configureer kubelet met `--resolv-conf=/run/systemd/resolve/resolv.conf`.
- **Lege `Endpoints` bij doel-Service**: De `selector`-labels op de Service komen niet exact overeen met de Pod-labels, of de `readinessProbe` van de backend-Pods faalt.
- **Egress `NetworkPolicy` blokkeert poort 53**: Na het toevoegen van een default-deny egress policy kan geen enkele Pod nog DNS-namen oplossen totdat UDP/TCP 53 naar `kube-dns` is toegestaan.
- **Hoge DNS-latentie door `ndots:5`**: Externe FQDN's zonder afsluitende punt (`api.extern.nl`) doorlopen eerst alle `search`-domeinen. Gebruik een afsluitende punt (`api.extern.nl.`) of verlaag `ndots` via `dnsConfig`.

## Controle achteraf

- Alle CoreDNS-Pods in `kube-system` staan op `Running` (`1/1`) zonder foutmeldingen over `loop` of `i/o timeout` in de logs.
- `nslookup kubernetes.default` en de doel-Service geven direct het verwachte ClusterIP terug zonder vertraging.
- `kubectl get endpointslice -n app` toont alle verwachte backend-Pod-IP's met status `READY: true`.

---
id: virt-k8s-crashloopbackoff-imagepullbackoff
title: Pod-storingen (CrashLoopBackOff, ImagePullBackOff, OOMKilled, Pending) oplossen
category: virtualisatie
subcategory: Kubernetes
description: Systematische troubleshooting van veelvoorkomende Kubernetes Pod-statussen zoals CrashLoopBackOff, ImagePullBackOff, OOMKilled en Pending.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Linux]
tags: [kubernetes, crashloopbackoff, imagepullbackoff, oomkilled, pending, troubleshooting, pods, logs, events]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-probes-liveness-readiness-startup, kubernetes-resource-requests-limits, kubernetes-pvc-storageclass-diagnose]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vastgelopen of herstartende Pods snel en gestructureerd diagnosticeren zonder te gokken. Door de exacte Pod-status (`Pending`, `ImagePullBackOff`, `CrashLoopBackOff`, `OOMKilled`) te koppelen aan `describe`-events, exitcodes en logs van vorige containers (`--previous`), vind je binnen enkele minuten de grondoorzaak.

## Architectuur en kernbegrippen

Een Pod doorloopt vaste fasen: eerst kiest de `kube-scheduler` een node (`Pending`), daarna haalt de container runtime het image op (`ContainerCreating`), en vervolgens start het containerproces (`Running`). Elke foutstatus wijst direct naar een specifieke fase in deze levenscyclus.

| Pod-status / reden | Fase | Veelvoorkomende oorzaak | Eerste inspectiecommando |
| --- | --- | --- | --- |
| `Pending` | Scheduling | Onvoldoende CPU/RAM op nodes, ontbrekende Toleration, ongebonden PVC | `kubectl describe pod <naam>` (sectie `Events`) |
| `ImagePullBackOff` / `ErrImagePull` | Image pull | Typfout in image/tag, privé-registry zonder `imagePullSecrets`, netwerk/proxy-blokkade | `kubectl describe pod <naam>` |
| `CrashLoopBackOff` | Runtime | Applicatiefout, ontbrekende env-var/ConfigMap, falende `livenessProbe` | `kubectl logs <naam> --previous` |
| `OOMKilled` (Exit Code `137`) | Runtime | Container overschrijdt `resources.limits.memory` en wordt door de Linux OOM-killer gestopt | `kubectl describe pod <naam>` (`Last State`) |
| `CreateContainerConfigError` | Configuratie | Verwijzing naar niet-bestaande Secret/ConfigMap of niet-root fout onder PSA | `kubectl describe pod <naam>` |

Let op het verschil tussen exitcode `1` (applicatiefout), `137` (`SIGKILL` door OOM-killer of harde `livenessProbe`-kill) en `143` (`SIGTERM` bij een normale stop of rollout).

## Configuratie en commando's

Start altijd met een volledig overzicht van afwijkende Pods en recente cluster-events gesorteerd op tijdstip:

```bash safe
kubectl get pods -A --field-selector=status.phase!=Running,status.phase!=Succeeded
kubectl get events -n productie --sort-by='.lastTimestamp' | tail -n 25
```

Inspecteer een specifieke probleem-Pod, bekijk de exitcode onder `Last State` en lees de logs van de **vorige** gecrashte instantie:

```bash safe
kubectl describe pod checkout-api-7c9f4b8d5-lm2qk -n productie
kubectl logs checkout-api-7c9f4b8d5-lm2qk -n productie --previous
kubectl logs checkout-api-7c9f4b8d5-lm2qk -n productie -c init-db
```

Wanneer een gecrashte container een minimale distroless-image gebruikt zonder shell, koppel je een tijdelijke *ephemeral debug container* aan dezelfde Pod zonder deze te herstarten:

```bash change admin
kubectl debug -it checkout-api-7c9f4b8d5-lm2qk -n productie --image=busybox:1.36 --target=api
```

## Voorbeeld

Uitvoer van `kubectl describe pod` bij een container die door het geheugenlimiet heen ging (`OOMKilled`, exitcode `137`):

```text output
    State:          Waiting
      Reason:       CrashLoopBackOff
    Last State:     Terminated
      Reason:       OOMKilled
      Exit Code:    137
      Started:      Thu, 10 Dec 2026 14:12:04 +0000
      Finished:     Thu, 10 Dec 2026 14:12:19 +0000
    Ready:          False
    Restart Count:  5
Events:
  Type     Reason     Age                From     Message
  Warning  BackOff    32s (x9 over 3m)   kubelet  Back-off restarting failed container api in pod checkout-api-7c9f4b8d5-lm2qk
```

## Veelvoorkomende fouten

- **`kubectl logs` zonder `--previous` uitvoeren**: Bij een `CrashLoopBackOff` is de huidige container vaak nog niet gestart of leeg, waardoor de eigenlijke foutmelding alleen met `--previous` zichtbaar is.
- **Alleen op `CrashLoopBackOff` focussen zonder `Last State` te lezen**: `CrashLoopBackOff` is geen foutoorzaak maar het herstartmechanisme van de kubelet; de werkelijke oorzaak (`OOMKilled`, `Error`, `livenessProbe`) staat in `Last State` en `Events`.
- **`Pending` zoeken in containerlogs**: Een `Pending` Pod is nog nooit aan een node toegewezen en heeft dus geen logs; het antwoord staat altijd onder `FailedScheduling` in `kubectl describe pod`.
- **`imagePullSecret` in de verkeerde namespace aangemaakt**: Een `docker-registry` Secret moet in exact dezelfde namespace staan als de Pod die het image ophaalt.

## Controle achteraf

- `kubectl get pods -n productie` toont de herstelde Pod in status `Running` met `READY 1/1` (of alle containers gereed) en een stabiele `RESTARTS`-teller.
- `kubectl get events -n productie --sort-by='.lastTimestamp'` meldt geen nieuwe `BackOff`, `FailedScheduling` of `Failed` waarschuwingen.
- `kubectl top pod -n productie` bevestigt dat het werkelijke geheugenverbruik ruim onder `resources.limits.memory` blijft.

---
id: virt-k8s-taints-tolerations-node-affinity
title: Pod-plaatsing sturen met Taints, Tolerations en Node/Pod Affinity
category: virtualisatie
subcategory: Kubernetes
description: Workloads gericht op specifieke nodes plaatsen of spreiden met Taints, Tolerations, Node Affinity en Pod Anti-Affinity in Kubernetes.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Scheduling]
tags: [kubernetes, taints, tolerations, node-affinity, pod-anti-affinity, scheduling, high-availability, gpu, labels]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-node-drain-onderhoud, virt-k8s-daemonset-job-cronjob-workloads, virt-k8s-pod-disruption-budget-pdb, virt-k8s-crashloopbackoff-imagepullbackoff]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De `kube-scheduler` gericht aansturen zodat workloads op de juiste hardware landen (zoals GPU- of NVMe-nodes), specifieke nodes vrij blijven van reguliere Pods en replica's van kritieke applicaties over verschillende nodes of beschikbaarheidszones worden gespreid.

## Architectuur en kernbegrippen

Kubernetes combineert twee complementaire mechanismen: **Taints en Tolerations** werken afstotend (een node weert Pods tenzij de Pod de taint tolereert), terwijl **Node Affinity** en **Pod Anti-Affinity** aantrekkend of spreidend werken vanuit de Pod-specificatie. Voor dedicated hardware combineer je beide: een Taint houdt andere Pods weg, en Node Affinity trekt de gewenste Pods naar die specifieke nodes.

| Mechanisme | Werkt op | Effect / strategie | Praktijkvoorbeeld |
| --- | --- | --- | --- |
| `Taint` + `Toleration` | Node weert Pods | `NoSchedule`, `PreferNoSchedule`, `NoExecute` | GPU-nodes reserveren of nodes voor database-workloads isoleren |
| `nodeAffinity` | Pod kiest Node-labels | `requiredDuringSchedulingIgnoredDuringExecution` (hard) of `preferred...` (zacht) | Alleen op nodes met `disktype=nvme` of in zone `eu-west-1a` |
| `podAntiAffinity` | Pod mijdt andere Pods | Spreidt Pods met gelijke labels over `topologyKey` (`kubernetes.io/hostname` of `topology.kubernetes.io/zone`) | Voorkomen dat alle 3 replica's op één fysieke host draaien |
| `topologySpreadConstraints` | Pod-verdeling over domeinen | Houdt verschil (`maxSkew`) tussen zones/nodes beperkt | Gelijkmatige verdeling over 3 availability zones |

## Configuratie en commando's

Label en taint een dedicated GPU-node zodat reguliere Pods er niet op worden gepland:

```bash change admin
kubectl label nodes worker-gpu-01 workload=gpu
kubectl taint nodes worker-gpu-01 dedicated=gpu:NoSchedule
```

Configureer in een Deployment-template zowel een `toleration` als `nodeAffinity` en een zachte `podAntiAffinity` om replica's over verschillende nodes te spreiden:

```yaml
spec:
  tolerations:
    - key: "dedicated"
      operator: "Equal"
      value: "gpu"
      effect: "NoSchedule"
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: workload
                operator: In
                values:
                  - gpu
    podAntiAffinity:
      preferredDuringSchedulingIgnoredDuringExecution:
        - weight: 100
          podAffinityTerm:
            labelSelector:
              matchLabels:
                app: inference-api
            topologyKey: kubernetes.io/hostname
```

Controleer bestaande labels, taints en de daadwerkelijke verdeling van Pods over de nodes:

```bash safe
kubectl get nodes --show-labels
kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints
kubectl get pods -n ml -o wide
```

## Voorbeeld

Uitvoer van `kubectl get nodes` met custom columns en `kubectl get pods -n ml -o wide`:

```text output
NAME            TAINTS
worker-01       <none>
worker-02       <none>
worker-gpu-01   [map[effect:NoSchedule key:dedicated value:gpu]]

NAME                             READY   STATUS    RESTARTS   AGE   IP            NODE
inference-api-6b9d8f4c7d-2x9kl   1/1     Running   0          4m    10.244.3.12   worker-gpu-01
```

## Veelvoorkomende fouten

- **Alleen een `Toleration` instellen zonder `nodeAffinity`**: Een toleration staat toe dat een Pod op de getainte node *mag* landen, maar verplicht dat niet; de Pod kan nog steeds op reguliere nodes terechtkomen.
- **Harde `podAntiAffinity` (`required...`) met meer replica's dan nodes**: Als je 4 replica's vraagt op een 3-node cluster met harde anti-affinity op `kubernetes.io/hostname`, blijft de 4e Pod permanent `Pending`.
- **`NoExecute`-taint toevoegen zonder voorbereiding**: In tegenstelling tot `NoSchedule` verwijdert `NoExecute` direct alle reeds draaiende Pods op die node die geen bijpassende toleration hebben.
- **Vergeten een taint weer te verwijderen**: Een taint verwijder je met een afsluitend minteken (`kubectl taint nodes worker-gpu-01 dedicated=gpu:NoSchedule-`).

## Controle achteraf

- `kubectl get pods -n ml -o wide` laat zien dat de doel-Pods uitsluitend op de bedoelde `worker-gpu-*`-nodes draaien.
- Een reguliere test-Pod zonder toleration wordt niet op `worker-gpu-01` gepland.
- `kubectl describe node worker-gpu-01` toont onder `Taints` exact `dedicated=gpu:NoSchedule` zonder onverwachte extra taints.

---
id: virt-k8s-pod-disruption-budget-pdb
title: Beschikbaarheid tijdens onderhoud garanderen met PodDisruptionBudget (PDB)
category: virtualisatie
subcategory: Kubernetes
description: Hoge beschikbaarheid van Kubernetes-applicaties tijdens node-drains en cluster-upgrades afdwingen met PodDisruptionBudget (minAvailable en maxUnavailable).
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, High Availability]
tags: [kubernetes, pdb, poddisruptionbudget, drain, upgrades, high-availability, eviction, onderhoud]
wp: [B1-K2-W1, P2-K1-W2]
related: [kubernetes-node-drain-onderhoud, kubernetes-deployment-rollout-rollback, kubernetes-statefulset-stabiele-identiteit, virt-k8s-taints-tolerations-node-affinity]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/run-application/configure-pdb/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat vrijwillige onderhoudsacties zoals `kubectl drain`, node-upgrades of Cluster Autoscaler-downschaalacties te veel replica's van een applicatie tegelijkertijd uitschakelen. Met een `PodDisruptionBudget` (PDB) dwing je af dat er altijd een minimumaantal gezonde Pods beschikbaar blijft voordat de Eviction API een volgende Pod mag verwijderen.

## Architectuur en kernbegrippen

Kubernetes maakt onderscheid tussen *onvrijwillige verstoringen* (hardware-uitval, kernel panic, OOM-kill) en *vrijwillige verstoringen* (`kubectl drain`, cluster-upgrade, autoscaler node-verwijdering). Een PDB beschermt uitsluitend tegen vrijwillige verstoringen die gebruikmaken van de Eviction API. Je stelt óf `minAvailable` óf `maxUnavailable` in (nooit beide tegelijk), als absoluut getal of als percentage.

| Parameter | Betekenis | Voorbeeld bij 3 replica's | Gedrag bij `kubectl drain` |
| --- | --- | --- | --- |
| `minAvailable` | Minimaal aantal Pods dat `Ready` moet blijven | `minAvailable: 2` (of `67%`) | Maximaal 1 Pod tegelijk mag worden geëvacueerd |
| `maxUnavailable` | Maximaal aantal Pods dat tegelijk niet beschikbaar mag zijn | `maxUnavailable: 1` (of `25%`) | Geschikter bij schalende Deployments (HPA) |
| `unhealthyPodEvictionPolicy` | Gedrag bij reeds ongezonde Pods (`IfHealthyBudget` of `AlwaysAllow`) | `AlwaysAllow` (Kubernetes 1.27+) | Voorkomt dat gecrashte Pods een node-drain blokkeren |

Let op: een PDB werkt alleen effectief wanneer de workload minimaal 2 replica's heeft (en bij voorkeur gespreid over meerdere nodes via `podAntiAffinity`).

## Configuratie en commando's

Maak een `PodDisruptionBudget` (`web-api-pdb.yaml`) voor een Deployment met label `app: web-api` en 3 replica's:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web-api-pdb
  namespace: productie
spec:
  maxUnavailable: 1
  unhealthyPodEvictionPolicy: AlwaysAllow
  selector:
    matchLabels:
      app: web-api
```

Pas het manifest toe en controleer direct het berekende budget (`ALLOWED DISRUPTIONS`):

```bash change admin
kubectl apply -f web-api-pdb.yaml
```

```bash safe
kubectl get pdb -n productie
kubectl describe pdb web-api-pdb -n productie
```

Test het onderhoudsgedrag op een worker-node met een gecontroleerde drain (zonder `--disable-eviction`):

```bash change admin
kubectl drain worker-02 --ignore-daemonsets --delete-emptydir-data
```

## Voorbeeld

Uitvoer van `kubectl get pdb -n productie` op een gezonde 3-replica Deployment en een 1-replica Deployment met foutieve PDB:

```text output
NAME            MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE
web-api-pdb     N/A             1                 1                     5m
legacy-app-pdb  1               N/A               0                     12d
```

## Veelvoorkomende fouten

- **`minAvailable: 1` op een workload met slechts 1 replica**: `ALLOWED DISRUPTIONS` wordt permanent `0`, waardoor elke `kubectl drain` en geautomatiseerde node-upgrade vastloopt op `Cannot evict pod as it would violate the pod's disruption budget`.
- **Verkeerde `selector.matchLabels`**: De PDB meldt `EXPECTED PODS: 0` en biedt geen enkele bescherming tijdens onderhoud.
- **PDB zonder `podAntiAffinity`**: Als alle 3 replica's op dezelfde node draaien, wordt de drain alsnog vertraagd of geblokkeerd totdat één Pod eerst op een andere node `Ready` is.
- **Handmatig `kubectl delete pod` gebruiken bij onderhoud**: Een directe `delete` omzeilt de Eviction API en negeert de PDB; gebruik voor node-onderhoud altijd `kubectl drain`.

## Controle achteraf

- `kubectl get pdb -A` toont voor elke productie-PDB een waarde van minimaal `1` bij `ALLOWED DISRUPTIONS`.
- Tijdens `kubectl drain` wacht Kubernetes netjes totdat de vervangende Pod op een andere node `Ready` is voordat de volgende Pod wordt geëvacueerd.
- Na onderhoud is de node weer vrijgegeven met `kubectl uncordon worker-02`.

---
id: virt-k8s-gateway-api-opvolger-ingress
title: Kubernetes Gateway API (GatewayClass, Gateway, HTTPRoute) als opvolger van Ingress
category: virtualisatie
subcategory: Kubernetes
description: Architectuur en configuratie van Kubernetes Gateway API met GatewayClass, Gateway en HTTPRoute vergeleken met klassieke Ingress.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Gateway API, HTTP, TLS]
tags: [kubernetes, gateway-api, ingress, httproute, gateway, gatewayclass, routing, canary, tls, netwerk]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-kubernetes-ingress-nginx-routing-basis, kubernetes-basisbegrippen-pods-services, virt-k8s-coredns-service-discovery-diagnose, kubernetes-networkpolicy-pod-isolatie]
status: practice
errorcodes: []
source: Kubernetes Gateway API Documentation | https://gateway-api.sigs.k8s.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe de **Kubernetes Gateway API** de beperkingen van de klassieke `Ingress` oplost en hoe je HTTP/HTTPS-verkeer rolgericht beheert met `GatewayClass`, `Gateway` en `HTTPRoute`. Gateway API biedt gestandaardiseerde ondersteuning voor header-routing, gewogen canary-verdeling, cross-namespace routing en Layer-4 protocollen zonder controller-specifieke annotaties.

## Architectuur en kernbegrippen

Waar `Ingress` alle instellingen (TLS, poorten, timeouts, rewrites, routing) in één resource propt en voor geavanceerde functies afhankelijk is van leveranciersspecifieke annotaties (zoals `nginx.ingress.kubernetes.io/*`), splitst Gateway API de verantwoordelijkheden in drie losse lagen die aansluiten op teamrollen.

| Gateway API-resource | Rol / eigenaar | Verantwoordelijkheid | Vergelijking met Ingress |
| --- | --- | --- | --- |
| `GatewayClass` | Infrastructuur / platformteam | Definieert welke controller de implementatie levert (bijv. Envoy Gateway, Cilium, NGINX Gateway Fabric) | Vergelijkbaar met `IngressClass` |
| `Gateway` | Clusterbeheerder | Definieert listeners (poort 80/443), TLS-certificaten en welke namespaces routes mogen koppelen | Geen direct equivalent; zat verspreid in controller-config en Ingress-TLS |
| `HTTPRoute` / `GRPCRoute` | Applicatieteam | Definieert pad-, host-, header- en gewogen traffic-splitting naar backend Services | Vervangt de `rules` in `Ingress`, maar gestandaardiseerd en rijker |
| `ReferenceGrant` | Namespace-eigenaar | Geeft expliciet toestemming voor cross-namespace verwijzingen (bijv. naar een Service of Secret in een andere namespace) | Bestond niet in standaard Ingress |

Gateway API is sinds v1.0 (GA) de aanbevolen standaard in Kubernetes; bestaande `Ingress`-resources blijven werken, maar ontvangen geen nieuwe functionaliteit meer.

## Configuratie en commando's

Controleer eerst of de Gateway API CRD's en een controller met `GatewayClass` in het cluster aanwezig zijn:

```bash safe
kubectl get crd | grep gateway.networking.k8s.io
kubectl get gatewayclass
```

Voorbeeld van een `Gateway`-resource in de centrale `infra`-namespace met een HTTPS-listener op poort 443 (`prod-gateway.yaml`):

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: prod-gateway
  namespace: infra
spec:
  gatewayClassName: cilium
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      hostname: "shop.example.nl"
      tls:
        mode: Terminate
        certificateRefs:
          - name: shop-tls-cert
      allowedRoutes:
        namespaces:
          from: Selector
          selector:
            matchLabels:
              gateway-access: "true"
```

Voorbeeld van een `HTTPRoute` in namespace `shop` met een 90/10 canary-verdeling tussen twee Services zonder annotaties (`shop-httproute.yaml`):

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop-web-route
  namespace: shop
spec:
  parentRefs:
    - name: prod-gateway
      namespace: infra
  hostnames:
    - "shop.example.nl"
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /
      backendRefs:
        - name: shop-v1
          port: 80
          weight: 90
        - name: shop-v2-canary
          port: 80
          weight: 10
```

Pas beide manifests toe en inspecteer de statuscondities van de Gateway en HTTPRoute:

```bash change admin
kubectl apply -f prod-gateway.yaml
kubectl apply -f shop-httproute.yaml
```

```bash safe
kubectl get gateway -n infra
kubectl get httproute -n shop
kubectl describe httproute shop-web-route -n shop
```

## Voorbeeld

Uitvoer van `kubectl get gateway -n infra` en `kubectl get httproute -n shop` na succesvolle koppeling:

```text output
NAME           CLASS    ADDRESS         PROGRAMMED   AGE
prod-gateway   cilium   203.0.113.45    True         6m

NAME             HOSTNAMES             AGE
shop-web-route   ["shop.example.nl"]   4m
```

## Veelvoorkomende fouten

- **`HTTPRoute` wordt niet gekoppeld (`Accepted: False` / `NotAllowedByListeners`)**: De namespace van de `HTTPRoute` voldoet niet aan `allowedRoutes.namespaces` op de `Gateway` (bijvoorbeeld ontbrekend namespace-label `gateway-access=true`).
- **Cross-namespace backend zonder `ReferenceGrant`**: Een `HTTPRoute` in namespace `shop` die verwijst naar een Service in namespace `shared` wordt geweigerd totdat in `shared` een `ReferenceGrant` staat.
- **Hostname-mismatch tussen `Gateway` en `HTTPRoute`**: Als de listener `hostname: "shop.example.nl"` eist en de `HTTPRoute` een ander domein opgeeft, blijft `AttachedRoutes` op `0`.
- **Gateway API CRD's niet geïnstalleerd**: Anders dan `Ingress` zitten Gateway API-resources niet standaard in elke Kubernetes-distributie; de CRD's moeten eerst worden geïnstalleerd.

## Controle achteraf

- `kubectl get gateway prod-gateway -n infra` meldt `PROGRAMMED: True` en een geldig extern `ADDRESS`.
- `kubectl describe gateway prod-gateway -n infra` toont bij de HTTPS-listener `Attached Routes: 1`.
- `kubectl describe httproute shop-web-route -n shop` meldt onder `Status.Parents.Conditions` zowel `Accepted: True` als `ResolvedRefs: True`.

---
id: virt-k8s-k3s-talos-lightweight-clusters
title: Lichtgewicht productie-Kubernetes met K3s en immutable Talos Linux vergelijken
category: virtualisatie
subcategory: Kubernetes
description: Architectuur, beheer en praktijkkeuze tussen K3s op regulier Linux en immutable API-gestuurd Talos Linux voor edge-, homelab- en on-premises clusters.
kind: concept
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, K3s, Talos Linux, Linux]
tags: [kubernetes, k3s, talos, immutable, edge, on-premises, etcd, talosctl, cluster-beheer, lichtgewicht]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-node-drain-onderhoud, virt-k8s-pod-security-standards-restricted, virt-k8s-gateway-api-opvolger-ingress]
status: practice
errorcodes: []
source: K3s & Talos Linux Documentation | https://docs.k3s.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde architectuurkeuze maken tussen **K3s** en **Talos Linux** wanneer je een lichtgewicht, onderhoudsarm Kubernetes-cluster wilt bouwen buiten de grote public clouds (on-premises, Proxmox VE-VM's, edge-locaties of labomgevingen). Beide distributies zijn CNCF-gecertificeerd, maar verschillen fundamenteel in besturingssysteembeheer en aanvalsoppervlak.

## Architectuur en kernbegrippen

**K3s** (van Rancher/SUSE) verpakt alle Kubernetes control-plane- en node-componenten in één enkele binary van circa 70 MB op een standaard Linux-distributie (zoals Debian of Ubuntu). Standaard gebruikt K3s SQLite voor single-node of embedded `etcd` voor een 3-node HA-cluster, en levert het Flannel (CNI), CoreDNS, Traefik en `local-path-provisioner` mee.

**Talos Linux** (van Sidero Labs) is daarentegen een *immutable* besturingssysteem dat uitsluitend is gebouwd om Kubernetes te draaien. Er is geen SSH-daemon, geen bash-shell en geen package manager (`apt`/`dnf`). De volledige OS- en Kubernetes-configuratie verloopt declaratief via een mTLS-beveiligde gRPC-API met `talosctl`, en updates zijn atomische A/B-image-upgrades.

| Kenmerk | K3s | Talos Linux |
| --- | --- | --- |
| Besturingssysteem | Draait op regulier Linux (Debian, Ubuntu, Rocky) | Eigen minimalistisch, read-only immutable Linux-OS |
| Beheer & toegang | SSH + systemd + `kubectl` | Geen SSH/shell; 100% API-gestuurd via `talosctl` + `kubectl` |
| Voetafdruk & doel | Zeer laag RAM-gebruik (~512 MB), ideaal voor edge/ARM en snelle starts | Minimaal aanvalsoppervlak, reproduceerbare on-premises productieclusters |
| High Availability | Embedded `etcd` (`--cluster-init`) of externe SQL-database | Ingebouwde `etcd` met automatische bootstrap en VIP-ondersteuning |
| OS-upgrades | Traditioneel patchen met `apt`/`dnf` + K3s-upgrade | Atomische image-upgrade met `talosctl upgrade` en automatische rollback |
| Troubleshooting | Direct op host met `journalctl`, `crictl`, `ss` | Via `talosctl logs`, `talosctl dmesg`, `talosctl dashboard` |

## Configuratie en commando's

Een 3-node HA K3s-cluster starten met embedded `etcd` op de eerste control-plane node (standaard Traefik uitschakelen als je eigen Gateway API of NGINX gebruikt):

```bash change admin
curl -sfL https://get.k3s.io | sh -s - server \
  --cluster-init \
  --disable traefik \
  --tls-san 10.20.10.10
```

Status van de K3s-service en het cluster controleren:

```bash safe
sudo systemctl status k3s --no-pager
sudo k3s kubectl get nodes -o wide
```

Voor Talos Linux genereer je eerst een declaratieve machineconfiguratie (`controlplane.yaml`, `worker.yaml` en `talosconfig`), pas je die via de API toe op een geboote Talos-node en bootstrap je `etcd`:

```bash change admin
talosctl gen config prod-cluster https://10.20.20.10:6443
talosctl apply-config --insecure --nodes 10.20.20.11 --file controlplane.yaml
talosctl --talosconfig=./talosconfig config endpoint 10.20.20.11
talosctl --talosconfig=./talosconfig bootstrap --nodes 10.20.20.11
talosctl --talosconfig=./talosconfig kubeconfig .
```

Gezondheid van een Talos-cluster inspecteren zonder wijzigingen aan te brengen:

```bash safe
talosctl --nodes 10.20.20.11 health
talosctl --nodes 10.20.20.11 services
kubectl get nodes -o wide
```

## Voorbeeld

Uitvoer van `talosctl --nodes 10.20.20.11 services` op een gezonde Talos control-plane node:

```text output
NODE          SERVICE      STATE     HEALTH   LAST CHANGE   LAST EVENT
10.20.20.11   apid         Running   OK       14d ago       Health check successful
10.20.20.11   containerd   Running   OK       14d ago       Health check successful
10.20.20.11   etcd         Running   OK       14d ago       Health check successful
10.20.20.11   kubelet      Running   OK       14d ago       Health check successful
10.20.20.11   machined     Running   OK       14d ago       Health check successful
```

## Veelvoorkomende fouten

- **K3s HA bouwen met 2 server-nodes**: Embedded `etcd` vereist een oneven quorum (minimaal 3 server-nodes). Met 2 nodes verliest het cluster quorum zodra één node herstart.
- **Talos `bootstrap` op alle control-plane nodes uitvoeren**: `talosctl bootstrap` mag maar op exact één initiële control-plane node worden uitgevoerd; de overige control-plane nodes joinen automatisch zodra hun `controlplane.yaml` is toegepast.
- **Vergeten `--tls-san` of VIP op te nemen bij cluster-init**: Zonder het virtuele IP of DNS-naam in het API-servercertificaat geeft `kubectl` bij failover een `x509: certificate is valid for ...` foutmelding.
- **K3s-host patchen met `reboot` zonder `kubectl drain`**: Ook bij lichtgewicht clusters moet je nodes vooraf legen om verstoring van stateful workloads en `etcd`-quorum te voorkomen.

## Controle achteraf

- `kubectl get nodes -o wide` toont alle control-plane en worker-nodes op `Ready` met dezelfde Kubernetes-versie.
- Voor K3s meldt `sudo k3s kubectl get cs` of `kubectl get --raw='/readyz'` een gezonde control plane (`ok`); voor Talos slaagt `talosctl health` zonder fouten.
- De `kubeconfig` en (voor Talos) `talosconfig` zijn veilig opgeslagen in een versleutelde kluis buiten het cluster.
