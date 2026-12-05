---
id: vsphere-vlcm-host-update-remediatie
title: ESXi-hosts bijwerken met vSphere Lifecycle Manager
category: virtualisatie
subcategory: VMware vSphere
description: Bereid clusterremediatie voor, voer die gecontroleerd uit en controleer image-compliance na ESXi-updates.
kind: procedure
platform: vCenter Server 8.x en ESXi 8.x met vSphere Lifecycle Manager images
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vCenter, vSphere Lifecycle Manager]
tags: [vsphere, lifecycle-manager, vlcm, patch, remediation, esxi]
related: [vsphere-concepten-esxi-vcenter, vsphere-performance-troubleshooting-esxtop, hyperv-replica-live-migration-cluster, it-platform-lifecycle-eol]
status: official
source: Broadcom KB 428120 - vLCM image compliance and remediation | https://knowledge.broadcom.com/external/article/428120/vlcm-image-compliance-shows-non-complian.html | official | 2026-12-01
---
## Voorbereiding

Lifecycle Manager (vLCM) vergelijkt hosts met de gewenste cluster-image en kan softwarecomponenten voor hosts beheren. Remediatie kan een host in maintenance mode zetten en een reboot vereisen. Gebruik voor een image-managed cluster dezelfde lifecyclemethode voor alle hosts; handmatig patchen via CLI of ISO kan image-compliance laten afwijken.

Voor je start:

- Bevestig de gewenste image, ESXi-build, vendor add-on, componenten en hardwarecompatibiliteit.
- Controleer dat vCenter en hostconfiguraties zijn geback-upt volgens het herstelplan.
- Controleer clustergezondheid, capaciteit om workloads van één host te verplaatsen, datastorebeschikbaarheid, vMotion en HA-capaciteit.
- Plan onderhoudsvenster en terugvalroute; noteer hostvolgorde en wie de change valideert.
- Controleer dat kritieke workloads niet afhankelijk zijn van lokale media of hostgebonden hardware.

## Remediatie in vCenter

1. Selecteer de cluster in vSphere Client en open **Updates / Image**.
2. Voer **Check Compliance** uit en onderzoek elk verschil tussen de gewenste image en de hoststatus.
3. Voer de **Pre-remediation Check** uit. Los disconnected hosts, incompatibele componenten, capacity-/maintenance-mode-problemen en andere blockers eerst op.
4. Review de remediation-instellingen, inclusief evacuatie van VM's, maintenance mode, reboot/Quick Boot en eventuele componentwijzigingen.
5. Remedieer één host of een gecontroleerde groep hosts tegelijk. Houd voldoende capaciteit over om de beoogde hostfouttolerantie te bewaren.
6. Volg hosttaken, events en workloadstatus. Ga pas verder wanneer de host terug in de cluster is, verbonden en compliant is.

## Controle en herstel

Controleer na iedere host:

- hoststatus en image-compliance;
- HA- en DRS-status en of workloads correct terug zijn verdeeld;
- netwerk-, storagepad- en datastorestatus;
- representatieve VM-health checks en monitoringmeldingen.

Als remediatie faalt, herhaal dan niet blind. Bewaar taskdetails, pre-checkmeldingen en hostlogs; onderzoek de specifieke incompatibele component of hoststatus en volg de herstelprocedure voor die release. Een rollback kan een afzonderlijke image/componentwijziging vereisen; herstel niet handmatig met een andere patchmethode zonder het lifecycleontwerp te beoordelen.

> [!WAARSCHUWING] Remediatie kan VM's migreren, een host herstarten en netwerk- of storagecomponenten wijzigen. Beoordeel impact en failovercapaciteit voordat je de actie bevestigt.

***

---
id: vsphere-vmotion-netwerk-diagnose
title: vMotion-connectiviteit en migratiefouten diagnosticeren
category: virtualisatie
subcategory: VMware vSphere
description: Controleer VMkernel-, VLAN-, MTU- en hostvoorwaarden wanneer een vMotion-migratie faalt of blijft hangen.
kind: troubleshooting
platform: VMware vSphere / ESXi 7.x en 8.x; controleer releasegebonden instellingen
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vMotion, VMkernel]
tags: [vsphere, vmotion, vmkernel, migratie, netwerk]
related: [vsphere-netwerk-vswitch-portgroup, vsphere-distributed-switch-host-migratie, vm-troubleshooting, vsphere-concepten-esxi-vcenter]
status: official
source: Broadcom KB 323392 - vMotion destination host did not receive data | https://knowledge.broadcom.com/external/article?legacyId=2042654 | official | 2026-12-01
---
## Diagnoseer eerst de scope

Noteer bronhost, doelhost, VM, migratietype, fouttekst, taakpercentage, tijdstip en of compute-only of Storage vMotion wordt gebruikt. Vergelijk met een geslaagde migratie tussen dezelfde hosts. Een migratie die rond hetzelfde punt faalt kan op een transport- of datapadprobleem wijzen; het percentage alleen stelt de oorzaak niet vast.

## Preflight-controles

1. **vMotion-VMkernel:** controleer op beide hosts dat het juiste VMkernel-adapter vMotion-verkeer afhandelt en dat adressen, subnetten en eventuele TCP/IP-stack overeenkomen met het ontwerp.
2. **L2/L3-pad:** vergelijk VLAN-tagging op distributed/standard port groups en fysieke switchpoorten. Controleer routing, ACL/firewall en asymmetrische routes tussen hosts.
3. **MTU:** controleer consistentie van VMkernel, vSwitch/vDS, fysieke switch en routerpad. Een mismatch kan grote migratiestromen verstoren terwijl kleine beheerverbindingen wel werken.
4. **Reachability:** test vanaf beide hosts over het bedoelde VMkernel-pad. In de ESXi-shell kan `vmkping` gericht op de VMkernel-interface helpen; voer geen jumbo-frame test uit voordat de end-to-end-MTU is vastgesteld.
5. **Compatibiliteit en resources:** controleer CPU-compatibiliteit/EVC, hostversies, licentie/rechten, doelhostcapaciteit en eventuele device-, passthrough- of lokale storage-afhankelijkheden.
6. **Opslag:** bij compute-only vMotion moeten de VM-bestanden bereikbaar blijven op de doelhost; bij Storage vMotion controleer daarnaast bron-/doeldatastorecapaciteit en storagepolicy.

```bash safe admin
vmkping -I vmk2 192.0.2.12
```

Vervang `vmk2` en het peeradres door de vMotion-interface van de doelhost. Deze eenvoudige test bewijst basisbereikbaarheid, niet dat alle TCP-, MTU-, firewall- of applicatievoorwaarden kloppen.

## Fout isoleren

- **Directe fout:** lees vCenter-taskdetails en compatibiliteitsmeldingen; controleer rechten, doelhost en ontbrekende netwerk-/storagebronnen.
- **Verbinding valt later weg:** vergelijk `vmkernel.log` en tasktijdstempels op beide hosts met fysieke switch-, firewall- en storage-events.
- **Alleen bepaalde hostparen falen:** controleer uplinks, VLAN's, MTU, routes en driver/firmware per hostpaar.
- **Alleen bepaalde VM's falen:** onderzoek snapshots, passthrough-device, lokale ISO, VM-configuratie en opslagpolicy.

Herhaal de migratie pas nadat een concrete afwijking is vastgesteld of na een geplande test. Leg de werkende hostparen en wijzigingen vast.

> [!LET OP] De Broadcom-storingbeschrijving noemt onder meer inconsistenties in VMkernel-stack, VLAN-pad en asymmetrische routing. Poorten, stackkeuze en netwerkontwerp kunnen per vSphere-release verschillen; volg de versiegebonden configuratiegids.

***

---
id: vsphere-vmfs-capaciteit-thin-provisioning
title: vSphere-datastore bijna vol: VMFS-ruimte veilig onderzoeken
category: virtualisatie
subcategory: VMware vSphere
description: Vind de oorzaak van VMFS-capaciteitsdruk door thin disks, snapshots, swapbestanden of onderliggende opslag.
kind: troubleshooting
platform: VMware ESXi / VMFS 6.x-8.x
difficulty: gevorderd
tech: [VMware vSphere, ESXi, VMFS, VMDK]
tags: [vsphere, vmfs, datastore, thin-provisioning, capaciteit]
related: [iscsi-nas-san-concepten, vmware-snapshots-clones-ovftool, backup-herstelprocedure, vsphere-performance-troubleshooting-esxtop]
status: official
source: Broadcom KB 318856 - Troubleshooting datastore or VMFS volume full | https://knowledge.broadcom.com/external/article?legacyId=1003412 | official | 2026-12-01
---
## Waarom guestruimte en datastore niet gelijk zijn

Vrije ruimte in het gastbesturingssysteem is niet hetzelfde als vrije fysieke capaciteit van de datastore of storage-array. Thin-provisioned VMDK's kunnen groeien naarmate blocks worden beschreven. Snapshots/delta's, VM-swapbestanden, logs, ISO's, templates en andere VM's gebruiken eveneens datastorecapaciteit. Een dun geprovisioneerde LUN kan bovendien onderliggend vollopen terwijl de VMFS-view nog ruimte lijkt te tonen.

## Onderzoek in veilige volgorde

1. Controleer in vCenter datastorecapaciteit, vrije ruimte, recente groeitrend en alarmsignalen. Noteer betrokken VM's en tijdstip van waarschuwing of freeze.
2. Vergelijk datastoregebruik met de storage-array/LUN-pool. Controleer provisioningtype en eventuele array-thresholds.
3. Inventariseer VM's met groeiende thin disks, actieve/oude snapshots, consolidatiebehoefte, swap en grote tijdelijke bestanden. Vergelijk de VM-diskgrootte met de daadwerkelijke datastoretoename.
4. Controleer welke andere hosts en workloads dezelfde datastore gebruiken. Een gedeelde datastore kan tegelijk door meerdere VM's worden gevuld.
5. Controleer backup, replicatie of Storage vMotion-taken die tijdelijk extra ruimte nodig hebben.

Voor een read-only controle in ESXi-shell kan `df -h` de gemounte VMFS-volumes tonen:

```bash safe admin
df -h
```

Gebruik de output naast vCenter en arraygegevens; verwijder niet rechtstreeks bestanden uit VM-mappen op basis van alleen deze lijst.

## Herstelopties

- Verplaats een geschikte VM gecontroleerd naar een datastore met voldoende capaciteit.
- Breid eerst de onderliggende LUN/array-capaciteit uit en vergroot daarna de datastore volgens het storage-runbook.
- Verwijder alleen aantoonbaar ongebruikte ISO's/logbestanden nadat eigenaar en backupstatus zijn bevestigd.
- Consolideer of verwijder snapshots met de vSphere-workflow nadat je de delta-chain en vrije werkruimte hebt gecontroleerd. Een snapshot is geen back-up.
- Herzie thin provisioning, capaciteitssignalering en groeiverwachting als de druk structureel is.

## Nazorg

Controleer na herstel dat datastore én onderliggende pool voldoende ruimte tonen, VM's geen out-of-space errors meer registreren, snapshotconsolidatie klaar is en monitoring de afgesproken drempel volgt. Houd rekening met replicatie, array-reclaim en gedeelde capaciteit.

> [!GEVAAR] Verwijder nooit handmatig VMDK-, descriptor-, swap- of snapshotbestanden uit een VMFS-datastore. Dit kan VM-configuratie of data beschadigen. Maak eerst capaciteit beschikbaar via een goedgekeurde actie en controleer backup/herstelbaarheid.

***

---
id: vsphere-apd-pdl-storage-diagnose
title: ESXi-storageverlies onderscheiden: APD en PDL diagnosticeren
category: virtualisatie
subcategory: VMware vSphere
description: Herken All Paths Down en Permanent Device Loss en verzamel bewijs zonder herstelacties te verergeren.
kind: troubleshooting
platform: VMware ESXi / vSphere
difficulty: gevorderd
tech: [VMware ESXi, SAN, NFS, multipathing, APD, PDL]
tags: [esxi, apd, pdl, storage, multipathing, datastore]
related: [iscsi-nas-san-concepten, esxi-cli-esxcli-vim-cmd, vsphere-vmfs-capaciteit-thin-provisioning, vm-troubleshooting]
status: official
source: Broadcom KB 318712 - Permanent Device Loss and All-Paths-Down on ESXi | https://knowledge.broadcom.com/external/article?articleId=318712 | official | 2026-12-01
---
## APD tegenover PDL

**APD (All Paths Down)** betekent dat ESXi tijdelijk geen bruikbaar pad naar een storage-device heeft en niet met zekerheid weet of het device definitief weg is. ESXi kan I/O blijven proberen terwijl beheer en VM's vertragen of vastlopen. **PDL (Permanent Device Loss)** duidt op een storage-device dat met passende SCSI-informatie als permanent verloren is gemeld. De precieze verwerking hangt af van storage-array, protocol en vSphere/HA-instellingen.

## Signalen en gegevens verzamelen

1. Noteer datastore/device-id, host, getroffen VM's, eerste eventtijd en of andere hosts hetzelfde storage-device zien.
2. Controleer vCenter storage view, host storage adapters en pathstatus. Vergelijk alle actieve/standby paden en multipathingbeleid.
3. Verzamel `vmkernel.log`, vCenter-events, storage-adaptermeldingen, fabric-switchlogs en array/LUN-events over hetzelfde tijdvenster.
4. Controleer recente wijzigingen: zoning, LUN masking/presentation, HBA/NIC, kabels, switchpoorten, firmware, datastore rescan of array failover.
5. Bepaal met storagebeheerder of het probleem een pad-, fabric-, target- of deviceprobleem is. Controleer ook of andere hosts het device nog correct bereiken.

Een enkele “inaccessible” datastoremelding zegt niet of de LUN definitief weg is. Gebruik padstatus en array-side bewijs voordat je een herstelactie kiest.

## Veilige respons

- Stop nieuwe workloadmigraties naar een host of datastore waarvan de storagebereikbaarheid onzeker is.
- Verander geen APD-timeout, PDL-autoremove, device-claiming of VMCP-instellingen zonder goedgekeurd ontwerp of begeleiding van VMware/Broadcom en de storageleverancier.
- Reboot geen ESXi-host als eerste reactie; VM's kunnen nog I/O aan het device hebben en extra hosts kunnen hetzelfde probleem delen.
- Als arraypad is hersteld, controleer eerst dat devices en paden terugkomen, dat VMFS consistent zichtbaar is en dat logs geen nieuwe APD/PDL-events tonen.
- Als PDL bevestigd is, volg het herstelplan voor devicevervanging, datastore/VM-herstel en HA; koppel geen nieuwe LUN met overlappende identiteit aan zonder storageprocedure.

## Controle achteraf

Bevestig op alle betrokken hosts gezonde paths, toegankelijke datastores, VM-I/O en applicatiehealth. Leg APD/PDL-events, oorzaak, array- en fabricwijziging, herstel en eventuele leveranciersactie vast.

> [!WAARSCHUWING] APD/PDL kan managementagents en VM-I/O blokkeren. Behandel host- of datastore-reboots en geavanceerde storage-instellingen als escalatieacties, niet als standaardstap.

***

---
id: kubernetes-probes-liveness-readiness-startup
title: Kubernetes startup-, liveness- en readiness-probes goed toepassen
category: virtualisatie
subcategory: Kubernetes
description: Kies de juiste probe voor opstarttijd, herstel en verkeersgereedheid en voorkom restart-loops.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, Pod, probes, kubelet]
tags: [kubernetes, readiness, liveness, startup, healthcheck]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-resource-requests-limits, kubernetes-deployment-rollout-rollback]
status: official
source: Kubernetes Documentation - Liveness, Readiness, and Startup Probes | https://kubernetes.io/docs/concepts/workloads/pods/probes/ | official | 2026-12-01
---
## Kies de probe op basis van de actie

- **Startup probe:** geeft een traag opstartende applicatie tijd om initialisatie af te ronden. Liveness- en readiness-probes starten pas nadat startup slaagt.
- **Liveness probe:** bepaalt of een container moet worden herstart, bijvoorbeeld bij een vastgelopen proces. Gebruik geen liveness-check die een tijdelijke database- of netwerkonderbreking als applicatiedood behandelt; dat kan een restart-storm veroorzaken.
- **Readiness probe:** bepaalt of de Pod verkeer kan ontvangen. Een mislukte readiness-check haalt de Pod tijdelijk uit de endpoints van bijbehorende Services, maar herstart de container niet.

Gebruik een endpoint dat betekenis heeft voor de betreffende actie. Een TCP-poort die open is, bewijst alleen dat die poort een verbinding accepteert; het bewijst niet dat de applicatie requests correct afhandelt.

## Voorbeeld

Pas paden, poort, drempels en tijdsinstellingen aan de applicatie aan. Dit manifest toont startup-, liveness- en readiness-checks als HTTP-verzoeken.

```yaml change
apiVersion: v1
kind: Pod
metadata:
  name: api-probe-example
spec:
  containers:
    - name: api
      image: registry.example.invalid/team/api:1.0
      ports:
        - containerPort: 8080
      startupProbe:
        httpGet:
          path: /health/startup
          port: 8080
        periodSeconds: 10
        failureThreshold: 30
      livenessProbe:
        httpGet:
          path: /health/live
          port: 8080
        periodSeconds: 10
        timeoutSeconds: 2
      readinessProbe:
        httpGet:
          path: /health/ready
          port: 8080
        periodSeconds: 5
        timeoutSeconds: 2
```

De registry en endpoints zijn placeholders; gebruik een bestaand image en health-interface. De ruime startup failure window in het voorbeeld is illustratief, niet een universele norm.

## Uitrol en diagnose

1. Bespreek met applicatiebeheerder wat “started”, “live” en “ready” betekenen.
2. Controleer dat checks goedkoop zijn en geen zware afhankelijkheden of muterende acties aanroepen.
3. Rol uit naar een kleine workloadset en bekijk events, restart count, endpointstatus en applicatielogs.
4. Bij `Unhealthy`: controleer pad/poort, bindadres, timeout, authenticatie, initialisatieduur en resource pressure.
5. Als liveness onder hoge belasting containers herstart, verhoog niet blind de timeouts; bepaal eerst of de check het proces echt als vastgelopen hoort te classificeren.

```bash safe
kubectl describe pod api-probe-example -n <namespace>
kubectl get endpointslices -n <namespace>
kubectl logs api-probe-example -n <namespace> --previous
```

> [!LET OP] Een verkeerde liveness-probe kan gezonde containers herstarten en de resterende replicas verder belasten. Bewaak ook het effect op Service-endpoints en PDB-beschikbaarheid.

***

---
id: kubernetes-deployment-rollout-rollback
title: Kubernetes Deployment gecontroleerd uitrollen en terugrollen
category: virtualisatie
subcategory: Kubernetes
description: Bewaak een rolling update en herstel een onstabiele Deployment naar een bekende revisie.
kind: procedure
platform: Kubernetes met apps/v1 Deployment
difficulty: gemiddeld
tech: [Kubernetes, Deployment, kubectl, ReplicaSet]
tags: [kubernetes, deployment, rollout, rollback, release]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-probes-liveness-readiness-startup, kubernetes-resource-requests-limits]
status: official
source: Kubernetes Documentation - Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ | official | 2026-12-01
---
## Voorbereiden

Een Deployment beheert ReplicaSets en past de Pod-template toe. Een templatewijziging maakt een nieuwe revisie; alleen schalen maakt op zichzelf geen nieuwe revisie. Zorg vóór release voor een bekende imageversie, werkende probes, capaciteit, monitoring en een terugvalbesluit. Kubernetes rollback herstelt de Pod-template van de Deployment; externe schemawijzigingen, ConfigMaps, Secrets of data worden daarmee niet automatisch teruggedraaid.

## Rollout bewaken

Start de update via de afgesproken bron van waarheid, bijvoorbeeld GitOps/pipeline of een gecontroleerde manifestwijziging. Gebruik `kubectl` voor observatie:

```bash safe admin
kubectl rollout status deployment/api -n <namespace>
kubectl rollout history deployment/api -n <namespace>
kubectl get pods -n <namespace> -l app=api
kubectl get events -n <namespace> --sort-by=.metadata.creationTimestamp
```

Controleer tijdens de uitrol dat nieuwe Pods Ready worden, oude Pods volgens strategie verdwijnen, Service-endpoints beschikbaar blijven en applicatiemetrics/logs gezond zijn. Bij `ProgressDeadlineExceeded`, CrashLoopBackOff of verslechterde SLO: stop verdere uitrol via releasepipeline of pauzeer na change-review en onderzoek de nieuwe ReplicaSet, events en image/configuratie.

## Rollback

Rollback is een wijziging. Bevestig eerst de juiste clustercontext, namespace, Deployment en revisie; leg de impact vast. Kies de vorige geldige revisie wanneer de history die bevat.

```bash change admin
kubectl rollout undo deployment/api -n <namespace>
kubectl rollout status deployment/api -n <namespace>
```

Gebruik `--to-revision=<nummer>` alleen nadat de history en gewenste revisie zijn gecontroleerd. Bij GitOps moet ook de declaratieve bron worden teruggezet; anders kan de controller de handmatige rollback opnieuw overschrijven.

## Nazorg

Controleer Ready replicas, Service endpoints, logs, latency/foutpercentages en eventuele afhankelijkheden zoals schema- of configuratiemigraties. Noteer revisie, reden en eigenaar. Verwijder history niet om ruimte te besparen voordat rollbackretentie en releasebeleid zijn beoordeeld.

> [!WAARSCHUWING] Een succesvolle `rollout undo` garandeert geen databaseterugzetting of compatibiliteit met gewijzigde data. Beoordeel gekoppelde schema- en configuratiewijzigingen afzonderlijk.

***

---
id: kubernetes-statefulset-stabiele-identiteit
title: Kubernetes StatefulSet voor workloads met stabiele identiteit beheren
category: virtualisatie
subcategory: Kubernetes
description: Ontwerp StatefulSet, headless Service en claims voor replicas die vaste netwerkidentiteit of persistente opslag nodig hebben.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, StatefulSet, headless Service, PVC]
tags: [kubernetes, statefulset, persistentie, headless-service, ordinal]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-pvc-storageclass-diagnose, kubernetes-deployment-rollout-rollback]
status: official
source: Kubernetes Documentation - StatefulSets | https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/ | official | 2026-12-01
---
## Wanneer StatefulSet

Een StatefulSet geeft replica's stabiele ordinalnamen en voorspelbare identiteit, bijvoorbeeld `db-0`, `db-1`. Een headless Service ondersteunt stabiele DNS-identiteiten. Met `volumeClaimTemplates` kan iedere replica een eigen PVC krijgen. StatefulSet is geen databaseclusterprotocol: replicatie, quorum, failover en consistentie moeten door de applicatie/database zelf worden geleverd.

Gebruik een Deployment voor onderling uitwisselbare stateless replicas. Kies StatefulSet alleen als applicatiegedrag stabiele identiteit, persistente claim of geordende start/stop vereist.

## Minimale structuur

De selector moet overeenkomen met labels in de Pod-template. Maak eerst de headless Service (`clusterIP: None`) aan en verwijs daarna met `serviceName` vanuit de StatefulSet naar die service. Pas image en StorageClass aan.

Service-manifest:

```yaml change
apiVersion: v1
kind: Service
metadata:
  name: ledger
spec:
  clusterIP: None
  selector:
    app: ledger
  ports:
    - name: client
      port: 8080
      targetPort: 8080
```

StatefulSet-manifest:

```yaml change
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: ledger
spec:
  serviceName: ledger
  replicas: 3
  selector:
    matchLabels:
      app: ledger
  template:
    metadata:
      labels:
        app: ledger
    spec:
      containers:
        - name: ledger
          image: registry.example.invalid/team/ledger:1.0
          ports:
            - name: client
              containerPort: 8080
          volumeMounts:
            - name: data
              mountPath: /var/lib/ledger
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: [ReadWriteOnce]
        storageClassName: fast-rwo
        resources:
          requests:
            storage: 20Gi
```

Vervang image en StorageClass met gecontroleerde omgevingswaarden. Test dat de applicatie veilig reageert op herstart en op gelijktijdige replica's.

## Dagelijks beheer en risico's

```bash safe
kubectl get statefulset,pods,pvc -n <namespace>
kubectl describe statefulset ledger -n <namespace>
kubectl get endpointslices -n <namespace> -l kubernetes.io/service-name=ledger
```

Controleer dat ordinals, DNS-records, claims en Pod-Ready-volgorde overeenkomen met het ontwerp. Een schaalactie naar minder replicas verwijdert Pods maar verwijdert niet automatisch de bijbehorende volumes. Een update kan op een niet-Ready ordinal blijven wachten; herstel de template en volg de StatefulSet-documentatie voordat je Pods handmatig verwijdert.

> [!GEVAAR] Verwijder geen PVC's om een StatefulSet-update te forceren. Claims kunnen waardevolle databasebestanden bevatten; controleer backup, PV-reclaimbeleid, eigenaar en herstelprocedure.

***

---
id: kubernetes-configmap-secret-updatebeheer
title: Kubernetes ConfigMaps en Secrets veilig bijwerken
category: virtualisatie
subcategory: Kubernetes
description: Kies ConfigMap of Secret, begrijp projectie- en rolloutgedrag en beperk blootstelling van gevoelige data.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, ConfigMap, Secret, RBAC]
tags: [kubernetes, configmap, secret, configuratie, credentials]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-deployment-rollout-rollback, powershell-secrets-credentials, entra-enterprise-app-permissies-beoordelen]
status: official
source: Kubernetes Documentation - ConfigMaps | https://kubernetes.io/docs/concepts/configuration/configmap/ | official | 2026-12-01
source: Kubernetes Documentation - Secrets | https://kubernetes.io/docs/concepts/configuration/secret/ | official | 2026-12-01
source: Kubernetes Documentation - Updating Configuration via a ConfigMap | https://kubernetes.io/docs/tutorials/configuration/updating-configuration-via-a-configmap/ | official | 2026-12-01
---
## Kies het object

Gebruik een **ConfigMap** voor niet-geheime configuratie. Gebruik een **Secret** voor wachtwoorden, tokens, certificaatmateriaal of andere gevoelige waarden. Een Secret-manifest is geen versleuteling: Base64-encoding verbergt inhoud niet. Kubernetes Secrets worden standaard onversleuteld in etcd bewaard tenzij encryption at rest is geconfigureerd.

## Secret- en configuratiebeheer

1. Beheer gevoelige waarden via een goedgekeurde secret store of gecontroleerd deployproces. Zet geen live geheimen in Git, shellgeschiedenis, tickets, logs of chat.
2. Beperk RBAC voor `get`, `list`, `watch` en wijzigrechten op Secrets; beperk ook welke Pods een Secret mounten.
3. Beoordeel encryption at rest voor etcd en bescherm etcd-backups als credentials.
4. Maak versie-/rotatieafspraken met de service-eigenaar. Test dat nieuwe credentials geldig zijn vóórdat oude credentials worden ingetrokken.
5. Controleer hoe de Pod configuratie consumeert: als environment variables of als gemount volume. Env vars in een draaiend proces veranderen niet automatisch wanneer de ConfigMap wijzigt. Gemounte ConfigMap-volumes worden na kubelet-sync bijgewerkt, maar een `subPath`-mount ontvangt geen updates.
6. Plan een gecontroleerde rollout wanneer applicaties config alleen bij processtart lezen. Houd oude en nieuwe credential-versies overlappend geldig waar dat veilig en mogelijk is.

## Lezen en verifiëren

Deze commando's tonen objectmetadata en sleutelnaam-/eventinformatie; geef geen geheime inhoud weer in gedeelde terminalopnamen.

```bash safe
kubectl get configmap <configmap> -n <namespace>
kubectl get secret <secret> -n <namespace>
kubectl describe pod <pod> -n <namespace>
kubectl rollout status deployment/<deployment> -n <namespace>
```

Bevestig dat de Pod de bedoelde key en mount/env-referentie gebruikt, dat de applicatie de nieuwe configuratie heeft geladen en dat geen oude credential onverwacht actief blijft.

> [!WAARSCHUWING] `kubectl get secret -o yaml` of `-o json` kan gecodeerde maar decodeerbare geheime data tonen. Gebruik die output alleen in een afgeschermde beheercontext en neem hem niet op in logs of tickets.

***

---
id: hyperv-gen2-secureboot-vtpm
title: Hyper-V Generation 2 Secure Boot en vTPM beheren
category: virtualisatie
subcategory: Hyper-V
description: Controleer UEFI Secure Boot en configureer een virtuele TPM voor ondersteunde Generation 2-VM's.
kind: procedure
platform: Hyper-V op Windows Server 2016+ en ondersteunde Windows-clientversies
difficulty: gevorderd
tech: [Hyper-V, Generation 2, Secure Boot, vTPM, PowerShell]
tags: [hyper-v, secure-boot, vtpm, generation-2, bitlocker]
related: [hyperv-vm-aanmaken-powershell, windows-bitlocker-schijfversleuteling, hyperv-replica-live-migration-cluster, windows-server-backup-wbadmin]
status: official
source: Microsoft Learn - Hyper-V Generation 2 Virtual Machine Security Features | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/generation-2-virtual-machine-security-features | official | 2026-12-01
source: Microsoft Learn - Set-VMKeyProtector | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmkeyprotector?view=windowsserver2025-ps | official | 2026-12-01
source: Microsoft Learn - Enable-VMTPM | https://learn.microsoft.com/en-us/powershell/module/hyper-v/enable-vmtpm?view=windowsserver2025-ps | official | 2026-12-01
---
## Securityfuncties

Generation 2-VM's gebruiken UEFI en ondersteunen Secure Boot. Secure Boot controleert bootcomponenten tegen een firmwaretemplate; Windows- en Linux-VM's kunnen verschillende templates nodig hebben. Een vTPM biedt de gast een virtuele TPM-interface voor functies zoals BitLocker. vTPM alleen is niet hetzelfde als een shielded VM of Host Guardian Service (HGS).

## Vooraf controleren

- Bevestig VM-generatie 2, gast-OS en gewenste Secure Boot-template.
- Bepaal of de VM ooit naar andere hosts wordt verplaatst. Een local key protector kan op die host werken, maar autoriseert niet automatisch andere hosts.
- Controleer backup/herstel van key protectors en BitLocker recovery keys vóór wijzigingen.
- Stem beveiligingsinstellingen af met eigenaar en HGS/clusterbeheer wanneer de workload gedeeld of gemigreerd wordt.

## Voorbeeld op een standalone labhost

De voorbeeldstappen maken een lokale key protector en schakelen vTPM in. Voer ze alleen uit voor een Generation 2-VM met een herstelplan. `MicrosoftWindows` is een voorbeeldtemplate; kies voor Linux de passende template volgens de Microsoft-documentatie.

```powershell change admin
Set-VMKeyProtector -VMName 'LAB-WIN11' -NewLocalKeyProtector
Enable-VMTPM -VMName 'LAB-WIN11'
Set-VMFirmware -VMName 'LAB-WIN11' -EnableSecureBoot On -SecureBootTemplate MicrosoftWindows
```

Controleer de firmware- en key protectorstatus en verifieer in de guest dat Secure Boot/TPM wordt herkend.

```powershell safe admin
Get-VM -Name 'LAB-WIN11' | Select-Object Name, Generation, State
Get-VMFirmware -VMName 'LAB-WIN11'
Get-VMKeyProtector -VMName 'LAB-WIN11'
```

## Migratie en herstel

Bij verplaatsen naar een andere host kan de VM niet starten totdat de key protector de doelhost toestaat. Gebruik voor geclusterde of productie-VM's het ingerichte HGS/guarded-fabric-proces; improviseer niet met lokale protectors. Bewaar recoverymateriaal volgens beveiligingsbeleid. Test eerst een herstelkopie en bevestig dat BitLocker-herstel, boot en applicatievalidatie werken.

> [!WAARSCHUWING] Verlies van key protector- of BitLocker-herstelmateriaal kan VM-data ontoegankelijk maken. Beveilig en test herstelmateriaal vóórdat vTPM, Secure Boot of hostautorisatie wordt gewijzigd.

***

---
id: libvirt-qemu-guest-agent-beheer
title: QEMU Guest Agent met libvirt installeren en veilig gebruiken
category: virtualisatie
subcategory: KVM en Linux-virtualisatie
description: Controleer de guest-agentverbinding en gebruik ondersteunde gastbewuste acties voor status en filesystem-quiescing.
kind: procedure
platform: KVM/QEMU met libvirt en een ondersteund guest-besturingssysteem
difficulty: gemiddeld
tech: [KVM, QEMU, libvirt, qemu-guest-agent, virsh]
tags: [kvm, libvirt, qemu-agent, filesystem, backup]
related: [kvm-libvirt-virsh-basis, backup-herstelprocedure, proxmox-backup-vzdump-pbs, vm-template-sysprep-cloud-init]
status: official
source: QEMU Documentation - QEMU Guest Agent | https://www.qemu.org/docs/master/interop/qemu-ga.html | official | 2026-12-01
source: libvirt virsh manual | https://www.libvirt.org/manpages/virsh.html | official | 2026-12-01
---
## Wat de agent toevoegt

QEMU Guest Agent (QGA) draait in de guest en biedt gecontroleerde samenwerking tussen hypervisor en gast-OS. Libvirt kan hiermee bijvoorbeeld filesysteminformatie opvragen, een gastbewuste shutdown uitvoeren of filesystems quiescen voor bepaalde snapshot-workflows. De agent is geen monitoringagent, back-upoplossing of vervanging voor guest-authenticatie en patchbeheer.

## Installatie- en kanaalcontrole

1. Controleer of de guest-OS een passend `qemu-guest-agent`-pakket of Windows-agent aanbiedt en installeer via het ondersteunde softwarebeheer van die guest.
2. Controleer in de domein-XML of een virtio-serial channel met de verwachte agentnaam is geconfigureerd. Wijzig XML alleen via een change en bewaar de vorige definitie.
3. Controleer binnen de guest of de dienst draait en of de virtio-agentpoort zichtbaar is.
4. Test eerst een onschadelijke guest-aware statusactie via libvirt en vergelijk de uitkomst met de guestconsole.

Read-only inspectie van domeinconfiguratie en status:

```bash safe admin
virsh dominfo app01
virsh dumpxml app01
virsh domfsinfo app01
```

`domfsinfo` vereist een actieve en bereikbare guest agent. De domein-XML kan interne paden of metadata bevatten; deel de volledige output alleen waar dat is toegestaan.

## Filesystem quiescing

Voor native storage snapshot-workflows die geen libvirt snapshotquiesce ondersteunen, kan `domfsfreeze` tijdelijke guest-filesystemwrites bevriezen. Houd dit zo kort mogelijk en zorg dat het thaw-commando direct na de snapshotactie wordt uitgevoerd. Gebruik niet als algemene methode om een databasebackup consistent te maken zonder database-eigen backup-/flushprocedure.

```bash change admin
virsh domfsfreeze app01
# Voer de goedgekeurde storage snapshotactie direct uit.
virsh domfsthaw app01
```

Bij een fout na freeze: voer thaw uit, controleer agentstatus en guest-I/O en bevestig met applicatiebeheer dat writes weer doorgaan. Gebruik `virsh snapshot-create --quiesce` wanneer de gekozen libvirt snapshotworkflow dit ondersteunt, zodat libvirt freeze/thaw afhandelt.

## Beveiliging en storing

Beperk hostbeheerrechten: een guest agent biedt gevoelige acties in de guest. Zet geen niet-vertrouwde guests op een host waar agentacties breder geautoriseerd zijn dan nodig. Bij time-outs controleer je agentservice, virtio channel, hostd/libvirt logs en guest state. Gebruik geen directe QEMU monitor/agentcommando's als workaround zonder te begrijpen hoe libvirt-state wordt beïnvloed.

***

---
id: libvirt-live-migratie-virsh
title: KVM/libvirt live migration voorbereiden en uitvoeren
category: virtualisatie
subcategory: KVM en Linux-virtualisatie
description: Migreer een draaiende libvirt-VM tussen hosts met compatibele CPU, netwerk- en storageconfiguratie.
kind: procedure
platform: Linux KVM/QEMU met libvirt op bron- en doelhost
difficulty: gevorderd
tech: [KVM, QEMU, libvirt, virsh, live migration]
tags: [kvm, libvirt, migration, live-migration, virsh]
related: [kvm-libvirt-virsh-basis, proxmox-storage-netwerk-cluster, ha-dr-p2v-v2v-concept, iscsi-nas-san-concepten]
status: official
source: libvirt Documentation - Guest migration | https://www.libvirt.org/migration.html | official | 2026-12-01
source: libvirt Documentation - virsh migrate | https://www.libvirt.org/manpages/virsh.html | official | 2026-12-01
---
## Vereisten vóór migratie

Live migration verplaatst de runtime van een VM naar een andere host. De precieze transport- en compatibilityvereisten hangen af van hypervisor, libvirt-versie en opties. Controleer in beide hosts:

- compatibele CPU-feature-set en machine type;
- vrije CPU/geheugencapaciteit op doelhost;
- gelijke domeinnetwerken/bridge names en bereikbaarheid van VM-netwerken;
- dezelfde bereikbare diskpaden op shared storage, tenzij een expliciete non-shared-storage-migratie is ontworpen;
- libvirt/QEMU-versies, permissies, SSH/TLS-URI en firewall/transportpad;
- backup/herstelpad en changegoedkeuring.

Een host die alleen hetzelfde VM-bestand ziet maar niet dezelfde backing disks of netwerkport groups heeft, is geen geschikte bestemming.

## Preflight inspectie

```bash safe admin
virsh list --all
virsh dominfo app01
virsh dumpxml app01
virsh pool-list --all
virsh net-list --all
```

Vergelijk de relevante domain XML op bron en doel, met name disk source, network source, CPU model en devices. Controleer storage free space en padtoegang op beide hosts.

## Uitvoeren

Gebruik het migratieadres/URI dat door libvirt-beheer is goedgekeurd. Dit voorbeeld gebruikt shared storage en SSH transport; het is een state-changing actie.

```bash change admin
virsh migrate --live app01 qemu+ssh://kvm02/system
```

Monitor de taak, hostlogs en applicatiebereikbaarheid. Voer niet herhaaldelijk migratiecommando's uit bij een time-out; bepaal eerst of de VM nog op de bron draait, op de doelhost actief is of in een migratiestatus staat.

## Controle en terugval

Controleer op de doelhost dat de VM actief is, storage/networking werkt en applicatiechecks slagen. Controleer de bronhost dat de domeinstatus overeenkomt met de bedoelde persistentieconfiguratie. Bij mislukking verzamel libvirt/QEMU logs, migration error, hostnamen en timestamp; herstart of forceer de VM niet voordat actuele eigenaar en state bekend zijn.

> [!WAARSCHUWING] `virsh migrate` verplaatst een actieve workload en kan applicatieconnectiviteit kort onderbreken. De commandovlaggen en migratieopties verschillen per libvirt/QEMU-versie; test met een niet-kritieke VM en volg de officiële migratiegids.

***
