---
id: auto-k8s-kustomize-overlays-otap
title: Kubernetes-manifesten beheren voor OTAP met Kustomize overlays
category: automatisering
subcategory: Infrastructure as Code
description: Kubernetes-manifesten zonder sjabloon-duplicatie beheren voor O, T, A en P met Kustomize base- en overlay-structuren.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, Kustomize, YAML, kubectl]
tags: [Kubernetes, Kustomize, overlays, OTAP, manifesten, GitOps, ConfigMapGenerator, patches, kubectl, IaC]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-k8s-fluxcd-gitops-reconciliation, auto-k8s-helmfile-multi-chart-uitrol, yaml-valkuilen-inspringing-quotes-types, git-basis-versiebeheer-scripts]
status: practice
errorcodes: []
source: Kustomize-documentatie | https://kubectl.docs.kubernetes.io/references/kustomize/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je dezelfde Kubernetes-applicatie uitrolt naar Ontwikkel-, Test-, Acceptatie- en Productieomgevingen (OTAP), leidt het kopiëren van YAML-bestanden snel tot configuratiedrift. Kustomize is standaard ingebouwd in `kubectl` en laat je één gedeelde `base` combineren met lichte omgevingsspecifieke `overlays`, zonder complexe sjabloontaal.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `base/` | Bevat gedeelde standaardmanifesten | Deployment, Service en standaard `kustomization.yaml` |
| `overlays/<omgeving>/` | Bevat alleen de afwijkingen per omgeving | Replica-aantallen, image-tags, limieten en hostnamen |
| `resources` | Lijst van YAML-bestanden of mappen die worden ingelezen | Verwijst vanuit een overlay naar `../../base` |
| `patches` | Past velden aan via Strategic Merge of JSON 6902 | CPU/RAM-limieten of `replicas` overschrijven in productie |
| `configMapGenerator` | Genereert ConfigMaps met inhouds-hash als suffix | Forceert een rolling update zodra configuratie wijzigt |
| `images` | Vervangt image-naam of tag declaratief | Pin een specifieke release-tag zonder het Deployment te bewerken |

## Stappenplan en voorbeeldscript

Maak eerst een overzichtelijke mapstructuur aan voor de basis en de omgevingen (`dev`, `test`, `acc`, `prod`):

```bash change
mkdir -p k8s/base k8s/overlays/dev k8s/overlays/prod
```

Plaats in `k8s/base/kustomization.yaml` de gemeenschappelijke bronnen en een `configMapGenerator`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
configMapGenerator:
  - name: app-config
    literals:
      - LOG_LEVEL=info
      - APP_ENV=base
```

Maak daarna `k8s/overlays/prod/kustomization.yaml` aan met alleen de productie-afwijkingen:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: webshop-prod
namePrefix: prod-
resources:
  - ../../base
images:
  - name: registry.example.com/webshop/api
    newTag: v2.4.1
configMapGenerator:
  - name: app-config
    behavior: merge
    literals:
      - LOG_LEVEL=warn
      - APP_ENV=production
patches:
  - target:
      kind: Deployment
      name: webshop-api
    patch: |-
      - op: replace
        path: /spec/replicas
        value: 4
```

Controleer eerst het gerenderde resultaat en de diff tegen het cluster voordat je de wijziging doorvoert:

```bash safe
kubectl kustomize k8s/overlays/prod
kubectl diff -k k8s/overlays/prod
```

Pas de overlay pas toe nadat de diff klopt:

```bash change
kubectl apply -k k8s/overlays/prod
```

## Voorbeeld

```text output
namespace/webshop-prod unchanged
configmap/prod-app-config-8f9k4m2h6t created
service/prod-webshop-api unchanged
deployment.apps/prod-webshop-api configured
```

## Veelvoorkomende fouten

- **Verouderde `bases:`-sleutel gebruiken**: In nieuwere Kustomize-versies is `bases` uitgefaseerd; gebruik altijd `resources:` om naar `../../base` te verwijzen.
- **Ontbrekend `behavior: merge` bij ConfigMapGenerator**: Zonder `behavior: merge` meldt Kustomize een dubbele ConfigMap-naam in de overlay in plaats van de sleutels samen te voegen.
- **Onbedoelde hash-suffix op externe verwijzingen**: Als een extern manifest naar `app-config` verwijst buiten dezelfde Kustomization, wordt de hash-suffix niet meegenomen; stel dan `generatorOptions.disableNameSuffixHash: true` in of breng het manifest onder dezelfde Kustomization.
- **Verkeerde JSON-patch-index of pad**: Een JSON 6902-patch met een niet-bestaand pad zoals `/spec/template/spec/containers/1` faalt hard tijdens `kubectl kustomize`; test daarom altijd lokaal vóór `apply`.

## Controle achteraf

Verifieer dat de gegenereerde manifesten geldig zijn, het juiste aantal replica's draait en de nieuwe ConfigMap-hash door de pods is opgepakt:

```bash safe
kubectl kustomize k8s/overlays/prod | kubectl apply --dry-run=server -f -
kubectl -n webshop-prod get deployment,pods,configmap
kubectl -n webshop-prod rollout status deployment/prod-webshop-api
```

---
id: auto-k8s-helmfile-multi-chart-uitrol
title: Meerdere Helm charts declaratief uitrollen en diffen met Helmfile
category: automatisering
subcategory: Infrastructure as Code
description: Meerdere Helm charts met één declaratief bestand versiebeheerd diffen, synchroniseren en per omgeving uitrollen met Helmfile.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, Helm, Helmfile, YAML]
tags: [Kubernetes, Helm, Helmfile, helm-diff, charts, OTAP, declaratief, GitOps, releases, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-k8s-kustomize-overlays-otap, auto-k8s-fluxcd-gitops-reconciliation, auto-k8s-cert-manager-tls-automatisch, yaml-valkuilen-inspringing-quotes-types]
status: practice
errorcodes: []
source: Helmfile-documentatie | https://helmfile.readthedocs.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Kubernetes-cluster bestaat zelden uit één applicatie: naast je eigen workloads beheer je vaak ingress-controllers, cert-manager, monitoring en logging. Losse `helm upgrade --install`-commando's zijn foutgevoelig en lastig te reproduceren. Met Helmfile leg je alle repositories, chart-versies, waardebestanden en uitrolvolgorde vast in één `helmfile.yaml`.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `repositories` | Definieert Helm-chart-repositories | Centrale registratie van `jetstack`, `ingress-nginx` of OCI-registries |
| `environments` | Koppelt omgevingsvariabelen aan `dev`, `acc`, `prod` | Verschillende waardebestanden per omgeving laden met `-e prod` |
| `releases` | Lijst van Helm-releases met `chart`, `version` en `values` | Exact pinnen van chart-versies per component |
| `needs` | Legt afhankelijkheden tussen releases vast | Eerst `cert-manager` installeren voordat een Ingress met TLS volgt |
| `helmfile diff` | Toont exacte YAML-wijzigingen via de `helm-diff`-plugin | Veilige dry-run in CI/CD en vóór elke productie-uitrol |
| `helmfile apply` | Voert alleen releases uit die daadwerkelijk gewijzigd zijn | Snelle, idempotente synchronisatie zonder onnodige revisies |

## Stappenplan en voorbeeldscript

Installeer eerst de verplichte `helm-diff`-plugin zodat Helmfile verschillen kan berekenen:

```bash change
helm plugin install https://github.com/databus23/helm-diff
```

Maak een `helmfile.yaml` waarin basisinfrastructuur met vaste versies en omgevingswaarden wordt vastgelegd:

```yaml
environments:
  dev:
    values:
      - env/dev.yaml
  prod:
    values:
      - env/prod.yaml

repositories:
  - name: ingress-nginx
    url: https://kubernetes.github.io/ingress-nginx
  - name: jetstack
    url: https://charts.jetstack.io

helmDefaults:
  wait: true
  timeout: 300
  atomic: true
  createNamespace: true

releases:
  - name: cert-manager
    namespace: cert-manager
    chart: jetstack/cert-manager
    version: 1.16.2
    values:
      - crds:
          enabled: true

  - name: ingress-nginx
    namespace: ingress-nginx
    chart: ingress-nginx/ingress-nginx
    version: 4.11.3
    needs:
      - cert-manager/cert-manager
    values:
      - values/ingress-nginx-base.yaml
      - controller:
          replicaCount: {{ .Values.ingressReplicas }}
```

Controleer eerst de syntax en bekijk de volledige diff voor de productie-omgeving voordat je iets uitrolt:

```bash safe
helmfile -e prod lint
helmfile -e prod diff
```

Rol daarna alleen de gewijzigde releases gecontroleerd uit:

```bash change
helmfile -e prod apply
```

## Voorbeeld

```text output
Comparing release=cert-manager, chart=jetstack/cert-manager, namespace=cert-manager
Comparing release=ingress-nginx, chart=ingress-nginx/ingress-nginx, namespace=ingress-nginx
ingress-nginx, ingress-nginx-controller, Deployment (apps) has changed:
  spec:
    replicas: 2 -> 3
Upgrading release=ingress-nginx, chart=ingress-nginx/ingress-nginx, namespace=ingress-nginx
Release "ingress-nginx" has been upgraded. Happy Helming!
```

## Veelvoorkomende fouten

- **Ontbrekende `helm-diff`-plugin**: Zonder `helm-diff` falen `helmfile diff` en `helmfile apply` direct met een foutmelding over een onbekend Helm-subcommando.
- **Geen vaste `version` opgegeven**: Als je `version` weglaat, pakt Helmfile automatisch de nieuwste chart uit de repository, wat onverwachte breaking changes veroorzaakt.
- **Verkeerde `needs`-notatie**: De afhankelijkheid moet de vorm `<namespace>/<release-name>` hebben; alleen de releasenaam werkt alleen als beide releases in dezelfde namespace staan.
- **Geheimen in platte tekst in `values/`**: Commit nooit wachtwoorden in Git; gebruik de `helm-secrets`-plugin (SOPS) of verwijs naar bestaande Kubernetes Secrets.

## Controle achteraf

Controleer de status van alle Helmfile-releases en bevestig dat een herhaalde `diff` geen openstaande wijzigingen meer toont:

```bash safe
helmfile -e prod status
helmfile -e prod diff --detailed-exitcode
helm list --all-namespaces
```

---
id: auto-k8s-fluxcd-gitops-reconciliation
title: GitOps-automatisering op Kubernetes met Flux CD
category: automatisering
subcategory: CI/CD
description: Kubernetes-clusters continu en declaratief synchroniseren vanuit Git met Flux CD via GitRepository, Kustomization en HelmRelease.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, Flux CD, GitOps, Helm, Kustomize]
tags: [FluxCD, GitOps, Kubernetes, GitRepository, Kustomization, HelmRelease, reconciliation, drift-detectie, CI/CD, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-k8s-kustomize-overlays-otap, auto-k8s-helmfile-multi-chart-uitrol, git-basis-versiebeheer-scripts, ci-cd-github-actions-basis]
status: practice
errorcodes: []
source: Flux CD-documentatie | https://fluxcd.io/flux/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij traditionele push-based CI/CD hebben pipelines brede cluster-admin-rechten nodig en ontstaat er ongemerkt configuratiedrift wanneer iemand handmatig `kubectl edit` uitvoert. Flux CD draait als pull-based GitOps-controller in het cluster, haalt periodiek de gewenste status op uit Git en herstelt afwijkingen automatisch.

## Kernonderdelen en opties

| Onderdeel | API-groep | Functie |
| --- | --- | --- |
| `GitRepository` | `source.toolkit.fluxcd.io/v1` | Pollt een Git-branch of tag en maakt de inhoud lokaal beschikbaar |
| `HelmRepository` | `source.toolkit.fluxcd.io/v1` | Haalt Helm-chart-indexen of OCI-charts op |
| `Kustomization` | `kustomize.toolkit.fluxcd.io/v1` | Past manifesten uit een bron toe met healthchecks en pruning |
| `HelmRelease` | `helm.toolkit.fluxcd.io/v2` | Beheert Helm-installaties, upgrades en automatische rollbacks |
| `prune: true` | Optie in `Kustomization` | Verwijdert resources uit het cluster zodra ze uit Git verdwijnen |
| `interval` | Optie in alle Flux-CRD's | Bepaalt hoe vaak Flux op drift controleert en opnieuw toepast |

## Stappenplan en voorbeeldscript

Controleer eerst of het cluster voldoet aan de voorwaarden van Flux en bootstrap de controllers naar je Git-repository (gebruik een token in een omgevingsvariabele, nooit hardcoded):

```bash safe
flux check --pre
```

```bash change
export GITHUB_TOKEN="<PERSONAL_ACCESS_TOKEN>"
flux bootstrap github \
  --owner=mijn-org \
  --repository=k8s-fleet-config \
  --branch=main \
  --path=clusters/prod \
  --personal=false
```

Definieer daarna in de Git-repository een `GitRepository`-bron en een Flux `Kustomization` met `prune: true` en een `dependsOn`-keten. Eerst `apps-source.yaml`:

```yaml
apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: webshop-apps
  namespace: flux-system
spec:
  interval: 5m
  url: https://github.com/mijn-org/webshop-manifests
  ref:
    branch: main
```

Koppel vervolgens `apps-kustomization.yaml` aan deze bron:

```yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: webshop-prod
  namespace: flux-system
spec:
  interval: 10m
  path: ./k8s/overlays/prod
  prune: true
  wait: true
  timeout: 3m
  sourceRef:
    kind: GitRepository
    name: webshop-apps
```

Voor Helm-charts gebruik je een `HelmRelease` met automatische rollback bij mislukte upgrades:

```yaml
apiVersion: helm.toolkit.fluxcd.io/v2
kind: HelmRelease
metadata:
  name: redis-cache
  namespace: webshop-prod
spec:
  interval: 15m
  chart:
    spec:
      chart: redis
      version: "20.x"
      sourceRef:
        kind: HelmRepository
        name: bitnami
        namespace: flux-system
  upgrade:
    remediation:
      retries: 3
```

Forceer desgewenst direct een synchronisatie zonder op het interval te wachten:

```bash change
flux reconcile source git webshop-apps
flux reconcile kustomization webshop-prod --with-source
```

## Voorbeeld

```text output
► annotating GitRepository webshop-apps in flux-system namespace
✔ GitRepository annotated
◎ waiting for GitRepository reconciliation
✔ fetched revision main@sha1:9a4c2d1f7e8b3c0a5d6e1f2a3b4c5d6e7f8a9b0c
✔ applied revision main@sha1:9a4c2d1f7e8b3c0a5d6e1f2a3b4c5d6e7f8a9b0c
```

## Veelvoorkomende fouten

- **Handmatige `kubectl apply` naast Flux**: Flux overschrijft handmatige wijzigingen bij de volgende reconciliation-cyclus. Voer wijzigingen altijd via Git door of pauzeer tijdelijk met `flux suspend kustomization`.
- **Vergeten `prune: true` in te schakelen**: Zonder `prune: true` blijven verwijderde Deployments en Services als wees-objecten in het cluster achter.
- **Ontbrekende RBAC voor cross-namespace `sourceRef`**: Standaard blokkeert Flux soms cross-namespace verwijzingen als `--no-cross-namespace-refs=true` is ingesteld; controleer de controller-vlaggen.
- **Kapotte YAML in `main` blokkeert hele Kustomization**: Eén ongeldig manifest laat de hele Kustomization op `Ready=False` staan; valideer YAML altijd eerst in een pull-request-pipeline.

## Controle achteraf

Controleer de status van alle Flux-controllers, bronnen, Kustomizations en HelmReleases:

```bash safe
flux check
flux get all -A
flux events --for Kustomization/webshop-prod
```

---
id: auto-k8s-kyverno-policy-automatisering
title: Kubernetes-beleid automatisch afdwingen en muteren met Kyverno
category: automatisering
subcategory: Cloud en provisioning
description: Beveiligings- en standaardbeleid zoals non-root, verplichte labels en toegestane image-registries automatisch afdwingen met Kyverno.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, Kyverno, YAML, Admission Controller]
tags: [Kubernetes, Kyverno, Policy-as-Code, security, non-root, labels, registry, admission-controller, compliance, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-k8s-fluxcd-gitops-reconciliation, auto-k8s-helmfile-multi-chart-uitrol, dockerfile-recepten-voor-beheerders, yaml-valkuilen-inspringing-quotes-types]
status: practice
errorcodes: []
source: Kyverno-documentatie | https://kyverno.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige reviews van Kubernetes-manifesten zijn niet schaalbaar en voorkomen niet dat een verkeerd geconfigureerde pod als `root` start of een onbekende Docker Hub-image trekt. Kyverno draait als Kubernetes Admission Controller en gebruikt gewone YAML-policies (zonder aparte taal zoals Rego) om resources automatisch te valideren, te muteren of aan te vullen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `ClusterPolicy` | Beleid dat voor het hele cluster geldt | Algemene beveiligingseisen zoals `runAsNonRoot` |
| `Policy` | Beleid beperkt tot één namespace | Teamspecifieke naamgeving of netwerkregels |
| `validationFailureAction: Audit` | Logt overtredingen in PolicyReports zonder te blokkeren | Veilige introductie op bestaande clusters |
| `validationFailureAction: Enforce` | Weigert niet-conforme resources bij de API-server | Harde afdwinging nadat bestaande workloads zijn hersteld |
| `validate` | Controleert of velden aan een patroon voldoen | Verplichte labels (`team`, `env`) of toegestane registry |
| `mutate` | Past manifesten automatisch aan vóór opslag | Standaard `automountServiceAccountToken: false` toevoegen |

## Stappenplan en voorbeeldscript

Installeer Kyverno via Helm in een eigen namespace:

```bash change
helm repo add kyverno https://kyverno.github.io/kyverno/
helm repo update
helm upgrade --install kyverno kyverno/kyverno \
  --namespace kyverno --create-namespace \
  --set admissionController.replicas=3
```

Maak een `ClusterPolicy` (`require-security-and-registry.yaml`) die verplichte labels, een vertrouwde container-registry en `runAsNonRoot` afdwingt. Begin op bestaande clusters eerst met `Audit` en schakel daarna over op `Enforce`:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-baseline-security
spec:
  validationFailureAction: Enforce
  background: true
  rules:
    - name: require-owner-label
      match:
        any:
          - resources:
              kinds:
                - Pod
      validate:
        message: "Label 'app.kubernetes.io/part-of' is verplicht op elke Pod."
        pattern:
          metadata:
            labels:
              app.kubernetes.io/part-of: "?*"

    - name: restrict-image-registry
      match:
        any:
          - resources:
              kinds:
                - Pod
      validate:
        message: "Alleen images uit registry.example.com zijn toegestaan."
        pattern:
          spec:
            containers:
              - image: "registry.example.com/*"

    - name: require-non-root
      match:
        any:
          - resources:
              kinds:
                - Pod
      validate:
        message: "Containers moeten draaien met securityContext.runAsNonRoot: true."
        pattern:
          spec:
            =(securityContext):
              =(runAsNonRoot): true
            containers:
              - securityContext:
                  runAsNonRoot: true
```

Pas het beleid toe en test een manifest lokaal met de Kyverno CLI voordat je uitrolt:

```bash change
kubectl apply -f require-security-and-registry.yaml
```

```bash safe
kyverno apply require-security-and-registry.yaml --resource test-pod.yaml
```

## Voorbeeld

```text output
Applying 3 policy rule(s) to 1 resource(s)...

policy require-baseline-security -> resource default/Pod/onveilige-pod failed:
1. restrict-image-registry: validation error: Alleen images uit registry.example.com zijn toegestaan.
2. require-non-root: validation error: Containers moeten draaien met securityContext.runAsNonRoot: true.

pass: 1, fail: 2, warn: 0, error: 0, skip: 0
```

## Veelvoorkomende fouten

- **Direct `Enforce` inschakelen op `kube-system`**: Systeemcomponenten zoals `coredns` of CNI-plugins gebruiken vaak andere registries of host-rechten. Sluit `kube-system` uit via `exclude` of de Kyverno `resourceFilters`.
- **Vergeten van `initContainers` en `ephemeralContainers`**: Een regel die alleen `spec.containers` controleert laat onveilige `initContainers` door; neem deze ook op in productiepolicies.
- **Webhook-deadlock bij één Kyverno-replica**: Als de enige Kyverno-pod herstart terwijl `failurePolicy: Fail` actief is, kunnen nieuwe pods niet starten. Draai in productie altijd minimaal 2 of 3 replica's.
- **Geen `background: true` ingesteld**: Zonder achtergrondscans zie je bestaande overtredingen niet terug in `PolicyReport`-objecten.

## Controle achteraf

Controleer of het beleid actief is en bekijk de gegenereerde compliance-rapporten over alle namespaces:

```bash safe
kubectl get clusterpolicy
kubectl get policyreport -A
kubectl describe clusterpolicy require-baseline-security
```

---
id: auto-k8s-cronjobs-onderhoud-backup-pods
title: Periodieke back-ups en onderhoudstaken draaien als Kubernetes CronJob
category: automatisering
subcategory: Cloud en provisioning
description: Database-back-ups en opschoontaken betrouwbaar en zonder overlap automatiseren met Kubernetes CronJobs en concurrencyPolicy Forbid.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, CronJob, PostgreSQL, Bash]
tags: [Kubernetes, CronJob, backup, concurrencyPolicy, Forbid, onderhoud, PostgreSQL, activeDeadlineSeconds, automatisering, scheduling]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-k8s-velero-geautomatiseerde-backups, auto-k8s-kyverno-policy-automatisering, auto-k8s-stern-kubectx-cli-workflows, docker-compose-healthcheck-startvolgorde]
status: practice
errorcodes: []
source: Kubernetes-documentatie CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodieke taken zoals logische database-dumps, cache-opschoning en rapportage-exports horen niet thuis op losse beheerservers met handmatige crontabs. Met een Kubernetes `CronJob` draaien deze taken versiebeheerd, met resource-limieten, geheimenbeheer en bescherming tegen overlappende uitvoeringen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `schedule` | Cron-expressie in standaard 5-veldsformaat | `0 2 * * *` voor dagelijks om 02:00 |
| `timeZone` | IANA-tijdzone voor het schema (K8s 1.27+) | `Europe/Amsterdam` zodat zomer- en wintertijd kloppen |
| `concurrencyPolicy: Forbid` | Slaat een nieuwe run over als de vorige nog draait | Voorkomt dubbele database-dumps en I/O-overbelasting |
| `startingDeadlineSeconds` | Maximale vertraging waarbinnen een gemiste run nog start | Voorkomt een storm aan vertraagde jobs na onderhoud |
| `activeDeadlineSeconds` | Maximale looptijd van de onderliggende Job | Beëindigt vastgelopen back-up-pods automatisch |
| `successfulJobsHistoryLimit` | Aantal bewaarde geslaagde Jobs (en pods) | Houdt de cluster-API schoon (bijv. `3` succesvol, `3` gefaald) |

## Stappenplan en voorbeeldscript

Maak eerst een Secret aan met de databasegegevens (of beheer dit via External Secrets / SOPS) en zorg voor een doel-PVC voor de dumpbestanden:

```bash change
kubectl -n db-prod create secret generic pg-backup-creds \
  --from-literal=PGHOST=postgres-prod.db-prod.svc.cluster.local \
  --from-literal=PGUSER=backup_ro \
  --from-literal=PGPASSWORD='<DB_BACKUP_PASSWORD>' \
  --from-literal=PGDATABASE=webshop
```

Definieer de `CronJob` (`pg-backup-cronjob.yaml`) met `concurrencyPolicy: Forbid`, een veilige `securityContext` en opschoning van dumps ouder dan 7 dagen:

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: postgres-nightly-backup
  namespace: db-prod
spec:
  schedule: "0 2 * * *"
  timeZone: "Europe/Amsterdam"
  concurrencyPolicy: Forbid
  startingDeadlineSeconds: 600
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      backoffLimit: 1
      activeDeadlineSeconds: 1800
      template:
        spec:
          restartPolicy: Never
          securityContext:
            runAsNonRoot: true
            runAsUser: 999
          containers:
            - name: pg-dump
              image: registry.example.com/postgres:16-alpine
              envFrom:
                - secretRef:
                    name: pg-backup-creds
              command:
                - /bin/sh
                - -euo
                - pipefail
                - -c
                - |
                  TS=$(date +%Y%m%d-%H%M%S)
                  OUT="/backups/${PGDATABASE}-${TS}.sql.gz"
                  pg_dump --no-owner --format=plain | gzip > "${OUT}"
                  find /backups -name "${PGDATABASE}-*.sql.gz" -mtime +7 -delete
                  ls -lh "${OUT}"
              resources:
                requests:
                  cpu: "100m"
                  memory: "256Mi"
                limits:
                  cpu: "500m"
                  memory: "512Mi"
              volumeMounts:
                - name: backup-storage
                  mountPath: /backups
          volumes:
            - name: backup-storage
              persistentVolumeClaim:
                claimName: pg-backups-pvc
```

Rol de CronJob uit en test direct met een eenmalige handmatige run:

```bash change
kubectl apply -f pg-backup-cronjob.yaml
kubectl -n db-prod create job --from=cronjob/postgres-nightly-backup manual-test-01
```

## Voorbeeld

```text output
cronjob.batch/postgres-nightly-backup created
job.batch/manual-test-01 created
-rw-r--r--    1 postgres postgres    48.3M Dec  9 21:48 /backups/webshop-20261209-214802.sql.gz
```

## Veelvoorkomende fouten

- **`concurrencyPolicy: Allow` laten staan**: Dit is de standaardwaarde; als een zware back-up langer duurt dan het interval, starten meerdere dumps tegelijk en loopt de database vast.
- **Tijdzone vergeten**: Zonder `timeZone` draait een CronJob in UTC, waardoor een nachtelijke taak in de zomertijd twee uur verschuift.
- **Geen `set -o pipefail` bij een pipe naar `gzip`**: Zonder `pipefail` ziet Kubernetes exitcode `0` van `gzip`, zelfs als `pg_dump` faalde en een leeg bestand produceerde.
- **Te hoge `backoffLimit` bij een database-lock**: Bij `backoffLimit: 6` (standaard) blijft de pod herhaaldelijk falen en de database belasten; houd `backoffLimit` laag (`1` of `2`).

## Controle achteraf

Controleer het schema, de status van de handmatige test-job en de uitvoer in de pod-logs:

```bash safe
kubectl -n db-prod get cronjob postgres-nightly-backup
kubectl -n db-prod get jobs --watch=false
kubectl -n db-prod logs job/manual-test-01
```

---
id: auto-k8s-cert-manager-tls-automatisch
title: TLS-certificaten op Kubernetes automatisch uitgeven en vernieuwen met cert-manager
category: automatisering
subcategory: Cloud en provisioning
description: X.509 TLS-certificaten op Kubernetes volledig geautomatiseerd aanvragen, opslaan in Secrets en tijdig vernieuwen met cert-manager.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, cert-manager, Let's Encrypt, ACME, Ingress]
tags: [Kubernetes, cert-manager, TLS, SSL, LetsEncrypt, ACME, ClusterIssuer, Ingress, certificaten, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-k8s-external-dns-automatische-records, auto-k8s-helmfile-multi-chart-uitrol, auto-k8s-fluxcd-gitops-reconciliation, yaml-valkuilen-inspringing-quotes-types]
status: practice
errorcodes: []
source: cert-manager-documentatie | https://cert-manager.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen TLS-certificaten behoren tot de meest voorkomende oorzaken van onnodige downtime. Met `cert-manager` op Kubernetes vraag je automatisch certificaten aan via ACME (zoals Let's Encrypt) of een interne PKI, worden ze direct als Kubernetes `Secret` opgeslagen en standaard ruim vóór de vervaldatum automatisch vernieuwd.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `ClusterIssuer` | Clusterbrede certificaatuitgever | Eén centrale Let's Encrypt-koppeling voor alle namespaces |
| `Issuer` | Namespace-gebonden certificaatuitgever | Aparte interne CA of andere DNS-provider per team |
| `Certificate` | Declaratieve aanvraag van een TLS-certificaat | Expliciet beheer van SAN's, sleuteltype en vernieuwing |
| `http01`-solver | Bewijst domeineigendom via tijdelijke HTTP-route | Snelste methode voor publiek bereikbare Ingress-hosts |
| `dns01`-solver | Bewijst domeineigendom via een TXT-record in DNS | Nodig voor wildcard-certificaten (`*.example.com`) of interne clusters |
| `cert-manager.io/cluster-issuer` | Ingress-annotatie | Maakt automatisch een `Certificate` aan op basis van `spec.tls` |

## Stappenplan en voorbeeldscript

Installeer `cert-manager` inclusief CRD's via Helm:

```bash change
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm upgrade --install cert-manager jetstack/cert-manager \
  --namespace cert-manager --create-namespace \
  --version v1.16.2 \
  --set crds.enabled=true
```

Maak een `ClusterIssuer` (`clusterissuer-letsencrypt-prod.yaml`) voor Let's Encrypt met een HTTP-01-solver via `ingress-nginx` (test in acceptatie altijd eerst met de staging-URL om rate-limits te voorkomen):

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    email: beheer@example.com
    server: https://acme-v02.api.letsencrypt.org/directory
    privateKeySecretRef:
      name: letsencrypt-prod-account-key
    solvers:
      - http01:
          ingress:
            ingressClassName: nginx
```

Koppel daarna een `Ingress` (`app-ingress.yaml`) aan deze `ClusterIssuer`; cert-manager maakt dan zelf het `Certificate`-object en het TLS-`Secret` aan:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: webshop-ingress
  namespace: webshop-prod
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - shop.example.com
      secretName: shop-example-com-tls
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: webshop-api
                port:
                  number: 80
```

Rol de `ClusterIssuer` en de `Ingress` uit:

```bash change
kubectl apply -f clusterissuer-letsencrypt-prod.yaml
kubectl apply -f app-ingress.yaml
```

## Voorbeeld

```text output
NAME                   READY   SECRET                 AGE
shop-example-com-tls   True    shop-example-com-tls   42s
```

## Veelvoorkomende fouten

- **Rate-limit van Let's Encrypt raken tijdens testen**: Meerdere mislukte aanvragen tegen de productie-URL blokkeren het domein tijdelijk. Gebruik altijd eerst `https://acme-staging-v02.api.letsencrypt.org/directory`.
- **Poort 80 geblokkeerd door firewall of WAF**: De `http01`-challenge vereist dat `/.well-known/acme-challenge/` bereikbaar is via HTTP op poort 80; gebruik `dns01` als poort 80 niet open mag.
- **Verkeerde `ingressClassName` in de solver**: Als het cluster `traefik` of een eigen IngressClass gebruikt in plaats van `nginx`, blijft de tijdelijke solver-pod onbereikbaar en blijft de `Challenge` op `Pending`.
- **Vergeten CRD's mee te installeren**: Zonder `--set crds.enabled=true` faalt het aanmaken van `ClusterIssuer` direct met `no matches for kind "ClusterIssuer"`.

## Controle achteraf

Controleer de status van de `ClusterIssuer`, het `Certificate` en eventuele lopende ACME-challenges:

```bash safe
kubectl get clusterissuer letsencrypt-prod
kubectl -n webshop-prod get certificate,certificaterequest,order,challenge
kubectl -n webshop-prod describe certificate shop-example-com-tls
```

---
id: auto-k8s-external-dns-automatische-records
title: DNS-records automatisch synchroniseren vanuit Ingress met ExternalDNS
category: automatisering
subcategory: Cloud en provisioning
description: DNS-records bij Cloudflare, Azure DNS of Route53 automatisch aanmaken en bijwerken op basis van Kubernetes Ingress- en Service-objecten met ExternalDNS.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, ExternalDNS, DNS, Ingress, Helm]
tags: [Kubernetes, ExternalDNS, DNS, Cloudflare, Route53, Azure-DNS, Ingress, TXT-registry, automatisering, provisioning]
wp: [P2-K1-W2, B1-K2-W1]
related: [auto-k8s-cert-manager-tls-automatisch, auto-k8s-helmfile-multi-chart-uitrol, terraform-iac-concept-basis, auto-k8s-fluxcd-gitops-reconciliation]
status: practice
errorcodes: []
source: ExternalDNS-documentatie | https://kubernetes-sigs.github.io/external-dns/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een nieuwe applicatie of Ingress uitrolt op Kubernetes, moet er ook een A- of CNAME-record worden aangemaakt bij de DNS-provider. Handmatige DNS-wijzigingen vertragen deployments en laten verouderde records achter. ExternalDNS leest Kubernetes Ingress- en Service-objecten uit en houdt DNS-zones automatisch synchroon.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `provider.name` | Kiest de DNS-backend (`cloudflare`, `azure`, `aws`) | Koppeling met de gewenste publieke of private DNS-zone |
| `domainFilters` | Beperkt wijzigingen tot specifieke domeinen | Voorkomt dat ExternalDNS per ongeluk andere zones aanpast |
| `policy: upsert-only` | Maakt en wijzigt records, maar verwijdert ze nooit | Veiligste startinstelling voor productieclusters |
| `policy: sync` | Maakt, wijzigt én verwijdert DNS-records | Volledige levenscyclusbeheer inclusief opschoning |
| `txtOwnerId` | Unieke cluster-ID opgeslagen in begeleidende TXT-records | Voorkomt conflicten wanneer meerdere clusters dezelfde zone delen |
| `external-dns.alpha.kubernetes.io/ttl` | Annotatie op Ingress of Service | Stelt een specifieke TTL (in seconden) per host in |

## Stappenplan en voorbeeldscript

Sla de API-token voor de DNS-provider (hier Cloudflare met beperkte zone-rechten) eerst veilig op in een Kubernetes Secret:

```bash change
kubectl create namespace external-dns
kubectl -n external-dns create secret generic cloudflare-api-token \
  --from-literal=api-token='<CLOUDFLARE_DNS_EDIT_TOKEN>'
```

Maak een Helm-waardebestand (`external-dns-values.yaml`) met `domainFilters`, `txtOwnerId` en een veilige `policy`:

```yaml
provider:
  name: cloudflare

env:
  - name: CF_API_TOKEN
    valueFrom:
      secretKeyRef:
        name: cloudflare-api-token
        key: api-token

sources:
  - ingress
  - service

domainFilters:
  - example.com

policy: upsert-only
registry: txt
txtOwnerId: k8s-prod-eu-01
txtPrefix: _extdns.
interval: 1m
```

Installeer ExternalDNS via de officiële Kubernetes-SIGs Helm-chart:

```bash change
helm repo add external-dns https://kubernetes-sigs.github.io/external-dns/
helm repo update
helm upgrade --install external-dns external-dns/external-dns \
  --namespace external-dns \
  -f external-dns-values.yaml
```

Voeg desgewenst TTL- en proxy-annotaties toe aan je bestaande `Ingress`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: webshop-ingress
  namespace: webshop-prod
  annotations:
    external-dns.alpha.kubernetes.io/ttl: "300"
    external-dns.alpha.kubernetes.io/cloudflare-proxied: "false"
spec:
  ingressClassName: nginx
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: webshop-api
                port:
                  number: 80
```

## Voorbeeld

```text output
time="2026-12-09T21:52:11Z" level=info msg="Changing record." action=CREATE record=shop.example.com ttl=300 type=A zone=example.com
time="2026-12-09T21:52:11Z" level=info msg="Changing record." action=CREATE record=_extdns.shop.example.com ttl=300 type=TXT zone=example.com
```

## Veelvoorkomende fouten

- **Dezelfde `txtOwnerId` op twee clusters**: Twee clusters met dezelfde `txtOwnerId` overschrijven elkaars DNS-records continu. Geef elk cluster een unieke naam zoals `k8s-prod-eu-01`.
- **Direct `policy: sync` zonder `domainFilters`**: Een foutieve configuratie of te brede scope kan bestaande handmatige DNS-records verwijderen als de eigendoms-TXT ontbreekt of botst. Start altijd met `upsert-only` en `--dry-run`.
- **Ingress zonder `status.loadBalancer.ingress`**: ExternalDNS gebruikt het externe IP of de hostnaam uit het `status`-veld van de Ingress. Als de Ingress-controller geen adres rapporteert, worden er geen records aangemaakt.
- **Te ruime cloud-rechten**: Gebruik nooit een Global API Key; beperk het token of de IAM/Managed Identity-rol strikt tot de doelzone.

## Controle achteraf

Controleer de logs van ExternalDNS en verifieer het aangemaakte A- en TXT-record rechtstreeks via DNS:

```bash safe
kubectl -n external-dns logs deploy/external-dns --tail=50
dig +short A shop.example.com
dig +short TXT _extdns.shop.example.com
```

---
id: auto-k8s-velero-geautomatiseerde-backups
title: Kubernetes-namespaces en Persistent Volumes back-uppen met Velero
category: automatisering
subcategory: Cloud en provisioning
description: Kubernetes-manifesten en Persistent Volumes periodiek back-uppen naar object storage en gecontroleerd herstellen met Velero.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, Velero, S3, Persistent Volumes]
tags: [Kubernetes, Velero, backup, restore, disaster-recovery, PersistentVolume, S3, Schedule, snapshots, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-k8s-cronjobs-onderhoud-backup-pods, auto-k8s-fluxcd-gitops-reconciliation, auto-k8s-helmfile-multi-chart-uitrol, terraform-iac-concept-basis]
status: practice
errorcodes: []
source: Velero-documentatie | https://velero.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Git-repository bevat je declaratieve manifesten, maar niet de live data op Persistent Volumes of dynamisch aangemaakte Secrets en PVC-koppelingen. Velero maakt consistente, geplande back-ups van zowel Kubernetes-API-objecten als volume-data naar S3-compatibele object storage (zoals AWS S3, MinIO of Azure Blob) en maakt herstel per namespace mogelijk.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `BackupStorageLocation` | Doelbucket voor Kubernetes-objecten en metadata | S3-bucket met versleuteling en retentiebeleid |
| `VolumeSnapshotLocation` | Cloud- of CSI-snapshotlocatie voor blokopslag | Snelle, incrementele volume-snapshots |
| `--default-volumes-to-fs-backup` | Bestandssysteemback-up via Kopia (Node Agent) | Werkt ook op clusters zonder CSI-snapshotondersteuning |
| `Schedule` | Periodiek back-upschema in cron-formaat | Dagelijkse back-up met automatische TTL-opschoning |
| `velero restore` | Herstelt objecten en volumes (ook naar een andere namespace) | Disaster recovery en periodieke restore-drills |
| `pre/post` backup hooks | Voert een commando in een pod uit vóór/na de snapshot | Database-buffers flushen of tijdelijk bevriezen voor consistentie |

## Stappenplan en voorbeeldscript

Installeer Velero met de AWS/S3-plugin en de Node Agent (Kopia) voor bestandsniveau-volumeback-ups. Bewaar de S3-toegangsgegevens lokaal in een tijdelijk bestand met beperkte rechten (nooit in Git):

```bash change
cat <<'EOF' > /tmp/velero-credentials
[default]
aws_access_key_id=<S3_ACCESS_KEY>
aws_secret_access_key=<S3_SECRET_KEY>
EOF
chmod 600 /tmp/velero-credentials

velero install \
  --provider aws \
  --plugins velero/velero-plugin-for-aws:v1.11.0 \
  --bucket k8s-backups-prod \
  --secret-file /tmp/velero-credentials \
  --use-node-agent \
  --default-volumes-to-fs-backup \
  --backup-location-config region=eu-central-1,s3ForcePathStyle="true",s3Url=https://s3.example.com

rm -f /tmp/velero-credentials
```

Maak daarna een periodiek back-upschema (`velero-schedule-prod.yaml`) dat dagelijks om 03:00 de namespace `webshop-prod` veiligstelt met 30 dagen retentie:

```yaml
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: daily-webshop-prod
  namespace: velero
spec:
  schedule: "0 3 * * *"
  template:
    includedNamespaces:
      - webshop-prod
    ttl: 720h0m0s
    defaultVolumesToFsBackup: true
    includeClusterResources: false
```

Pas het schema toe en test direct met een eenmalige back-up en een veilige restore-drill naar een aparte test-namespace:

```bash change
kubectl apply -f velero-schedule-prod.yaml
velero backup create --from-schedule daily-webshop-prod --wait
velero restore create drill-webshop-01 \
  --from-backup daily-webshop-prod-20261209030000 \
  --namespace-mappings webshop-prod:webshop-restore-test \
  --wait
```

## Voorbeeld

```text output
Backup request "daily-webshop-prod-20261209030000" submitted successfully.
Waiting for backup to complete. You may safely press ctrl-c to stop waiting - your backup will continue in the background.
Backup completed with status: Completed. You may check for more information using the commands `velero backup describe daily-webshop-prod-20261209030000` and `velero backup logs daily-webshop-prod-20261209030000`.
```

## Veelvoorkomende fouten

- **Nooit een restore-drill uitvoeren**: Een back-up met status `Completed` garandeert niet dat een database consistent herstelt. Test regelmatig met `--namespace-mappings` naar een tijdelijke namespace.
- **`PartiallyFailed` door ontbrekende Node Agent-rechten**: Bij Kopia-volumeback-ups moet de Velero `node-agent` DaemonSet op alle worker-nodes draaien met toegang tot het kubelet-pad.
- **StorageClass bestaat niet op het herstelcluster**: Bij herstel naar een nieuw cluster met een andere StorageClass-naam blijven PVC's op `Pending` staan; gebruik een `change-storage-class` ConfigMap-mapping.
- **Te ruime `includeClusterResources` bij gedeelde clusters**: Clusterbrede objecten zoals ClusterRoles of CRD's kunnen bestaande instellingen overschrijven bij herstel; zet deze op `false` voor applicatie-specifieke back-ups.

## Controle achteraf

Controleer de status van de back-uplocatie, het schema en het gedetailleerde rapport van de laatste back-up en restore:

```bash safe
velero backup-location get
velero schedule get
velero backup describe daily-webshop-prod-20261209030000 --details
kubectl -n webshop-restore-test get pods,pvc
```

---
id: auto-k8s-kind-k3d-ci-testclusters
title: Tijdelijke Kubernetes-clusters draaien in CI/CD met kind of k3d
category: automatisering
subcategory: CI/CD
description: Snelle, geïsoleerde Kubernetes-testclusters opstarten binnen CI/CD-pipelines met kind of k3d om Helm charts en manifesten end-to-end te testen.
kind: procedure
platform: Kubernetes / CI-CD
difficulty: gemiddeld
tech: [Kubernetes, kind, k3d, GitHub Actions, Docker]
tags: [Kubernetes, kind, k3d, CI/CD, GitHub-Actions, integratietests, testcluster, Docker, Kustomize, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [ci-cd-github-actions-basis, auto-k8s-kustomize-overlays-otap, auto-k8s-helmfile-multi-chart-uitrol, dockerfile-recepten-voor-beheerders]
status: practice
errorcodes: []
source: kind-documentatie | https://kind.sigs.k8s.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische linters zoals `kubeconform` of `helm lint` vinden syntaxfouten, maar detecteren geen falende readiness-probes, ontbrekende RBAC-rechten of kapotte Ingress-routes. Door tijdens een CI/CD-run binnen 30 tot 60 seconden een wegwerpcluster te starten met `kind` (Kubernetes in Docker) of `k3d` (K3s in Docker), voer je volledige integratietests uit vóór elke merge.

## Kernonderdelen en opties

| Onderdeel | `kind` | `k3d` |
| --- | --- | --- |
| Onderliggende distributie | Upstream Kubernetes (kubeadm) | Lichtgewicht K3s |
| Opstartsnelheid | ~45–60 seconden | ~20–35 seconden |
| Geheugengebruik | Gemiddeld (~1–2 GB) | Laag (~512 MB–1 GB) |
| Lokale image laden | `kind load docker-image <img:tag>` | `k3d image import <img:tag>` |
| Standaard Ingress | Handmatig installeren | Traefik standaard inbegrepen (optioneel uit te schakelen) |
| Beste keuze voor | Exacte upstream K8s-compatibiliteit en CRD-tests | Zeer snelle CI-runners met beperkt geheugen |

## Stappenplan en voorbeeldscript

Maak een minimale clusterconfiguratie (`ci/kind-config.yaml`) met poortmapping naar de host voor HTTP-smoke-tests:

```yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
    extraPortMappings:
      - containerPort: 30080
        hostPort: 8080
        protocol: TCP
```

Voeg een GitHub Actions-workflow (`.github/workflows/k8s-integration.yml`) toe die het image bouwt, direct in het tijdelijke cluster laadt, de Kustomize-overlay uitrolt en de gezondheid test:

```yaml
name: Kubernetes integratietest

on:
  pull_request:
    branches: [main]

jobs:
  e2e-kind:
    runs-on: ubuntu-latest
    steps:
      - name: Code ophalen
        uses: actions/checkout@v4

      - name: Containerimage bouwen
        run: docker build -t webshop-api:ci-${{ github.sha }} .

      - name: Tijdelijk kind-cluster starten
        uses: helm/kind-action@v1
        with:
          cluster_name: ci-test
          config: ci/kind-config.yaml

      - name: Lokaal image in kind laden
        run: kind load docker-image webshop-api:ci-${{ github.sha }} --name ci-test

      - name: Manifesten uitrollen en rollout afwachten
        run: |
          kubectl apply -k k8s/overlays/dev
          kubectl -n webshop-dev set image deployment/webshop-api api=webshop-api:ci-${{ github.sha }}
          kubectl -n webshop-dev rollout status deployment/webshop-api --timeout=120s

      - name: Smoke-test uitvoeren
        run: curl --fail --retry 5 --retry-delay 2 http://127.0.0.1:8080/healthz
```

Wil je hetzelfde lokaal met `k3d` uitvoeren en daarna schoon opruimen, gebruik dan dit korte shellscript:

```bash change
k3d cluster create ci-local --port "8080:30080@server:0" --wait
k3d image import webshop-api:local -c ci-local
kubectl apply -k k8s/overlays/dev
kubectl -n webshop-dev rollout status deployment/webshop-api --timeout=120s
k3d cluster delete ci-local
```

## Voorbeeld

```text output
Creating cluster "ci-test" ...
 ✓ Ensuring node image (kindest/node:v1.31.2)
 ✓ Preparing nodes
 ✓ Starting control-plane
Image: "webshop-api:ci-9a4c2d1" with ID "sha256:4b1e..." found to be present on node "ci-test-control-plane"
deployment "webshop-api" successfully rolled out
{"status":"ok"}
```

## Veelvoorkomende fouten

- **`ImagePullBackOff` ondanks `kind load`**: Wanneer het Deployment `imagePullPolicy: Always` heeft of tag `:latest` gebruikt, probeert kubelet het image alsnog extern op te halen. Gebruik altijd een specifieke tag (zoals `ci-<sha>`) en `imagePullPolicy: IfNotPresent`.
- **CI-runner raakt zonder schijfruimte of inotify-limiet**: Meerdere kind-nodes overschrijden soms `fs.inotify.max_user_watches`; gebruik in CI één `control-plane`-node tenzij je expliciet multi-node scheduling test.
- **Kubeconfig-context vervuiling lokaal**: Vergeet lokaal niet na afloop `kind delete cluster --name ci-test` of `k3d cluster delete ci-local` uit te voeren, zodat je niet per ongeluk op een oud testcluster blijft werken.
- **Geen timeout op `rollout status`**: Zonder `--timeout=120s` kan een vastgelopen Deployment een CI-job onnodig lang blokkeren tot de runner-limiet.

## Controle achteraf

Controleer bij een falende test de events en pod-logs binnen de CI-stap (voeg een `if: failure()`-stap toe in GitHub Actions):

```bash safe
kubectl get nodes -o wide
kubectl -n webshop-dev get pods,events --sort-by=.lastTimestamp
kubectl -n webshop-dev logs -l app=webshop-api --tail=100
```

---
id: auto-k8s-stern-kubectx-cli-workflows
title: Pod-logs bundelen en veilig van cluster wisselen met stern, kubectx en kubens
category: automatisering
subcategory: Cloud en provisioning
description: Logs van meerdere pods tegelijk volgen met kleurcodering en productiefouten door verkeerde Kubernetes-contexten voorkomen met stern, kubectx en kubens.
kind: reference
platform: Linux / macOS / WSL
difficulty: beginner
tech: [Kubernetes, stern, kubectx, kubens, kubectl]
tags: [Kubernetes, stern, kubectx, kubens, kubeconfig, logging, troubleshooting, CLI, workflow, veiligheid]
wp: [B1-K2-W2, P2-K1-W1]
related: [auto-k8s-cronjobs-onderhoud-backup-pods, auto-k8s-kustomize-overlays-otap, auto-k8s-fluxcd-gitops-reconciliation, yq-yaml-verwerken-twee-tools-bash-powershell]
status: practice
errorcodes: []
source: Stern-documentatie | https://github.com/stern/stern | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie meerdere Kubernetes-clusters (OTAP) beheert, loopt twee dagelijkse risico's: een wijziging uitvoeren op de verkeerde context en tijd verliezen door één voor één `kubectl logs` op losse pods te draaien. Met `kubectx` en `kubens` wissel je snel en zichtbaar van cluster en namespace, terwijl `stern` live logs van meerdere pods en containers tegelijk kleurt en filtert.

## Kernonderdelen en opties

| Tool / Optie | Functie | Typisch gebruik |
| --- | --- | --- |
| `kubectx` | Toont en wisselt de actieve Kubernetes-context | Snel schakelen tussen `dev`, `acc` en `prod`; `kubectx -` gaat terug |
| `kubens` | Stelt de standaard-namespace in voor de huidige context | Voorkomt telkens `-n webshop-prod` te moeten typen |
| `stern <regex>` | Volgt live logs van alle pods die matchen met de regex | Alle replica's van `webshop-api` tegelijk uitlezen tijdens een rollout |
| `stern --since 15m` | Beperkt historische logregels tot de laatste 15 minuten | Voorkomt duizenden oude regels bij langdraaiende pods |
| `stern -l app=api` | Filtert op Kubernetes-label in plaats van podnaam | Betrouwbaar volgen over verschillende Deployments heen |
| `stern --include / --exclude` | Filtert logregels met reguliere expressies | Alleen `ERROR` tonen en healthcheck-regels (`/healthz`) verbergen |

## Stappenplan en voorbeeldscript

Installeer de tools op Linux/WSL (via Homebrew, pakketbeheerder of `kubectl krew`):

```bash change
brew install kubectx stern
```

Controleer eerst altijd op welk cluster en welke namespace je zit en schakel gericht over:

```bash safe
kubectx
kubens
```

```bash change
kubectx prod-eu-01
kubens webshop-prod
```

Volg daarna alle pods van de API-service tegelijk, inclusief timestamps, zonder ruis van healthchecks:

```bash safe
stern "webshop-api-.*" \
  --since 10m \
  --timestamps \
  --exclude "/healthz|/metrics"
```

Om contextfouten structureel te voorkomen, voeg je een shell-prompt-waarschuwing (of `kube-ps1`) en een hernoemde, duidelijke contextnaam toe aan je `~/.bashrc`:

```bash change
# Lange cloud-contextnamen leesbaar hernoemen
kubectx prod=arn:aws:eks:eu-central-1:123456789012:cluster/webshop-prod
kubectx dev=arn:aws:eks:eu-central-1:123456789012:cluster/webshop-dev

# Huidige context en namespace tonen met één kort alias
alias kctx='echo "Context: $(kubectx -c) | Namespace: $(kubens -c)"'
```

## Voorbeeld

```text output
Context: prod | Namespace: webshop-prod
+ webshop-api-6d9f4b7c8-k2lmx › api
+ webshop-api-6d9f4b7c8-p9qrs › api
webshop-api-6d9f4b7c8-k2lmx api 2026-12-09T21:55:02Z INFO  POST /api/orders 201 34ms
webshop-api-6d9f4b7c8-p9qrs api 2026-12-09T21:55:03Z WARN  Redis latency 142ms
```

## Veelvoorkomende fouten

- **Globale `kubeconfig`-context delen over meerdere terminals**: `kubectx` en `kubens` schrijven naar `~/.kube/config`, waardoor een wissel in terminal 1 ook direct terminal 2 beïnvloedt. Gebruik per terminal een kopie via `export KUBECONFIG=...` of `kubie` als je gelijktijdig in `dev` en `prod` werkt.
- **Geen `--since` of `--tail` bij `stern`**: Zonder tijdslimiet haalt `stern` alle beschikbare logs van elke gematchte pod op, wat de terminal overspoelt en de API-server belast.
- **Vergeten `--all-namespaces` (`-A`) wanneer je een pod niet vindt**: Standaard zoekt `stern` alleen in de huidige `kubens`-namespace; gebruik `-A` alleen gericht met een smalle regex of labelselector.
- **Oude pods in `Terminating` of `CrashLoopBackOff` missen**: Gebruik `--container-state all` als je ook logs van gecrashte of beëindigde containers wilt meenemen.

## Controle achteraf

Verifieer altijd je actieve context en namespace voordat je een wijzigend `kubectl`-commando uitvoert:

```bash safe
kubectl config current-context
kubectl config view --minify --output 'jsonpath={..namespace}'; echo
stern --version
```
