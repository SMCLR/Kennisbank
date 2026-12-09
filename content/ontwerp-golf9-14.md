---
id: ontwerp-hypervisor-keuze-hyperv-vmware-proxmox
title: Hypervisorplatform objectief vergelijken en kiezen: VMware vSphere, Hyper-V, Proxmox VE en Nutanix
category: ontwerp
subcategory: Infrastructuurontwerp
description: Keuzekader en wegingsmatrix om een hypervisorplatform objectief te selecteren op basis van totale kosten, beheerkennis, licentiemodel en ecosysteemondersteuning.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Virtualisatie, Infrastructuur]
tags: [hypervisor, vmware, hyper-v, proxmox, nutanix, virtualisatie, tco, keuzematrix, cluster, migratie]
wp: [P2-K1-W1, B1-K2-W1]
related: [virtualisatiecluster-ontwerpen-n-plus-1, ontwerp-server-virtualisatie-n-plus-1-capaciteit, ontwerp-license-mobility-core-licenties-clusters, ontwerp-bare-metal-vs-virtualisatie-keuze]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze voor een hypervisorplatform bepaalt jarenlang de licentiekosten, back-upintegratie, automatiseringsmogelijkheden en benodigde teamkennis van een infrastructuur. Door prijswijzigingen en bundelverplichtingen in de markt heroverwegen veel organisaties hun bestaande platform. Met een gestructureerde vergelijking voorkom je een emotionele keuze en onderbouw je een toekomstbestendig besluit richting management en beheer.

## Ontwerpprincipes en afwegingen

Een hypervisor beoordeel je niet alleen op aanschafprijs, maar op Total Cost of Ownership (TCO) over vijf jaar inclusief Windows- en databaselicenties, back-upsoftware, supportcontracten en omscholing. Daarnaast weegt de compatibiliteit met bestaande hardware (HCL), externe opslag (SAN/NAS) en leveranciersondersteuning voor bedrijfskritische applicaties zwaar mee.

| Criterium | VMware vSphere | Microsoft Hyper-V | Proxmox VE | Nutanix AHV |
| --- | --- | --- | --- | --- |
| Licentiemodel | Abonnement per core (bundels zoals VCF/VVF) | Inbegrepen bij Windows Server Datacenter/Standard | Open source, optioneel supportabonnement per socket | Abonnement per core inclusief HCI-stack |
| Beheerlaag | vCenter Server (zeer volwassen ecosysteem) | WAC, SCVMM of Azure Local (Arc) | Ingebouwde web-UI, clusterbeheer en REST API | Prism Central (geintegreerd HCI-beheer) |
| Opslagintegratie | SAN (FC/iSCSI/NVMe), NFS en vSAN | SAN, SMB3, Storage Spaces Direct (S2D) | Ceph (HCI), ZFS, NFS, iSCSI en LVM over FC | Eigen gedistribueerde opslaglaag (AOS) |
| Back-upecosysteem | Breedste ondersteuning (Veeam, Commvault, Rubrik) | Zeer breed ondersteund door enterprise tools | Proxmox Backup Server en groeiende integratie (o.a. Veeam) | Goede ondersteuning via AHV-integraties |
| Sterkste inzetgebied | Grote hybride omgevingen met hoge eisen en budget | Windows-georienteerde organisaties met Datacenter-licenties | Kostenbewuste omgevingen met Linux-kennis en open-source focus | Gestandaardiseerde HCI-clusters met laag beheerwerk |

## Aanpak en sjabloon

Stel vooraf weegfactoren vast samen met technisch beheer, financien en applicatie-eigenaren. Scoor elk platform van 1 tot 5 per criterium en toets harde knock-outcriteria (zoals verplichte leverancierscertificering voor een EPD of ERP-pakket) voordat je de totaalscore berekent.

```text safe
Hypervisor-selectiematrix (weegmodel 5-jaars TCO)
1. Knock-outcriteria controleren:
   - Ondersteunen back-upplatform en monitoring de hypervisor officieel?
   - Zijn kritische applicaties (ERP/EPD/telefooncentrale) gecertificeerd?
   - Past bestaande server- en SAN-hardware op de Hardware Compatibility List?
2. Weegfactoren vaststellen (totaal 100%):
   - 5-jaars TCO (hypervisor + OS-licenties + support + back-up) : 30%
   - Beheereenvoud, automatisering en beschikbare teamkennis     : 25%
   - Beschikbaarheid, live migratie en storage-integratie        : 20%
   - Ecosysteem en leveranciersondersteuning                     : 15%
   - Vendor lock-in en exit-strategie                            : 10%
3. Proof of Concept (PoC) uitvoeren op 2 shortlist-platformen:
   - Test VM-migratie (V2V), failover bij hostuitval, back-up/restore en patching.
```

## Voorbeeld

Een middelgrote Nederlandse gemeente (450 medewerkers, 140 VM's, voornamelijk Windows Server en een klein deel Linux) draait op drie VMware-hosts met een bestaand iSCSI-SAN. Bij verlenging stijgen de vSphere-kosten sterk. Het architectuurteam vergelijkt vSphere, Hyper-V en Proxmox VE op basis van een 5-jaars TCO en een korte PoC.

```text output
Resultaat gewogen beoordeling (schaal 1-5, 3 hosts x 32 cores = 96 cores):
Criterium (gewicht)          | vSphere | Hyper-V | Proxmox VE
-----------------------------|---------|---------|-----------
5-jaars TCO (30%)            | 2 (0,60)| 4 (1,20)| 5 (1,50)
Teamkennis & beheer (25%)    | 5 (1,25)| 4 (1,00)| 3 (0,75)
HA & SAN-integratie (20%)    | 5 (1,00)| 4 (0,80)| 3 (0,60)
Ecosysteem & support (15%)   | 5 (0,75)| 4 (0,60)| 3 (0,45)
Exit-flexibiliteit (10%)     | 2 (0,20)| 3 (0,30)| 5 (0,50)
TOTAALSCORE                  | 3,80    | 3,90    | 3,80

Besluit en motivatie:
- Hyper-V gekozen omdat Windows Server Datacenter-licenties al aanwezig waren
  (EUR 0 extra hypervisorlicentie) en het bestaande iSCSI-SAN + back-up direct
  ondersteund worden.
- Gefaseerde migratie per applicatiegroep in 4 maanden; Linux-beheerkennis
  bleek voor Proxmox + Ceph op korte termijn te smal voor 24/7 piketdienst.
```

## Veelvoorkomende fouten

- **Alleen hypervisorlicenties vergelijken**: zonder Windows-gastlicenties, back-upagenten en eventuele hardwarevervanging (bijvoorbeeld overstap van SAN naar HCI) ontstaat een vertekend kostenbeeld.
- **Bestaande SAN-storage onderschatten bij Proxmox**: gedeelde blokopslag via FC of iSCSI met snapshots werkt anders dan VMFS; zonder Ceph of NFS verlies je functies zoals thin provisioning op LVM.
- **Teamkennis en 24/7-ondersteuning negeren**: een open-source platform zonder intern Linux-specialisme of betaald supportcontract leidt bij nachtelijke storingen tot lange uitvaltijd.
- **Geen PoC doen voor back-up en restore**: pas tijdens een echte restore-test blijkt of bestandsniveau-herstel en applicatieconsistente back-ups (SQL/Exchange) betrouwbaar werken.

## Controle achteraf

- Zijn de volledige 5-jaars TCO-berekeningen inclusief verlengingsscenario's, migratiekosten en training gedocumenteerd?
- Is schriftelijk geverifieerd dat alle bedrijfskritische applicaties en het back-upplatform op de gekozen hypervisor worden ondersteund?
- Zijn failover (hostuitval), live migratie, patching zonder downtime en volledige VM-restore succesvol aangetoond in een PoC?
- Is er een realistisch migratie- en terugvalplan per applicatiewave opgesteld?
---
id: ontwerp-kubernetes-cluster-topologie-multi-cluster
title: Kubernetes-topologie ontwerpen: single-cluster met namespaces versus multi-cluster scheiding
category: ontwerp
subcategory: Architectuur
description: Ontwerpkader om te bepalen wanneer logische scheiding met namespaces volstaat en wanneer aparte Kubernetes-clusters nodig zijn voor veiligheid, compliance en beschikbaarheid.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Kubernetes, Containers]
tags: [kubernetes, multi-cluster, namespaces, blast-radius, multi-tenancy, otap, security, topologie, platform-engineering]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-containerplatform-docker-vs-kubernetes-keuze, ontwerp-kubernetes-ingress-service-mesh-keuze, single-point-of-failure-spof-analyse, ontwerp-edge-computing-lokale-verwerking]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten van een Kubernetes-platform is de clustertopologie een fundamenteel architectuurbesluit. Een enkel groot cluster is eenvoudiger op te zetten, maar vergroot de schade bij een control-plane-storing, foutieve upgrade of beveiligingsincident (blast radius). Meerdere kleine clusters bieden sterke isolatie, maar verhogen de beheerlast en infrastructuurkosten. Dit artikel helpt om de juiste balans te kiezen.

## Ontwerpprincipes en afwegingen

Namespaces bieden logische scheiding voor RBAC, ResourceQuotas en NetworkPolicies, maar alle workloads binnen een cluster delen dezelfde Kubernetes API-server, etcd-database, CNI-netwerklaag, Ingress-componenten en vaak de onderliggende Linux-kernel op worker nodes. Echte harde isolatie (hard multi-tenancy) vraagt daarom om gescheiden clusters.

| Ontwerpcriterium | Single-cluster (namespaces) | Multi-cluster per omgeving (OTAP) | Multi-cluster per domein / tenant |
| --- | --- | --- | --- |
| Blast radius bij upgrade of storing | Hoog (alle workloads geraakt) | Gemiddeld (productie gescheiden van test) | Laag (beperkt tot een team of domein) |
| Beveiligingsisolatie | Soft multi-tenancy (gedeelde API en kernel) | Sterk tussen niet-productie en productie | Harde isolatie per klant of compliance-zone |
| Control-plane overhead | Laag (een control plane) | Gemiddeld (2 tot 3 control planes) | Hoog (vereist GitOps en vlootbeheer) |
| Kubernetes-versiebeheer | Alles upgrade tegelijk | Eerst testen op Dev/Acc, daarna Prod | Teams kunnen op eigen tempo upgraden |
| Geschikt voor | Kleine teams, homogene interne apps | Standaard voor vrijwel elke productieorganisatie | SaaS-leveranciers, gereguleerde zorg/overheid |

## Aanpak en sjabloon

Scheid in elk geval niet-productie (Ontwikkel/Test/Acceptatie) fysiek van Productie op clusterniveau. Voeg pas extra productieclusters toe wanneer compliance (bijvoorbeeld PCI-DSS of strikte patientdata), geografische spreiding (Active-Active over twee regio's) of teamautonomie dit vereisen. Automatiseer bij meer dan twee clusters direct via Infrastructure as Code en GitOps (zoals Argo CD of Flux).

```text safe
Beslisboom Kubernetes-clustertopologie
1. Basisregel (altijd toepassen):
   - Minimaal 2 clusters: [Cluster Non-Prod (Dev/Test/Acc)] en [Cluster Prod]
   - Reden: veilig testen van Kubernetes-, CNI- en Ingress-upgrades voor productie.
2. Evaluatie extra cluster-splitsing binnen productie:
   - Vereist compliance aparte encryptiesleutels, netwerken of auditscope? -> Ja: apart cluster
   - Verwerken externe tenants onvertrouwde code?                           -> Ja: apart cluster
   - Is regio-redundantie (Active-Active) of edge-locatie vereist?          -> Ja: cluster per regio
   - Overschrijdt het cluster limieten of zijn er >15 autonome teams?       -> Ja: cluster per domein
3. Standaard inrichting binnen elk cluster (namespace-hygiene):
   - Per applicatie/team: eigen Namespace + RBAC + LimitRange + ResourceQuota
   - Default-deny NetworkPolicy op elke namespace
   - Aparte node pools voor systeemcomponenten en applicatieworkloads
```

## Voorbeeld

Een Nederlandse zorginstelling ontwikkelt zowel een intern medewerkersportaal als een patientenportaal met medische dossiers (NEN 7510-scope). Aanvankelijk wil het ontwikkelteam alles in een enkel Kubernetes-cluster onderbrengen om kosten te sparen. Na een architectuurreview wordt gekozen voor een gestructureerde multi-cluster opzet.

```text output
Gekozen Kubernetes-topologie (3 clusters via GitOps beheerd):
1. k8s-nonprod-01 (Dev, Test, Acc via namespaces)
   - Upgrade-venster: 2 weken voor productie
   - Geen echte patientdata (alleen geanonimiseerde testsets)

2. k8s-prod-intern (Interne bedrijfsapplicaties en medewerkersportaal)
   - 5 worker nodes, aparte namespaces per applicatie
   - Toegang uitsluitend via intern netwerk en VPN

3. k8s-prod-zorg (Patientenportaal en medische API's - NEN 7510 hoog)
   - Volledig gescheiden control plane, eigen firewall-zone en eigen KMS-sleutels
   - Strenge Pod Security Standards (Restricted) en verplichte image signing

Resultaat:
- Beperkte beheerlast (3 clusters via identieke GitOps-templates)
- Auditscope voor patientdata blijft scherp afgebakend tot 1 cluster
- Een foutieve CNI-update op non-prod kan productie niet raken
```

## Veelvoorkomende fouten

- **Ontwikkel en Productie in een enkel cluster plaatsen**: een clusterbrede upgrade, foutieve CRD-wijziging of overbelaste etcd op ontwikkel legt direct productie plat.
- **Te vroeg tientallen micro-clusters bouwen**: zonder volwassen GitOps, centrale logging en geautomatiseerde cluster-provisioning verdrinkt het beheerteam in upgrade- en certificaatwerk.
- **Namespaces aanzien voor harde beveiligingsgrenzen**: zonder NetworkPolicies, Pod Security Standards en strikte RBAC kan een gecompromitteerde pod alsnog zijwaarts bewegen.
- **Geen aparte node pools voor systeemworkloads**: wanneer een applicatie met een geheugenlek een worker node uitput, kunnen ook CoreDNS of Ingress-pods op dezelfde node bezwijken.

## Controle achteraf

- Zijn niet-productie en productie gescheiden op clusterniveau met een vastgelegde upgradevolgorde?
- Is voor elk cluster vastgelegd welke compliance-eisen, netwerkzones en blast-radius-grenzen gelden?
- Zijn basismaatregelen (ResourceQuota, default-deny NetworkPolicy, RBAC en aparte systeem-node-pools) geautomatiseerd via GitOps?
- Is de beheerlast (upgrades, back-up van etcd, certificaatrotatie) realistisch afgestemd op de omvang van het platformteam?
---
id: ontwerp-kubernetes-ingress-service-mesh-keuze
title: Ingress Controller, Gateway API en Service Mesh (mTLS) afwegen in een containerontwerp
category: ontwerp
subcategory: Securityarchitectuur
description: Richtlijn om voor een containerplatform de juiste combinatie van Ingress Controller, Kubernetes Gateway API en Service Mesh te kiezen zonder onnodige complexiteit.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Kubernetes, Netwerk, Security]
tags: [kubernetes, ingress, gateway-api, service-mesh, mtls, istio, cilium, verkeersbeheer, zero-trust]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-kubernetes-cluster-topologie-multi-cluster, ontwerp-containerplatform-docker-vs-kubernetes-keuze, single-point-of-failure-spof-analyse]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Kubernetes-omgeving moet zowel inkomend verkeer van buiten het cluster (north-south) als onderling verkeer tussen microservices (east-west) veilig en beheersbaar worden gerouteerd. Veel teams implementeren te snel een volledige Service Mesh terwijl een Ingress Controller of de moderne Gateway API al volstaat. Dit artikel helpt om de juiste netwerklaag te kiezen op basis van echte functionele en security-eisen.

## Ontwerpprincipes en afwegingen

Elke extra netwerklaag voegt latency, geheugengebruik (bijvoorbeeld via sidecar-proxies) en operationele complexiteit toe bij upgrades en troubleshooting. Begin daarom zo eenvoudig mogelijk en introduceer pas een Service Mesh wanneer wederzijdse TLS-authenticatie (mTLS), fijnmazig L7-verkeersbeheer (canary releases, retries) of gedetailleerde service-tot-service telemetrie aantoonbaar vereist zijn.

| Oplossing | Verkeersrichting | Belangrijkste functies | Operationele complexiteit | Wanneer kiezen |
| --- | --- | --- | --- | --- |
| Ingress Controller (bijv. NGINX, Traefik, HAProxy) | North-South | HTTP/HTTPS-routing, TLS-terminatie, basis rate-limiting | Laag | Standaard webapps en API's met eenvoudige routing |
| Kubernetes Gateway API | North-South (en deels East-West) | Rolscheiding (infra vs app-team), HTTP/gRPC/TCP/TLS-routing, traffic splitting | Laag tot gemiddeld | Nieuwe clusters die de opvolger van Ingress willen standaardiseren |
| CNI met ingebouwde encryptie (bijv. Cilium WireGuard) | East-West (L3/L4) | Transparante node-to-node encryptie en L3/L4 NetworkPolicies | Gemiddeld | Encryptie in transit zonder sidecar-overhead |
| Service Mesh (bijv. Istio, Linkerd, Cilium Service Mesh) | East-West (L7) | Automatische mTLS met service-identiteit (SPIFFE), canary, circuit breaking, tracing | Hoog | Zero-trust tussen veel microservices, strenge compliance of complexe L7-routing |

## Aanpak en sjabloon

Scheid het ontwerp in drie lagen: randbeveiliging (WAF en loadbalancer voor het cluster), inkomende routering (Gateway API of Ingress) en intern verkeer (NetworkPolicies met optioneel mTLS). Gebruik de Gateway API als voorkeursstandaard voor nieuwe clusters omdat deze rolgebaseerde scheiding tussen platformbeheer (`GatewayClass`/`Gateway`) en ontwikkelteams (`HTTPRoute`) biedt zonder leverancierspecifieke annotaties.

```yaml safe
# Voorbeeld Gateway API scheiding: platformteam beheert Gateway, app-team beheert HTTPRoute
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: prod-https-gateway
  namespace: infra-gateway
spec:
  gatewayClassName: envoy-gateway
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      tls:
        mode: Terminate
        certificateRefs:
          - name: wildcard-organisatie-tls
# App-team definieert eigen route (in apart bestand httproute-orders.yaml):
# kind: HTTPRoute -> parentRefs: prod-https-gateway -> backendRefs: orders-svc:8080
```

Let op: sla `Gateway` en `HTTPRoute` in Git altijd als afzonderlijke YAML-bestanden op met verschillende eigenaarsrechten (CODEOWNERS), zodat applicatieteams nooit de TLS-configuratie of poorten van de gedeelde gateway kunnen wijzigen.

## Voorbeeld

Een Nederlandse financiele dienstverlener draait 25 microservices op Kubernetes voor hypotheekaanvragen. De interne auditor eist versleuteld verkeer tussen alle diensten, aantoonbare identiteit per microservice (Zero Trust) en veilige gefaseerde uitrol van nieuwe API-versies.

```text output
Architectuurkeuze per verkeerslaag:
1. Randlaag (extern -> cluster):
   - Externe cloud/hardware LoadBalancer + WAF op poort 443.
2. North-South routering:
   - Kubernetes Gateway API (Envoy-gebaseerd) voor TLS-terminatie,
     strikt gescheiden beheer tussen platformteam (Gateway) en dev-teams (HTTPRoute).
3. East-West verkeer:
   - Service Mesh (Linkerd of Istio Ambient/sidecarless) voor automatische mTLS
     met kortlopende certificaten (24 uur) en L7-autorisatiebeleid per serviceaccount.
   - Default-deny NetworkPolicies op CNI-niveau als tweede verdedigingslaag.

Meetbare afweging:
- Geheugenoverhead gemeten in test: ~12% extra op worker nodes (acceptabel)
- P99 latency-toename: +2,4 ms per hop (binnen SLA van < 150 ms totaal)
- Besluit: Service Mesh alleen geactiveerd op het productie- en acceptatiecluster
  voor het hypotheekdomein; niet op eenvoudige interne administratietools.
```

## Veelvoorkomende fouten

- **Een zware Service Mesh invoeren voor een handvol monolieten**: dit levert veel upgrade- en debugwerk op zonder aantoonbare meerwaarde ten opzichte van NetworkPolicies en Gateway API.
- **Alleen op Service Mesh vertrouwen zonder NetworkPolicies**: als een pod buiten de mesh wordt gestart (bijvoorbeeld zonder sidecar-injectie), kan deze alsnog vrij communiceren tenzij CNI-regels dit blokkeren.
- **TLS-certificaatbeheer niet automatiseren**: handmatige certificaatvernieuwing op Ingress of interne CA-certificaten leidt onvermijdelijk tot plotselinge productie-uitval.
- **Geen observability inrichten op de proxy-laag**: zonder metrics voor 5xx-fouten, TLS-handshakefouten en latency is foutopsporing in een mesh vrijwel onmogelijk.

## Controle achteraf

- Is voor elke gekozen component (Ingress/Gateway API, CNI-encryptie, Service Mesh) de concrete business- of security-eis vastgelegd?
- Zijn certificaatrotatie (bijvoorbeeld via cert-manager) en mTLS-vervaldata volledig geautomatiseerd en gemonitord?
- Is het verschil in CPU-, geheugengebruik en P99-latency voor en na invoering gemeten in een representatieve testomgeving?
- Beschikt het beheerteam over duidelijke runbooks voor het troubleshooten van TLS-fouten en routering binnen het cluster?
---
id: ontwerp-gpu-infrastructuur-ai-workloads
title: On-premises versus cloud GPU-infrastructuur ontwerpen voor AI-, ML- en CAD-workloads
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerpkader om GPU-capaciteit voor AI-inferentie, modeltraining en grafische CAD-werkplekken kosteneffectief te verdelen tussen on-premises en public cloud.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, AI, Infrastructuur]
tags: [gpu, ai, machine-learning, cad, vgpu, on-premises, cloud, tco, koeling, stroomverbruik]
wp: [P2-K1-W1, B1-K2-W1]
related: [server-sizing-rekenvoorbeeld-cpu-ram-disk, ontwerp-bare-metal-vs-virtualisatie-keuze, ontwerp-capaciteitsmodel-storage-groei-retentie, ontwerp-edge-computing-lokale-verwerking]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

GPU-infrastructuur is aanzienlijk duurder en energie-intensiever dan reguliere CPU-servers. Zowel het te ruim inkopen van eigen GPU-servers als het onbeheerd laten draaien van cloud-GPU-instanties leidt snel tot budgetoverschrijdingen. Dit artikel biedt een praktisch ontwerpkader om per workload te bepalen of on-premises, cloud of een hybride opstelling het beste past.

## Ontwerpprincipes en afwegingen

Bij GPU-ontwerp zijn vier factoren doorslaggevend: bezettingsgraad (utilisatie), geheugenbandbreedte en VRAM-capaciteit, datasoevereiniteit en facilitaire randvoorwaarden (stroom en koeling). Een enkele moderne AI-server met vier tot acht datacenter-GPU's verbruikt al snel 3 tot 10 kW per rackunit-blok, wat de koelcapaciteit van een standaard MKB-serverruimte ruimschoots overschrijdt.

| Workloadtype | Typisch verbruikspatroon | Belangrijkste GPU-eis | Voorkeursmodel |
| --- | --- | --- | --- |
| Incidentele modeltraining / fine-tuning | Pieken van enkele uren of dagen | Hoog aantal GPU's, snelle interconnect (NVLink) | Public cloud (on-demand of spot-instanties) |
| 24/7 interne AI-inferentie (bijv. RAG/LLM) | Continu, voorspelbare basisbelasting | Voldoende VRAM (bijv. 48-80 GB) en lage latency | On-premises of colocatie bij >50% bezetting |
| Grafische CAD / 3D-VDI werkplekken | Kantoortijden (ma-vr 08:00-18:00) | vGPU-profielen (MIG of time-slicing), lage beeldlatency | On-premises cluster met vGPU of hybride VDI |
| Strikt vertrouwelijke data (zorg/overheid) | Variabel tot continu | Volledige datacontrole, geen externe API-aanroepen | On-premises of gecertificeerde soevereine cloud |

## Aanpak en sjabloon

Bereken altijd het omslagpunt (break-even) tussen cloud-huur en eigen aanschaf op basis van werkelijke gebruiksuren per maand. Neem in het on-premises ontwerp expliciet extra stroom-, koelings-, rackruimte-, vGPU-licentie- en snelle opslagkosten (NVMe-datasets) mee. Plan voor gedeeld gebruik direct GPU-partitionering in (zoals NVIDIA MIG of Kubernetes device plugins) zodat een kleine workload geen hele GPU blokkeert.

```text safe
Ontwerpchecklist GPU-infrastructuur
1. Workloadprofilering:
   - Type: Training / Inferentie / VDI-CAD
   - Benodigde VRAM per model of gebruiker (inclusief KV-cache of 3D-viewport)
   - Verwachte gebruiksuren per maand (piek vs basisbelasting)
2. Data- en compliancetoets:
   - Mogen trainings- of promptdata de organisatie/EU verlaten?
   - Wat zijn de kosten van data-egress en opslag van grote datasets in de cloud?
3. Break-even berekening (36 maanden afschrijving):
   - On-prem kosten = Server + GPU's + vGPU-licenties + stroom/koeling + support
   - Cloud kosten   = (Uurtarief GPU-VM x gebruiksuren/maand x 36) + opslag + egress
   - Vuistregel: bij <35% bezetting wint cloud; bij >60% continu gebruik wint on-prem.
4. Facilitaire controle (bij on-premises):
   - Beschikbaar vermogen per rack (kW) en A/B-voeding
   - Koelcapaciteit (koude/warme gang of verhoogde luchtstroom)
```

## Voorbeeld

Een Nederlands ingenieursbureau met 40 CAD-ontwerpers wil daarnaast een intern AI-assistentieplatform (lokaal taalmodel op eigen projectdocumentatie) inzetten. De projectdata bevatten vertrouwelijke ontwerpen van vitale infrastructuur en mogen niet naar publieke AI-diensten worden verstuurd.

```text output
Analyse en hybride GPU-ontwerp (36 maanden):
1. CAD-werkplekken (40 gebruikers, kantoortijden):
   - 2x on-premises virtualisatiehost met elk 2x 48 GB datacenter-GPU (vGPU 4 GB profiel)
   - N+1 capaciteit bij uitval host (tijdelijk 2 GB profiel of hogere overcommit)
   - Lage netwerklatency (< 5 ms) vanaf kantoor en snelle toegang tot lokale BIM-fileserver.

2. Interne AI-inferentie (24/7 beschikbaar voor 180 medewerkers):
   - 1x dedicated inferentieserver met 2x 80 GB VRAM in colocatie-rack (2,2 kW gemeten)
   - Kosten on-prem (36 mnd incl. stroom/support): ca. EUR 68.000
   - Vergelijkbare 24/7 cloud-GPU-instantie (36 mnd): ca. EUR 145.000
   - Besparing: ruim 50% en volledige datasoevereiniteit.

3. Incidentele model-fine-tuning (4x per jaar, 24 uur):
   - Uitgevoerd op tijdelijke EU-cloud GPU-instanties met geanonimiseerde dataset
   - Kosten: ca. EUR 1.800 per jaar (geen dure trainingscluster nodig op eigen vloer).
```

## Veelvoorkomende fouten

- **Rackvermogen en koeling vergeten**: GPU-servers in een standaard kantoorrack met 3 kW limiet leiden tot oververhitting, thermal throttling en uitvallende UPS-systemen.
- **Alleen op TFLOPS sturen in plaats van VRAM**: bij moderne taalmodellen (LLM's) en grote 3D-modellen is het beschikbare GPU-geheugen en de geheugenbandbreedte bijna altijd de echte bottleneck.
- **Cloud-GPU's 24/7 aan laten staan voor ontwikkelwerk**: zonder automatische stop-schema's buiten kantoortijden en budgetalerts lopen cloudkosten in enkele weken uit de hand.
- **Opslag- en netwerkdoorvoer onderschatten**: dure GPU's staan stil (idle) als trainingsdata via een trage 1 GbE-verbinding of HDD-storage moeten worden aangeleverd.

## Controle achteraf

- Is de benodigde VRAM per workload inclusief groeimarge voor grotere modellen en gelijktijdige gebruikers berekend?
- Zijn de facilitaire eisen (kW per rack, PDU-capaciteit, UPS-runtime en koelcapaciteit) vooraf goedgekeurd door datacenter- of facilitair beheer?
- Zijn voor cloud-GPU's harde budgetalerts, quota en automatische shutdown-schema's ingericht?
- Is er een mechanisme (vGPU, MIG of scheduler-quota) om GPU-capaciteit eerlijk te verdelen en te monitoren op bezettingsgraad?
---
id: ontwerp-vm-sprawl-voorkomen-provisioning-governance
title: VM-sprawl voorkomen met sjablonen, vervaldata, chargeback en geautomatiseerde opruiming
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerp voor VM-lifecycle-governance waarmee wildgroei van virtuele machines, verspilde licenties en vergeten testomgevingen structureel worden voorkomen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Virtualisatie, Governance]
tags: [vm-sprawl, provisioning, governance, lifecycle, templates, chargeback, showback, automatisering, opruiming]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatiecluster-ontwerpen-n-plus-1, ontwerp-server-virtualisatie-n-plus-1-capaciteit, ontwerp-licentie-compliance-auditvoorbereiding, ontwerp-capaciteitsmodel-storage-groei-retentie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele machines zijn binnen enkele minuten aangemaakt, maar worden zelden op tijd opgeruimd. Zonder duidelijke spelregels ontstaat VM-sprawl: tientallen vergeten testservers, te groot gedimensioneerde VM's en verouderde snapshots die kostbare RAM-, opslag- en back-upcapaciteit opslokken en het aanvalsoppervlak vergroten. Met provisioning-governance houd je het platform beheersbaar, veilig en betaalbaar.

## Ontwerpprincipes en afwegingen

Effectieve governance combineert preventie aan de voorkant (standaardisatie en verplichte metadata) met geautomatiseerde controle tijdens de levensduur. Alleen een jaarlijkse handmatige opruimactie werkt tijdelijk; structureel resultaat vraagt om vaste T-shirt-maten, eigenaarschap en een automatische vervaldatum (TTL) voor tijdelijke systemen.

| Governance-maatregel | Effect op VM-sprawl | Beheerlast | Toepassing |
| --- | --- | --- | --- |
| T-shirt sizing (S/M/L templates) | Voorkomt overprovisioning bij aanvraag | Laag | Verplicht voor elke nieuwe VM-aanvraag |
| Verplichte tags (eigenaar, kostenplaats, vervaldatum) | Maakt eigenaarschap en opruiming eenduidig | Laag | Afgedwongen in aanvraagformulier of IaC-pipeline |
| Showback / Chargeback rapportage | Maakt verbruikskosten zichtbaar voor afdelingen | Gemiddeld | Maandelijks overzicht per applicatie-eigenaar |
| Automatische TTL en parkeerfase (soft delete) | Ruimt vergeten test- en project-VM's veilig op | Laag na inrichting | Standaard 30-90 dagen op ontwikkel- en test-VM's |

## Aanpak en sjabloon

Richt een gestandaardiseerd aanvraag- en levenscyclusproces in waarbij geen enkele VM zonder eigenaar en classificatie mag worden uitgerold. Koppel rechten voor het aanmaken van VM's aan een geautomatiseerde workflow (ITSM-formulier of Terraform/Ansible) en blokkeer handmatig klonen door eindgebruikers of projectteams.

```text safe
VM-Lifecycle & Provisioning Governance Sjabloon
1. Standaard T-shirt maten (afwijking vereist architectuurakkoord):
   - Small  : 2 vCPU,  4 GB RAM,  60 GB OS-disk (utilities, kleine diensten)
   - Medium : 4 vCPU,  8 GB RAM, 100 GB OS-disk (standaard applicatieserver)
   - Large  : 8 vCPU, 16 GB RAM, 150 GB OS-disk (zwaardere web/app-laag)
2. Verplichte metadata (tags/custom attributes) bij provisioning:
   - OwnerEmail    : functioneel eigenaar (geen persoonsnaam zonder teammailbox)
   - CostCenter    : afdelingscode voor showback/chargeback
   - Environment   : Prod | Acc | Test | Dev | Sandbox
   - ExpiryDate    : verplicht voor niet-productie (standaard +90 dagen)
   - BackupPolicy  : Gold | Silver | Bronze | None
3. Geautomatiseerde opruimflow (soft-delete voorkomt dataverlies):
   - T - 14 dagen : automatische mail naar OwnerEmail met verlenglink
   - T -  3 dagen : herinnering + melding aan teamleider
   - T +  0 dagen : VM wordt uitgezet (power-off) en verplaatst naar map "_Quarantine"
   - T + 30 dagen : definitieve verwijdering van VM, DNS-record, AD-object en back-upjob
4. Snapshot-beleid:
   - Maximale leeftijd VM-snapshot: 72 uur; dagelijkse melding bij overschrijding.
```

## Voorbeeld

Een middelgrote onderwijsinstelling ziet haar virtualisatiecluster binnen twee jaar vollopen naar 88% geheugengebruik en vraagt budget aan voor twee nieuwe hosts (EUR 55.000). Voordat hardware wordt besteld, voert het beheerteam een sprawl-analyse uit en richt provisioning-governance in.

```text output
Resultaat inventarisatie (240 bestaande VM's):
- 34 VM's al > 90 dagen uitgezet maar nog wel op dure NVMe-opslag (6,4 TB)
- 28 tijdelijke project- en examen-VM's zonder bekende eigenaar
- 52 VM's met gemiddeld CPU-verbruik < 5% en RAM-verbruik < 25% (zwaar overgedimensioneerd)
- 19 verouderde snapshots ouder dan 30 dagen (1,8 TB verspilde opslag)

Effect na 6 weken governance en rightsizing:
- 48 VM's via quarantaine-proces veilig verwijderd
- 44 VM's verkleind naar passende T-shirt maat
- Geheugengebruik cluster daalde van 88% naar 61%
- Opslagruimte vrijgemaakt: 9,1 TB
- Aanschaf extra hosts met minimaal 18 maanden uitgesteld (directe besparing)
```

## Veelvoorkomende fouten

- **VM's direct verwijderen zonder quarantaine-periode**: een vergeten maandelijkse batchserver blijkt soms toch kritiek; eerst 30 dagen uitschakelen voorkomt onherstelbaar dataverlies.
- **Alleen een persoon als eigenaar registreren**: wanneer een medewerker uit dienst gaat, blijven de VM's alsnog weeskind. Koppel eigenaarschap altijd aan een team of rolmailbox.
- **Vergeten om gerelateerde objecten op te ruimen**: het verwijderen van de VM zonder DNS-records, firewallregels, CMDB-items, monitoring en back-upjobs te schonen laat vervuiling en spookmeldingen achter.
- **Snapshots gebruiken als back-up**: langlopende snapshots vullen datastores ongemerkt en verslechteren de disk-performance sterk.

## Controle achteraf

- Is elke nieuwe VM-aanvraag verplicht voorzien van eigenaar, omgevingstype, kostenplaats en (voor niet-productie) een vervaldatum?
- Draait er een wekelijkse automatische rapportage op uitgezette VM's, verouderde snapshots (>72 uur) en zwaar onderbelaste servers?
- Wordt bij het uitfaseren van een VM de volledige offboarding-checklist (CMDB, AD, DNS, firewall, monitoring en back-up) afgewerkt?
- Ontvangen afdelingshoofden of applicatie-eigenaren periodiek inzicht in hun verbruik via showback of chargeback?
---
id: ontwerp-storage-network-iscsi-fc-nvmeof
title: Opslagnetwerk ontwerpen: iSCSI, Fibre Channel (FC) en NVMe over Fabrics (NVMe-oF) vergelijken
category: ontwerp
subcategory: Infrastructuurontwerp
description: Technische vergelijking en ontwerprichtlijn voor het kiezen van een opslagprotocol (iSCSI, Fibre Channel of NVMe-oF) op basis van latency, kosten, schaalbaarheid en beheer.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Storage, Netwerk]
tags: [storage-netwerk, iscsi, fibre-channel, nvme-of, san, latency, iops, ethernet, rdma, opslagarchitectuur]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-san-multipathing-fabric-redundantie, storage-architectuur-ontwerp-iops-tiering, storage-ontwerp-raid-iops-rekenvoorbeeld, virtualisatiecluster-ontwerpen-n-plus-1]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het opslagnetwerk vormt de slagader tussen virtualisatiehosts of databaseservers en centrale blokopslag (SAN). Een verkeerde protocolkeuze leidt tot onnodig hoge investeringen in gespecialiseerde switches of juist tot merkbare latency en pakketverlies bij zware I/O-belasting. Dit artikel vergelijkt iSCSI, Fibre Channel (FC) en NVMe over Fabrics (NVMe-oF) zodat je een onderbouwde keuze maakt voor jouw omgeving.

## Ontwerpprincipes en afwegingen

Waar traditionele SCSI-protocollen (iSCSI en FC-SCSI) zijn ontworpen voor mechanische schijven met beperkte wachtrijen, benut NVMe-oF het volledige parallellisme van moderne all-flash NVMe-arrays. Toch is het snelste protocol niet automatisch het beste: bekijk altijd of de applicatie werkelijk sub-milliseconde latency nodig heeft en of het team de benodigde netwerkkennis (zoals FC-zoning of lossless Ethernet) in huis heeft.

| Kenmerk | iSCSI (over TCP/IP) | Fibre Channel (FC) | NVMe/TCP | NVMe/FC of NVMe/RoCEv2 |
| --- | --- | --- | --- | --- |
| Transportlaag | Standaard Ethernet (10/25/100 GbE) | Dedicated FC-fabric (16/32/64G) | Standaard Ethernet (25/100 GbE) | FC-fabric of lossless Ethernet (RDMA) |
| Typische latency | 0,5 tot 2,0 ms | 0,2 tot 0,6 ms | 0,2 tot 0,5 ms | 0,05 tot 0,2 ms |
| Aanschaf- en switchkosten | Laag tot gemiddeld | Hoog (aparte HBA's en FC-switches) | Gemiddeld (hergebruik Ethernet) | Hoog (specialistische hardware/tuning) |
| Beheercomplexiteit | Laag (bekende IP/VLAN-kennis) | Gemiddeld (FC-zoning, WWN-beheer) | Laag tot gemiddeld | Hoog (RoCEv2 vereist PFC/ECN-tuning) |
| Beste inzetgebied | MKB, algemene virtualisatie, kostenbewust | Bestaande enterprise-SAN's, hoge stabiliteit | Moderne all-flash clusters op 25/100 GbE | Ultra-lage latency databases, AI/analytics |

## Aanpak en sjabloon

Scheid opslagverkeer altijd fysiek of strikt logisch van regulier gebruikers- en beheerverkeer. Gebruik voor Ethernet-gebaseerde opslag (iSCSI en NVMe/TCP) bij voorkeur dedicated opslagswitches met voldoende buffergeheugen (deep buffers), twee onafhankelijke paden (zonder LACP/port-channel over het opslagpad, maar met multipathing) en consistent geconfigureerde Jumbo Frames (MTU 9000) alleen als elk onderdeel in het pad dit ondersteunt.

```text safe
Keuzekader opslagnetwerkprotocol
1. Inventariseer I/O-eisen (piek + 30% groei):
   - Benodigde IOPS, doorvoer (MB/s) en maximale acceptabele latency (ms)
   - Type workloads: algemene VM's, OLTP-databases (SQL/Oracle), VDI of AI-data
2. Toets bestaande infrastructuur en teamkennis:
   - Is er al een recente 32G FC-fabric aanwezig? -> Behoud FC of upgrade naar NVMe/FC
   - Alleen Ethernet-kennis en nieuw 25/100 GbE-netwerk? -> Kies iSCSI of NVMe/TCP
3. Controleer volledige ondersteuningsketen (End-to-End HCL):
   - Hypervisor/OS + NIC/HBA + firmware + switch + storage-array
   - Let op: niet elke hypervisor ondersteunt boot-from-SAN via NVMe/TCP.
4. Ontwerp de fysieke scheiding:
   - Minimaal 2 onafhankelijke opslag-subnets of FC-fabrics (Pad A en Pad B)
   - Geen routering (L3) tussen initiator en target voor iSCSI/NVMe-oF.
```

## Voorbeeld

Een Nederlandse logistieke dienstverlener vervangt zijn zes jaar oude 10 GbE iSCSI-SAN door een all-flash NVMe-storage-array voor een cluster van vier virtualisatiehosts met een bedrijfskritische WMS-database. Het team weegt Fibre Channel (32G), 25 GbE iSCSI en 25 GbE NVMe/TCP af.

```text output
Vergelijking voor 4 hosts + 1 all-flash array (doel: 120.000 IOPS, < 0,8 ms latency):
Optie 1: 32G Fibre Channel (2x FC-switch + 8x dual-port HBA)
- Extra netwerkkosten : ca. EUR 42.000
- Beheer              : nieuwe FC-kennis nodig in team

Optie 2: 25 GbE iSCSI op 2 dedicated Ethernet-switches
- Extra netwerkkosten : ca. EUR 18.000
- Gemeten latency     : 0,65 ms bij 120.000 IOPS (voldoet net, hogere CPU-belasting)

Optie 3: 25 GbE NVMe/TCP op 2 dedicated Ethernet-switches (gekozen)
- Extra netwerkkosten : ca. EUR 18.000 (identieke 25 GbE switches en NIC's)
- Gemeten latency     : 0,28 ms bij 120.000 IOPS, 22% lagere host-CPU-overhead
- Randvoorwaarde      : hypervisor-versie en storage-firmware officieel op HCL geverifieerd;
  twee gescheiden VLAN's zonder routering (10.250.10.0/24 en 10.250.20.0/24).
```

## Veelvoorkomende fouten

- **LACP/Link Aggregation gebruiken in plaats van multipathing voor iSCSI**: multipathing (MPIO) vereist twee gescheiden L2-paden en subnets; LACP verbergt padfouten en beperkt de schaalbaarheid per TCP-sessie.
- **Jumbo Frames half configureren**: een vergeten MTU 9000 op een enkele switchpoort of vSwitch zorgt voor pakketfragmentatie en mysterieuze I/O-time-outs onder belasting.
- **RoCEv2 (RDMA over Ethernet) kiezen zonder netwerkexpertise**: lossless Ethernet vereist exacte PFC- en ECN-configuratie; bij een kleine misconfiguratie ontstaan pauzestormen die het hele opslagnetwerk stil leggen.
- **Opslagverkeer over gedeelde kantoor- of coreswitches met kleine buffers sturen**: microbursts van opslagverkeer leiden tot tail-drops en TCP-retransmits, waardoor VM's bevriezen.

## Controle achteraf

- Is de gehele keten (hypervisor, NIC/HBA-driver, firmware, switch en storage-array) gecontroleerd tegen de compatibiliteitsmatrix van de leverancier?
- Zijn opslagpad A en pad B volledig gescheiden in eigen VLAN's/subnets (Ethernet) of fabrics (FC) zonder tussenliggende router?
- Is bij gebruik van Jumbo Frames de MTU end-to-end getest met een niet-fragmenteerbare ping van 8972 bytes?
- Zijn de verwachte IOPS, doorvoer en latency gevalideerd met een synthetische benchmark voor ingebruikname?
---
id: ontwerp-san-multipathing-fabric-redundantie
title: Redundante SAN-fabric (Fabric A en B) en multipathing ontwerpen zonder enkele faalpunten
category: ontwerp
subcategory: Continuiteit
description: Ontwerpgids voor het bouwen van een volledig gescheiden dubbele SAN-fabric met correcte zoning en multipathing (MPIO/ALUA) zodat geen enkel component tot opslaguitval leidt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Storage, Continuiteit]
tags: [san, multipathing, mpio, alua, fabric-a-b, zoning, spof, failover, storage, redundantie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-storage-network-iscsi-fc-nvmeof, single-point-of-failure-spof-analyse, virtualisatiecluster-ontwerpen-n-plus-1, storage-architectuur-ontwerp-iops-tiering]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gedeeld SAN-opslagsysteem is een van de meest kritieke componenten in een datacenter: als de verbinding tussen servers en opslag wegvalt, stoppen vrijwel alle virtuele machines direct. Met een volledig gescheiden dubbele fabric (Fabric A en Fabric B) in combinatie met goed geconfigureerde multipathing (MPIO) kan elk afzonderlijk component — van kabel en HBA tot switch of storage-controller — uitvallen of gepatched worden zonder downtime.

## Ontwerpprincipes en afwegingen

De gouden regel van SAN-redundantie is het **Air-Gap principe**: Fabric A en Fabric B mogen nooit met elkaar worden verbonden (geen Inter-Switch Link tussen A en B). Zo blijft een switch-storing, firmwarefout of broadcast/fabric-reconfiguratie strikt beperkt tot een kant. Elke server en elke storage-controller heeft minstens een verbinding naar Fabric A en een verbinding naar Fabric B.

| Multipathing-beleid | Werking | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Fixed / Active-Passive | Verkeer gebruikt een vast voorkeurspad; failover naar reservepad | Voorspelbaar en eenvoudig | Reservepad blijft onbenut tijdens normaal bedrijf |
| Most Recently Used (MRU) | Gebruikt laatst werkende pad, schakelt bij herstel niet automatisch terug | Voorkomt path thrashing bij oudere arrays | Onevenwichtige belasting na onderhoudsvenster |
| Round Robin (met ALUA) | Verdeelt I/O over alle actieve/geoptimaliseerde paden | Maximale bandbreedte en directe failover | Stem IOPS-limiet per pad af op advies van array-leverancier |

Let op het verschil tussen **Active-Active** en **ALUA (Asymmetric Logical Unit Access)**: bij veel dual-controller arrays is een controller eigenaar van een LUN (Optimized paden) en de andere controller secundair (Non-Optimized paden). De multipathing-software op de host moet ALUA herkennen zodat verkeer normaal alleen over de Optimized paden loopt.

## Aanpak en sjabloon

Ontwerp de bekabeling, stroomverdeling (PDU A/B) en logische configuratie symmetrisch. Pas bij Fibre Channel altijd **Single-Initiator Zoning** toe (een host-HBA-poort per zone met de relevante target-poorten) zodat initiators elkaar niet zien en elkaars state-changes (RSCN) niet verstoren.

```text safe
Referentieontwerp Dual-Fabric SAN (4 paden per LUN per host)
1. Fysieke aansluitingen per virtualisatiehost:
   - HBA1 / NIC1 (bij voorkeur aparte PCIe-kaart) -> Switch Fabric A (PDU A)
   - HBA2 / NIC2 (bij voorkeur aparte PCIe-kaart) -> Switch Fabric B (PDU B)
2. Fysieke aansluitingen Storage Array (Dual Controller):
   - Controller A, Poort 1 -> Switch Fabric A
   - Controller A, Poort 2 -> Switch Fabric B
   - Controller B, Poort 1 -> Switch Fabric A
   - Controller B, Poort 2 -> Switch Fabric B
3. Logische scheiding:
   - Fabric A: eigen switch, eigen naamgeving (bijv. z_host01_hba1_san01_ctla1_ctlb1)
   - Fabric B: eigen switch, eigen naamgeving (bijv. z_host01_hba2_san01_ctla2_ctlb2)
   - GEEN ISL of trunk tussen Switch A en Switch B!
4. Host-configuratie:
   - Multipathing (MPIO / NMP) inschakelen op alle LUN's
   - Beleid instellen volgens leveranciersgids (meestal Round Robin + ALUA)
   - Controleer of elke LUN exact 4 paden ziet (2 Active/Optimized, 2 Active/Non-Optimized).
```

## Voorbeeld

Een regionaal ziekenhuis bouwt een nieuw virtualisatiecluster voor het elektronisch patientendossier (EPD) op 4 hosts en een dual-controller all-flash SAN. Voor oplevering wordt een gecontroleerde uitvaltest (chaos-test) uitgevoerd om alle mogelijke enkele faalpunten uit te sluiten.

```text output
Verificatie padstatus op Host-01 voor LUN_EPD_PROD_01 (normaal bedrijf):
- Pad 1: HBA1 -> Fabric-A -> Controller-A-P1 [Active / Optimized]
- Pad 2: HBA2 -> Fabric-B -> Controller-A-P2 [Active / Optimized]
- Pad 3: HBA1 -> Fabric-A -> Controller-B-P1 [Active / Non-Optimized]
- Pad 4: HBA2 -> Fabric-B -> Controller-B-P2 [Active / Non-Optimized]

Resultaat fysieke failover-test onder 40.000 IOPS synthetische belasting:
1. Trek kabel HBA1 los      -> 0 VM-uitval, I/O loopt door via Pad 2 (failover < 1 sec)
2. Schakel Switch Fabric-A  -> 0 VM-uitval, alle 4 hosts draaien op Fabric-B
   uit (stroomonderbreking)    Alert ontvangen in monitoring binnen 15 seconden
3. Herstart Controller-A    -> ALUA schakelt LUN-eigenaarschap naar Controller-B
   (firmware-update test)      Korte I/O-pauze van 3,2 seconden (ruim binnen 60s disk-timeout)
```

## Veelvoorkomende fouten

- **Een dual-port HBA als enige kaart gebruiken**: als die ene PCIe-kaart of het PCIe-slot defect raakt, vallen beide fabrics voor die host tegelijk weg. Gebruik bij kritieke hosts twee fysiek gescheiden kaarten.
- **Fabric A en Fabric B aan elkaar koppelen**: een link tussen beide switches heft de isolatie op, waardoor een enkele firmware-bug of spanning-tree/fabric-fout beide paden tegelijk platlegt.
- **Vergeten om dode paden te monitoren**: als Fabric A ongemerkt uitvalt, draait alles door op Fabric B. Pas wanneer maanden later Fabric B uitvalt of wordt gepatched, valt de gehele omgeving alsnog stil.
- **Geen failover-test uitvoeren voor productie**: een verkeerd ingestelde host-timeout of ontbrekende MPIO-driver komt anders pas aan het licht tijdens een echte storing.

## Controle achteraf

- Ziet elke host voor iedere LUN exact het verwachte aantal actieve paden verdeeld over zowel Fabric A als Fabric B?
- Zijn Switch A en Switch B aangesloten op verschillende stroomgroepen (PDU A en PDU B) en fysiek niet met elkaar gekoppeld?
- Is er actieve monitoring (SNMP/syslog) ingericht op verlies van een enkel opslagpad, met directe waarschuwing naar beheer?
- Zijn kabel-, switch- en controller-failover daadwerkelijk getest en vastgelegd in het opleverrapport?
---
id: ontwerp-bare-metal-vs-virtualisatie-keuze
title: Wanneer kies je nog voor bare-metal servers in plaats van virtualisatie of containers?
category: ontwerp
subcategory: Architectuur
description: Besliskader om objectief te bepalen voor welke specifieke workloads bare-metal servers voordelen bieden boven virtualisatie of containerplatformen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Infrastructuur, Virtualisatie]
tags: [bare-metal, virtualisatie, containers, performance, licenties, hardware-isolatie, architectuurkeuze, legacy]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-hypervisor-keuze-hyperv-vmware-proxmox, ontwerp-gpu-infrastructuur-ai-workloads, ontwerp-license-mobility-core-licenties-clusters, ontwerp-containerplatform-docker-vs-kubernetes-keuze]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtualisatie en containers zijn voor 90 tot 95 procent van de bedrijfsworkloads de standaard vanwege flexibiliteit, hoge beschikbaarheid (HA) en efficient hardwaregebruik. Toch zijn er concrete technische, licentietechnische en complianceredenen waarbij een fysieke server zonder hypervisorlaag (bare-metal) de betere keuze is. Dit artikel biedt een helder besliskader om uitzonderingen scherp te onderbouwen.

## Ontwerpprincipes en afwegingen

Kies standaard voor virtualisatie of containers ("virtualize first") en wijk alleen af naar bare-metal als er een aantoonbare reden is. Een bare-metal server verliest namelijk waardevolle platformfuncties zoals live migratie bij hardware-onderhoud, snelle VM-snapshots en geautomatiseerde herstart op een andere host bij uitval. Hoge beschikbaarheid moet je bij bare-metal daarom altijd op applicatieniveau inrichten (zoals database-clustering of loadbalancing).

| Beoordelingscriterium | Virtualisatie / Containers | Bare-Metal Server |
| --- | --- | --- |
| CPU-, geheugen- en I/O-overhead | Zeer laag (2-8%), maar kans op noisy neighbors | Nul hypervisor-overhead, volledig deterministische latency |
| Beschikbaarheid en onderhoud | Live migratie en HA op clusterniveau | Alleen via applicatiecluster (bijv. Always On, Galera, Ceph) |
| Hardware-toegang | Via vGPU, SR-IOV of passthrough (complexer) | Directe toegang tot GPU's, FPGA's, HSM's of speciale PCIe-kaarten |
| Licentiekosten bij zware databases | Soms duur omdat alle clustercores gelicentieerd moeten worden | Strak af te bakenen op exact aantal fysieke cores van de server |
| Provisioning en flexibiliteit | Minuten (templates, IaC) | Langzamer, tenzij geautomatiseerd (PXE/MAAS/Ironic) |

## Aanpak en sjabloon

Toets elke aanvraag voor een bare-metal server aan vijf objectieve uitzonderingscriteria. Als geen van deze criteria aantoonbaar van toepassing is, plaats de workload dan op het standaard virtualisatie- of containerplatform. Documenteer bij een bare-metal keuze altijd hoe patching, back-up en hardwarevervanging (RTO/RPO) worden opgevangen.

```text safe
Beslismatrix "Virtualize-First" vs Bare-Metal
Keuze voor Bare-Metal is gerechtvaardigd indien MINIMAAL EEN van onderstaande geldt:
1. Extreme schaal (Monster-workload):
   - Workload gebruikt >80% van de CPU/RAM van een volledige fysieke server
     (virtualisatie biedt dan geen consolidatievoordeel meer).
2. Strikt deterministische latency of directe hardware:
   - High-frequency trading, telecom-pakketverwerking, lokale NVMe-storage-nodes (Ceph/MinIO),
     of fysieke PCIe-kaarten (HSM, industriële dongles, specialistische audio/video).
3. Licentie-isolatie:
   - Software met strikte per-core/per-socket cluserregels (bijv. Oracle Database)
     waarbij een groot gedeeld virtualisatiecluster onbetaalbaar wordt.
4. Leveranciersvereiste of security-isolatie:
   - Harde contractuele eis van leverancier (appliances) of fysieke air-gap/tenant-isolatie.
5. Fundament voor het platform zelf:
   - Hypervisorhosts, back-upservers met fysieke tape/immutable storage en domeincontrollers
     (minimaal 1 fysieke of gescheiden bootstrap-DC in grote omgevingen).
```

## Voorbeeld

Een Nederlandse financiele instelling vernieuwt haar datacenter en beoordeelt vier verschillende workloads aan de hand van de beslismatrix. Het doel is maximale standaardisatie zonder onnodige licentiekosten of prestatierisico's.

```text output
Architectuurbesluit per workload:
1. Webapplicaties en interne kantoorservices (85 servers):
   -> Virtualisatie / Kubernetes. Volledige flexibiliteit en clusterniveau HA.

2. Oracle Enterprise Database (16 cores nodig, bestaande 8-node VM-cluster = 256 cores):
   -> 2x Bare-Metal servers (elk 16 cores, Active/Passive via Data Guard).
   -> Motivatie: voorkomt discussie over licentiering van het gehele 256-core cluster;
      besparing ruim EUR 400.000 over 5 jaar.

3. On-premises Immutable Back-up Repository (180 TB lokale schijven):
   -> Bare-Metal Linux-server (hardened, los van het virtualisatiecluster).
   -> Motivatie: bij een ransomware-aanval op de hypervisor blijft de back-up
      fysiek en logisch volledig onafhankelijk herstelbaar.

4. Standaard SQL Server afdelingsdatabase (4 vCPU, 16 GB RAM):
   -> Gevirtualiseerd op bestaand cluster. Bare-metal aanvraag van leverancier
      afgewezen na prestatie-onderbouwing.
```

## Veelvoorkomende fouten

- **Bare-metal kiezen uit gewoonte of angst voor prestatieverlies**: moderne hypervisors hebben bij reguliere zakelijke workloads nauwelijks meetbare overhead; de extra beheerlast van losse fysieke servers weegt daar zelden tegenop.
- **Geen hoogbeschikbaarheidsplan op applicatieniveau maken**: als een enkele bare-metal server een kapot moederbord heeft, duurt herstel uren tot dagen (Next Business Day) in plaats van minuten.
- **Back-upservers op hetzelfde virtualisatiecluster draaien**: een primaire back-uprepository hoort juist bare-metal en gescheiden te zijn om een circulair afhankelijkheidsprobleem bij calamiteiten te voorkomen.
- **Vergeten om bare-metal beheer te automatiseren**: zonder out-of-band management (iLO/iDRAC), centrale monitoring en geautomatiseerde OS-installatie worden bare-metal servers kwetsbare "snowflake"-servers.

## Controle achteraf

- Is de keuze voor bare-metal schriftelijk onderbouwd met een van de vastgestelde uitzonderingscriteria (schaal, hardware, licenties of onafhankelijkheid)?
- Is vastgelegd hoe hoge beschikbaarheid en herstel binnen de vereiste RTO/RPO werken zonder hypervisor-HA?
- Zijn out-of-band management (iDRAC/iLO/IPMI), hardware-supportcontract (bijv. 4-uurs onsite) en firmware-patching geregeld?
- Is gecontroleerd of een bare-metal back-up- of bootstrap-component volledig onafhankelijk van het virtualisatiecluster kan opstarten?
---
id: ontwerp-license-mobility-core-licenties-clusters
title: Server- en databaselicenties (per core, Datacenter vs Standard) meenemen in clusterontwerp
category: ontwerp
subcategory: Governance en advies
description: Reken- en ontwerprichtlijn om core-gebaseerde licenties, Windows Datacenter versus Standard en database-mobiliteitsregels direct in een virtualisatiecluster mee te ontwerpen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Virtualisatie, Governance]
tags: [licenties, core-licenties, datacenter, standard, sql-server, oracle, license-mobility, clusterontwerp, compliance]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-licentie-compliance-auditvoorbereiding, ontwerp-hypervisor-keuze-hyperv-vmware-proxmox, virtualisatiecluster-ontwerpen-n-plus-1, ontwerp-bare-metal-vs-virtualisatie-keuze]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hardwarekosten vormen vaak maar een klein deel van de totale kosten van een servercluster; besturingssysteem- en databaselicenties (zoals Windows Server, SQL Server en Oracle) kunnen over vijf jaar een veelvoud van de serveraanschaf bedragen. Door licentieregels direct mee te nemen bij de keuze van het aantal hosts, het aantal CPU-cores per host en DRS/affinity-regels, voorkom je tonnen aan onverwachte kosten of non-compliance bij een software-audit.

## Ontwerpprincipes en afwegingen

Bij moderne per-core licentiemodellen betaal je voor fysieke CPU-cores in de hosts waarop een VM mag draaien — inclusief de hosts waarnaar de VM via live migratie of HA kan uitwijken. Zonder Software Assurance (SA) of abonnementsrechten mag een licentie vaak slechts eens per 90 dagen aan een andere fysieke host worden toegewezen, wat live migratie in een cluster juridisch blokkeert tenzij alle mogelijke doelhosts zijn gelicentieerd.

| Licentievraagstuk | Belangrijkste regel (indicatief) | Gevolg voor clusterontwerp |
| --- | --- | --- |
| Windows Server Standard vs Datacenter | Standard: 2 VM's per volledig gelicentieerde host; Datacenter: onbeperkt VM's | Omslagpunt ligt meestal rond 10 tot 14 Windows-VM's per host |
| Minimum cores per server/processor | Vaak minimaal 16 cores per fysieke server en 8 per CPU-socket | Zeer lichte 8-core servers besparen geen Windows-licenties |
| SQL Server per VM vs per Host (Enterprise) | Per-VM vereist minimaal 4 cores + SA/abonnement voor vrije mobiliteit | Bij hoge SQL-dichtheid is een apart, volledig gelicentieerd SQL-cluster goedkoper |
| Oracle Database op gedeeld cluster | Leverancier kijkt vaak naar alle hosts die toegang hebben tot hetzelfde cluster/storage | Plaats Oracle op een fysiek gescheiden cluster (hard partitioning) of bare-metal |

## Aanpak en sjabloon

Reken bij het ontwerpen van nieuwe hosts altijd tegelijk de optimale CPU-configuratie door: soms is een processor met iets hogere kloksnelheid en minder cores (bijvoorbeeld 16 of 24 cores per socket in plaats van 32 of 64 cores) aanzienlijk goedkoper in totale TCO omdat je fors bespaart op hypervisor-, OS- en databaselicenties.

```text safe
Ontwerpstappen licentiebewust clusterontwerp
1. Inventariseer VM's per licentietype:
   - Aantal Windows Server VM's, Linux VM's, SQL Server (Standard/Enterprise), Oracle
2. Bereken omslagpunt Windows Server (per host met N fysieke cores):
   - Kosten Datacenter (1x N cores) vs Kosten Standard (aantal stapelingen x N cores)
   - Let op: reken bij Standard met het MAXIMALE aantal Windows-VM's dat op 1 host
     kan landen tijdens N+1 failover!
3. Bepaal database-plaatsingsstrategie:
   - Weinig SQL-VM's? -> Licentie per VM (met SA/abonnement) of pin op 2 hosts via
     harde host-affinity (controleer of contract dit erkent!).
   - Veel SQL-VM's? -> Bouw een klein, hooggeklokt 2- of 3-node databasecluster
     met hoge consolidatiedichtheid.
4. Borging in beheer:
   - Leg host-affinity-regels vast als harde regels ("Must run on") waar toegestaan
   - Rapporteer maandelijks actuele core-tellingen en VM-plaatsing voor audit-readiness.
```

## Voorbeeld

Een Nederlandse groothandel ontwerpt een 4-node virtualisatiecluster voor 65 Windows-VM's, 15 Linux-VM's en 6 SQL Server Standard-VM's (elk 4 vCPU). De hardwareleverancier stelt eerst 4 hosts voor met elk 2x 32 cores (64 cores per host, 256 cores totaal). De architect rekent de licentie-impact door en past het ontwerp aan.

```text output
Vergelijking twee clusterontwerpen (beide met voldoende CPU-capaciteit):
Ontwerp A (oorspronkelijk voorstel: 4 hosts x 64 cores = 256 cores totaal):
- Hypervisor-abonnement (256 cores)      : hoog
- Windows Server Datacenter (256 cores)  : ~EUR 98.000
- SQL Server (6 VM's x 4 cores + SA)     : ~EUR 54.000 (vrije mobiliteit in cluster)

Ontwerp B (geoptimaliseerd: 4 hosts x 24 cores hogere kloksnelheid = 96 cores totaal):
- Hypervisor-abonnement (96 cores)       : 62% lager dan Ontwerp A
- Windows Server Datacenter (96 cores)   : ~EUR 37.000 (besparing EUR 61.000)
- SQL Server (6 VM's x 4 cores + SA)     : ~EUR 54.000 (ongewijzigd, vrije failover)
- Extra check Standard vs Datacenter bij 96 cores:
  65 Windows-VM's / 3 actieve hosts (N+1) = 22 VM's per host -> 11x Standard stapelen
  is duurder dan 1x Datacenter -> Datacenter blijft de voordeligste keuze.

Conclusie:
Door te kiezen voor minder maar snellere cores (24 i.p.v. 64 cores per host)
bespaart de organisatie ruim EUR 85.000 over 5 jaar bij gelijke prestaties.
```

## Veelvoorkomende fouten

- **Failover-scenario vergeten bij Windows Server Standard**: bij een 3-node cluster met 12 Windows-VM's (4 per host) lijken 2 Standard-stapelingen per host genoeg, maar bij uitval van een host landen er 6 VM's op een overgebleven host — wat direct non-compliant is.
- **Zoveel mogelijk cores inkopen "voor de toekomst"**: ongebruikte fysieke cores kosten direct geld voor zowel Windows Datacenter als core-gebaseerde hypervisorlicenties.
- **Soft affinity ("Should run on") aanzien voor licentiegrenzen**: zolang een VM automatisch naar een andere host kan uitwijken, moet die doelhost bij veel leveranciers ook gelicentieerd zijn.
- **Licentievoorwaarden niet actueel controleren**: leveranciers wijzigen voorwaarden (zoals rondom virtualisatie, core-minimums en cloud-mobiliteit) regelmatig; ontwerpbesluiten moeten altijd op het actuele contract worden getoetst.

## Controle achteraf

- Is voor het cluster een volledige vergelijking gemaakt tussen verschillende core-aantallen per host (TCO hardware + hypervisor + OS + databases)?
- Is bij Windows Server Standard gerekend met het maximale aantal VM's per host tijdens een N+1 uitvalsituatie?
- Zijn de rechten voor License Mobility / live migratie (zoals Software Assurance of abonnement) per database-workload gecontroleerd in het contract?
- Zijn eventuele gescheiden databaseclusters of harde affinity-regels gedocumenteerd en periodiek gecontroleerd in de monitoring?
---
id: ontwerp-edge-computing-lokale-verwerking
title: Edge computing ontwerpen voor productiehallen, winkels of schepen met beperkte WAN-verbinding
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurrichtlijn voor het ontwerpen van robuuste, op afstand beheerbare edge-compute-omgevingen die autonoom blijven werken bij wegvallende internet- of WAN-verbindingen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Edge, Infrastructuur, Continuiteit]
tags: [edge-computing, wan-uitval, autonomie, zero-touch, productiehal, retail, maritiem, offline-first, synchronisatie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-kubernetes-cluster-topologie-multi-cluster, single-point-of-failure-spof-analyse, ontwerp-gpu-infrastructuur-ai-workloads, virtualisatiecluster-ontwerpen-n-plus-1]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op locaties zoals fabrieken, winkelfilialen, bouwplaatsen of schepen is een snelle en altijd beschikbare verbinding naar de cloud of het centrale datacenter geen vanzelfsprekendheid. Wanneer een productielijn, kassasysteem of sensorennetwerk direct stilvalt bij een graafschade aan de glasvezel, zijn de bedrijfskosten enorm. Edge computing brengt rekenkracht en lokale opslag dicht bij de bron zodat kritieke processen autonoom doorlopen en met minimale latency reageren.

## Ontwerpprincipes en afwegingen

Een edge-omgeving ontwerp je fundamenteel anders dan een centraal datacenter. Op de locatie is meestal geen IT-beheerder aanwezig, de fysieke ruimte is beperkt of stoffig/warm, en de fysieke beveiliging is vaak lager dan in een datacenter. De drie kernprincipes zijn daarom **lokale autonomie (offline-first)**, **centraal zero-touch beheer** en **sterke fysieke en cryptografische beveiliging**.

| Ontwerpmodel | Aantal nodes per locatie | Beschikbaarheid bij hardware-uitval | Geschikt voor |
| --- | --- | --- | --- |
| Single-node Edge (met reserve-unit op voorraad) | 1 industriële server of mini-PC | Onderbreking tot handmatige omwissel (cold standby) | Kleine winkels, afhaalpunten, niet-kritieke sensoren |
| 2-Node HCI / Edge-cluster (met externe witness) | 2 compacte servers | Automatische failover zonder downtime | Middelgrote fabrieken, grote supermarkten, distributiecentra |
| 3-Node Edge-cluster (volledig autonoom) | 3 compacte servers | Volledige lokale quorum-HA zonder WAN-witness | Schepen, olieplatforms, 24/7 kritieke productiehallen |

## Aanpak en sjabloon

Bepaal per applicatie precies wat lokaal moet blijven draaien wanneer de WAN-verbinding 24 tot 72 uur wegvalt (inclusief lokale authenticatie, DNS/DHCP, certificaatvalidatie en databuffering). Gebruik immutable OS-images of lichtgewicht Kubernetes (zoals K3s) met pull-based GitOps, zodat een edge-node na herstel van de verbinding automatisch zijn gewenste configuratie en updates ophaalt zonder inkomende firewallpoorten open te zetten.

```text safe
Ontwerpsjabloon Edge-Computing Locatie
1. Autonomie-eisen (Offline-First):
   - Minimale offline-overbrugging : bijv. 72 uur zonder WAN-verbinding
   - Lokale kernservices           : DNS, DHCP, NTP, lokale cache/queue voor transacties
   - Synchronisatie bij herstel    : store-and-forward met deduplicatie en bandbreedtelimiet
2. Hardware en omgeving:
   - Compacte, stof-/trillingsbestendige hardware (of afgesloten wandkast met UPS)
   - Lokale NVMe-opslag in RAID1/mirror; bij 2-node cluster let op quorum zonder WAN!
3. Zero-Touch Beheer & Updates:
   - Outbound-only verbinding (pull-model via VPN/mTLS) naar centraal beheerplatform
   - A/B-partities of immutable OS met automatische rollback bij mislukte update
4. Fysieke & Security-hardening:
   - Volledige schijfencryptie (LUKS/BitLocker) gekoppeld aan TPM 2.0 + Secure Boot
   - BIOS/UEFI vergrendeld, USB-poorten uitgeschakeld, geen lokale gedeelde wachtwoorden
   - Netwerksegmentatie tussen OT/sensoren, lokale edge-compute en gastnetwerk.
```

## Voorbeeld

Een Nederlandse voedselproducent met zes fabrieken wil kwaliteitscontrole via hogesnelheidscamera's (AI-beeldherkenning) en de koppeling met verpakkingsmachines moderniseren. De WAN-verbinding per fabriek is 200 Mbps met een 4G/5G-backup, maar beeldverwerking vereist minder dan 20 ms reactietijd en de verpakkingslijn mag bij een internetstoring nooit stoppen.

```text output
Gekozen Edge-architectuur per fabriekslocatie:
- Compute    : 3-node compacte industriële edge-cluster (geen WAN-witness nodig voor quorum)
               inclusief 1 inferentie-GPU per node voor camerabeelden (< 12 ms latency)
- Platform   : Lichtgewicht Kubernetes (K3s) op immutable Linux OS, centraal beheerd via GitOps
- Datastroom :
  * Real-time afkeurbeslissing (OK/NOK) gebeurt 100% lokaal op de edge-cluster
  * Productielogs en afwijkende beelden worden lokaal gebufferd (capaciteit: 7 dagen)
  * Zodra WAN beschikbaar is, synchroniseert de queue gecomprimeerd naar centrale cloud
- Security   : TPM 2.0 disk-encryptie, outbound mTLS-tunnel naar centraal beheer,
               strikte firewall tussen OT-productienetwerk en kantoornetwerk

Resultaat in praktijktest:
- Tijdens geplande 4-uurs WAN-onderbreking draaiden alle 4 verpakkingslijnen zonder
  enige vertraging door; na herstel werd 14 GB aan gebufferde kwaliteitsdata binnen
  18 minuten automatisch en foutloos gesynchroniseerd.
```

## Veelvoorkomende fouten

- **Een 2-node cluster afhankelijk maken van een cloud-witness bij slechte WAN**: als de WAN-verbinding tegelijk met een korte herstart wegvalt, verliest het lokale cluster zijn quorum en gaat de locatie alsnog plat.
- **Cloud-afhankelijke authenticatie of licentieservers vergeten**: als het kassasysteem of de applicatie elk uur een online token of licentiecheck vereist, stopt de locatie alsnog zodra het internet uitvalt.
- **Geen fysieke beveiliging en schijfencryptie toepassen**: een kleine edge-server in een winkelmagazijn of meterkast is veel makkelijker te stelen dan een server in een bewaakt datacenter.
- **Updates tegelijk uitrollen naar alle locaties**: een foutieve configuratie of kernel-update legt dan in een keer alle winkels of fabrieken tegelijk stil; rol altijd gefaseerd uit in ringen (canary -> pilot -> breed).

## Controle achteraf

- Is een volledige WAN-onderbreking van minimaal enkele uren (inclusief herstart van een edge-node zonder internet) succesvol getest?
- Zijn schijfencryptie (TPM 2.0), Secure Boot, uitgeschakelde USB-poorten en een outbound-only beheerverbinding geverifieerd?
- Is de lokale opslagbuffer groot genoeg voor de maximale verwachte offline-duur en wordt de synchronisatie na herstel automatisch begrensd op bandbreedte?
- Is er een gefaseerd update- en rollback-proces (ring-deployment) ingericht zodat een defecte update nooit alle locaties tegelijk raakt?
