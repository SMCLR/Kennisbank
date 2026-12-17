---
id: virt-vsphere-vapp-startvolgorde
title: vSphere vApps: VM's groeperen met een vaste start- en stopvolgorde
category: virtualisatie
subcategory: VMware vSphere
description: Je beheert meerdere samenhangende VM's als één eenheid met een vApp en legt vast in welke volgorde ze starten en stoppen.
kind: concept
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vCenter, PowerCLI]
tags: [vapp, startvolgorde, opstartvolgorde, resource-pool, drs, vmware-tools, ovf, afhankelijkheden]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een applicatie bestaat vaak uit meerdere VM's, bijvoorbeeld een database, een applicatieserver en een webserver. Met een vApp zet je ze in één container, zodat je ze samen aan- en uitzet en de volgorde vastlegt.

## Wat is een vApp?

Een vApp lijkt op een resourcepool, met extra instellingen voor de hele applicatie. Je maakt een vApp aan in een cluster waarop DRS is ingeschakeld, of direct op een losse host.

| Onderdeel | Functie |
|---|---|
| Start order | VM's krijgen een groepsnummer; groep 1 start eerst, dan groep 2, enzovoort |
| Start action | Wacht een aantal seconden of tot VMware Tools draait |
| Stop action | Gast afsluiten, uitschakelen of suspenden per VM |
| Resources | Shares, reserveringen en limieten voor de hele groep |
| OVF-export | De hele applicatie als één OVF-pakket exporteren |

## Opzet

1. Maak een vApp aan in de cluster of op de host.
2. Sleep de VM's in de vApp.
3. Open de vApp-instellingen en zet de database in groep 1, de applicatieserver in groep 2 en de webserver in groep 3.
4. Kies bij de database dat de volgende groep pas start zodra VMware Tools actief is.
5. Stel de stopvolgorde in: de webserver als eerste, de database als laatste.

## Met PowerCLI

```powershell change
New-VApp -Name "Webshop" -Location (Get-Cluster "Prod")
Move-VM -VM (Get-VM "db01","app01","web01") -Destination (Get-VApp "Webshop")
Start-VApp -VApp "Webshop"
Stop-VApp -VApp "Webshop" -Confirm:$false
```

## Aandachtspunten

- De volgorde geldt alleen als je de vApp zelf start of stopt, niet als je een losse VM start.
- Een vApp is geen vervanging voor HA-herstartprioriteit; stel die apart in op de cluster.
- Een VM verplaatsen buiten de vApp haalt de volgorde-instellingen weg.
- Alleen een vApp starten is niet genoeg als de applicatie zelf nog moet opstarten; test dus de eindfunctie.

## Controle achteraf

- Start de vApp en bekijk in de taken of de VM's in de afgesproken volgorde starten.
- Stop de vApp en controleer dat de database als laatste afsluit.
- Controleer in de vApp-instellingen dat elke VM het juiste groepsnummer heeft.

---
id: virt-vsphere-storage-io-control
title: Storage I/O Control (SIOC) in vSphere: opslagcongestie eerlijk verdelen
category: virtualisatie
subcategory: VMware vSphere
description: Storage I/O Control verdeelt de capaciteit van een datastore op basis van shares en limieten zodra de latency te hoog wordt.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vCenter]
tags: [sioc, storage-io-control, shares, iops, latency, datastore, noisy-neighbor, congestie]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een gedeelde datastore kan één drukke VM de andere VM's vertragen (de "luidruchtige buur"). Storage I/O Control (SIOC) grijpt in als de latency boven een drempel komt en verdeelt de I/O-capaciteit dan eerlijk.

## Werking

Elke host meet de latency van de datastore. Blijft de latency onder de drempel, dan doet SIOC niets. Gaat de latency erboven, dan begrenzen de hosts de I/O-wachtrij en krijgt elke virtuele schijf een deel naar verhouding van zijn shares.

| Instelling | Betekenis |
|---|---|
| Congestiedrempel | Latency in milliseconden waarboven SIOC ingrijpt; de standaard is 30 ms |
| Shares per virtuele schijf | Laag, Normaal of Hoog: de verhouding is 500, 1000 en 2000 |
| IOPS-limiet | Maximum aantal IOPS voor een schijf, ook zonder congestie |
| IOPS-reservering | Minimum aantal IOPS dat een schijf behoudt |

## Inschakelen

1. Open de datastore in de vSphere Client en ga naar de configuratie.
2. Schakel Storage I/O Control in.
3. Pas indien nodig de congestiedrempel aan.
4. Stel per VM de shares of limieten in bij de instellingen van de virtuele schijf, of via een opslagbeleid.

## Beperkingen

- De datastore moet door één vCenter Server beheerd worden; delen met een andere vCenter geeft onvoorspelbare verdeling.
- Raw Device Mappings en datastores met meerdere extents worden niet ondersteund.
- Een lagere drempel reageert sneller, maar kan ook onnodig begrenzen op snelle flash-opslag.
- Controleer de licentie: de functie hoort bij een hogere editie.

## Voorbeeld

Een rapportage-VM met 1000 shares en een database-VM met 2000 shares delen een datastore. Bij congestie krijgt de database ongeveer tweederde van de beschikbare I/O.

## Controle achteraf

- Bekijk in de prestatiegrafieken van de datastore de latency voor en na het inschakelen.
- Controleer dat de shares per schijf overeenkomen met de bedoeling.
- Bevestig dat de congestiedrempel past bij het type opslag.

---
id: virt-vsphere-auto-deploy-stateless
title: vSphere Auto Deploy: ESXi-hosts via PXE stateless uitrollen
category: virtualisatie
subcategory: VMware vSphere
description: Auto Deploy start ESXi-hosts zonder lokale installatie via het netwerk op met een image profile en een host profile.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, PowerCLI, DHCP]
tags: [auto-deploy, pxe, stateless, image-profile, host-profile, deploy-rule, tftp, dhcp]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Auto Deploy start een ESXi-host bij elke boot vanaf het netwerk op. Je hoeft geen ESXi te installeren; een nieuwe host voegt zich zelf bij de juiste cluster met de juiste configuratie.

## Onderdelen

| Onderdeel | Taak |
|---|---|
| Auto Deploy-server | Service op vCenter die het ESXi-image aan hosts levert |
| DHCP- en TFTP-server | Geeft de host een IP-adres en het boot-bestand |
| Image profile | Samenstelling van ESXi-versie, drivers en extra VIB's |
| Host profile | Configuratie van netwerk, opslag en beveiliging |
| Deploy rule | Koppelt hosts, bijvoorbeeld op IP-bereik, aan een image profile, host profile en cluster |

## Verloop van een boot

1. De host start via PXE en krijgt van DHCP een adres plus de verwijzing naar de TFTP-server.
2. De host haalt een boot-loader op en vraagt de Auto Deploy-server om een image.
3. De server kijkt in de actieve regelset welke regel bij de host past.
4. De host start het image in het geheugen en voegt zich toe aan vCenter met het host profile.

## Regels in PowerCLI

```powershell change
Add-EsxSoftwareDepot "C:\depot\ESXi-offline-bundle.zip"
$img = Get-EsxImageProfile | Select-Object -First 1
New-DeployRule -Name "Prod-hosts" -Item $img, (Get-Cluster "Prod") -Pattern "ipv4=192.0.2.10-192.0.2.20"
Add-DeployRule -DeployRule "Prod-hosts"
```

## Aandachtspunten

- Bij stateless boot staat ESXi alleen in het geheugen. Na een herstart komt dezelfde configuratie terug via het host profile.
- vCenter en de Auto Deploy-service moeten bij het opstarten bereikbaar zijn. Draai vCenter dus niet uitsluitend op hosts die zelf van Auto Deploy afhangen.
- Zet de regels van tevoren in de actieve regelset; een regel die niet actief is, wordt niet toegepast.
- Er bestaan ook varianten met caching of stateful installatie op lokale schijf.

## Controle achteraf

- Start een testhost en controleer dat die in de verwachte cluster verschijnt.
- Bekijk of het host profile compliant is.
- Herstart de host en bevestig dat de configuratie terugkomt.

---
id: virt-esxi-quick-boot
title: ESXi Quick Boot: sneller herstarten zonder volledige firmware-POST
category: virtualisatie
subcategory: VMware vSphere
description: Quick Boot herstart de ESXi-kernel zonder volledige hardwarereset, zodat patchen minder lang duurt op ondersteunde servers.
kind: concept
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, Lifecycle Manager]
tags: [quick-boot, esxi, patchen, herstart, lifecycle-manager, firmware, post, onderhoud]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Servers hebben na een herstart minuten nodig voor de firmware-controle (POST) en het initialiseren van RAID- en netwerkkaarten. Quick Boot slaat dat over en start alleen de ESXi-software opnieuw. Bij het patchen van een cluster met veel hosts scheelt dat veel tijd.

## Werking

Bij een normale herstart reset de hardware volledig. Met Quick Boot laadt ESXi direct de nieuwe kernel in het geheugen, zonder tussenkomst van de firmware.

| Aspect | Normale herstart | Quick Boot |
|---|---|---|
| Firmware-POST | Ja | Nee |
| Hardware wordt gereset | Ja | Nee |
| Nieuwe firmware wordt actief | Ja | Nee |
| Hardwareondersteuning | Altijd | Alleen ondersteunde platforms en drivers |

## Compatibiliteit controleren

Op een ESXi-host controleer je met een script of de host en de geïnstalleerde drivers geschikt zijn.

```bash safe
/usr/lib/vmware/loadesx/bin/loadESXCheckCompat.py
```

Het script meldt of de host Quick Boot ondersteunt en noemt zo nodig de oorzaak. Controleer daarnaast de lijst van de hardwareleverancier.

## Gebruik bij patchen

1. Schakel Quick Boot in bij de herstelinstellingen van Lifecycle Manager.
2. Zet een host in onderhoudsmodus, of laat Lifecycle Manager dat doen.
3. Pas de patch toe en laat de host herstarten.
4. Is Quick Boot niet mogelijk, dan valt de host terug op een gewone herstart.

## Wanneer niet gebruiken

- Bij firmware-updates van BIOS, RAID-controller of netwerkkaart: die worden pas actief na een volledige herstart.
- Bij hardware of drivers die niet ondersteund worden.
- Bij beveiligingsfuncties zoals Secure Boot of TPM kan het gedrag per versie verschillen; lees de releasenotes.

## Controle achteraf

- Controleer na de patchronde dat de host de nieuwe buildnummer meldt.
- Bekijk de duur van de herstart in de taken en vergelijk die met eerdere rondes.
- Plan voor firmware een aparte volledige herstart.

---
id: virt-vcenter-high-availability-vcha
title: vCenter High Availability (VCHA): actieve, passieve en witness-node
category: virtualisatie
subcategory: VMware vSphere
description: Opbouw, voorwaarden en praktijktest van VCHA, dat uitval van de vCenter Server Appliance opvangt met een passieve node en een witness.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vCenter, VCSA]
tags: [vcha, vcenter, vcsa, failover, witness, hoge-beschikbaarheid, replicatie, vcha-netwerk]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

vCenter is een enkel punt van uitval voor het beheer van je omgeving. VCHA zet drie nodes naast elkaar, zodat een tweede appliance het overneemt als de eerste uitvalt. Draaiende VM's op de hosts merken niets van de uitval; alleen het beheer ligt even stil.

## De drie nodes

| Node | Rol |
|---|---|
| Actief | Draait vCenter, heeft het publieke IP-adres en repliceert gegevens |
| Passief | Ontvangt de replicatie en neemt het publieke IP-adres over bij een failover |
| Witness | Lichte node die beslist wie actief mag zijn, zodat geen split-brain ontstaat |

## Voorwaarden

- Een vCenter Server Appliance; vCenter op Windows kent VCHA niet.
- Een apart VCHA-netwerk, op een eigen poortgroep en met een ander subnet dan het beheernetwerk.
- Bij voorkeur drie verschillende hosts, en liefst ook verschillende datastores.
- Lage latency tussen de nodes; plan ze dicht bij elkaar.
- De actieve node heeft een statisch IP-adres.

## Inrichten

1. Controleer vooraf een recente back-up van vCenter.
2. Open de vCenter-instellingen en kies voor het configureren van vCenter HA.
3. Kies de basisconfiguratie als vSphere de twee extra nodes automatisch mag klonen; kies de geavanceerde configuratie als je zelf de klonen plaatst.
4. Geef de IP-adressen op voor de nodes op het VCHA-netwerk en kies voor elke node host en datastore.
5. Wacht tot de status van de replicatie gezond is.

## Failover testen

Plan een testmoment. Start een handmatige failover vanuit de vCenter HA-instellingen en controleer daarna dat de passieve node actief wordt en vCenter via hetzelfde adres bereikbaar blijft.

## Aandachtspunten

- VCHA beschermt tegen uitval van een appliance of host, niet tegen dataverlies of een beschadigde database; back-ups blijven nodig.
- Voor updates of een herstel zet je VCHA tijdelijk in de onderhoudsmodus of verwijder je de configuratie.
- Verlies van het VCHA-netwerk kan een node uit de groep halen.

## Controle achteraf

- De HA-status toont drie gezonde nodes.
- Een testfailover is geslaagd en teruggezet.
- De back-upplanning is aangepast aan de nieuwe situatie.

---
id: virt-vsphere-kubernetes-service-tanzu
title: vSphere Kubernetes Service (voorheen Tanzu): Kubernetes in vSphere in het kort
category: virtualisatie
subcategory: VMware vSphere
description: Een korte uitleg van Supervisor-clusters en Kubernetes-clusters die vSphere zelf levert en beheert.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, Kubernetes, kubectl]
tags: [vsphere-kubernetes-service, tanzu, supervisor, namespace, kubernetes, kubectl, workload-management]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met vSphere Kubernetes Service kunnen beheerders van vSphere Kubernetes-clusters aanbieden aan ontwikkelaars, op dezelfde hosts, opslag en netwerken als gewone VM's. De naam is in de loop der tijd veranderd (Tanzu Kubernetes Grid Service, later vSphere Kubernetes Service); de namen in de handleidingen verschillen daarom per versie.

## Bouwstenen

| Begrip | Betekenis |
|---|---|
| Supervisor | Kubernetes-controlelaag die in het vSphere-cluster wordt ingeschakeld |
| vSphere Namespace | Afgebakende ruimte met rechten, opslagbeleid en resourcegrenzen voor een team |
| Kubernetes-cluster | Door de Supervisor aangemaakt cluster uit VM's voor de workloads van het team |
| Opslagbeleid | Bepaalt op welke datastores persistente volumes komen |
| Content library | Levert de VM-images voor de Kubernetes-nodes |

## Voorwaarden

- Een cluster met HA en DRS.
- Een netwerkopzet met een load balancer; vSphere ondersteunt hiervoor meer dan één oplossing, afhankelijk van versie en licentie.
- Een opslagbeleid en een content library voor de images.
- De juiste licentie: de functie is niet bij elke editie inbegrepen.

## Werkwijze in grote lijnen

1. Schakel Workload Management in op het cluster en kies netwerk en opslag.
2. Maak een vSphere Namespace aan en geef het team rechten, opslagbeleid en limieten.
3. De ontwikkelaar logt in via de plug-in van kubectl.
4. Het team maakt een Kubernetes-cluster aan met een YAML-bestand en beheert daarna zijn workloads met gewone kubectl-commando's.

```bash safe
kubectl vsphere login --server=<supervisor-adres> --vsphere-username <gebruiker>
kubectl get namespaces
```

## Beperkingen

- De plug-in en de clusterdefinitie verschillen per versie; gebruik de documentatie bij jouw release.
- Het is een extra laag om te beheren; kleine teams zijn soms beter af met een losse distributie.
- Kubernetes-versies van de nodes volgen een eigen releasekalender.

## Controle achteraf

- De Supervisor meldt een gezonde status in vCenter.
- De namespace heeft de afgesproken limieten en rechten.
- Een testcluster start en de ontwikkelaar kan er met kubectl op inloggen.

---
id: virt-vmware-aria-operations-concept
title: VMware Aria Operations: prestaties en capaciteit van vSphere bewaken
category: virtualisatie
subcategory: VMware vSphere
description: Wat Aria Operations (voorheen vRealize Operations) meet, welke dashboards het biedt en hoe het gegevens verzamelt.
kind: concept
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware Aria Operations, vCenter, vSphere]
tags: [aria-operations, vrealize-operations, monitoring, capaciteit, rightsizing, dashboards, alerts, adapter]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met alleen de grafieken in vCenter zie je lastig het grote plaatje. Aria Operations verzamelt gegevens van vSphere, bewaart ze langer, ontdekt afwijkingen en voorspelt wanneer capaciteit opraakt. De naam is eerder vRealize Operations; nieuwere releases gebruiken weer een andere naam.

## Hoe het gegevens verzamelt

Aria Operations draait als virtuele appliance. Met een vCenter-adapter haalt het metrics en eigenschappen van hosts, VM's, datastores en netwerken op via de vCenter-API, standaard met een vast interval van enkele minuten. Voor andere systemen gebruik je extra adapters of management packs. Bij grotere of externe omgevingen plaats je een collector of cloud proxy dichter bij de bron.

## Wat het toont

| Onderdeel | Doel |
|---|---|
| Badges | Samenvattende scores voor gezondheid, risico en efficiëntie |
| Waarschuwingen | Gebaseerd op symptomen, met aanbevolen acties |
| Capaciteit | Resterende tijd of ruimte voor CPU, geheugen en opslag |
| Rightsizing | VM's die veel te groot of te klein zijn ingesteld |
| Reclaimable capacity | Capaciteit van uitgeschakelde VM's, oude snapshots en inactieve VM's |
| Dashboards en rapporten | Standaardweergaven en eigen weergaven voor beheer en management |

## Zo gebruik je het in de praktijk

1. Koppel de vCenter-adapter met een account met leesrechten.
2. Wacht enkele dagen zodat het normaalgedrag wordt geleerd.
3. Stel een beleid in met de drempels die bij jouw organisatie passen.
4. Controleer wekelijks het dashboard voor capaciteit en reclaimable ruimte.
5. Verklein overgedimensioneerde VM's en ruim op wat niet meer nodig is.

## Aandachtspunten

- Gebruik een apart serviceaccount; geef niet meer rechten dan lezen, tenzij je acties wilt automatiseren.
- Sizing van de appliance hangt af van het aantal objecten en metrics; volg de sizingrichtlijn.
- Rightsizing-adviezen zijn aanbevelingen: controleer ze met de applicatiebeheerder.
- De gegevens zijn zo goed als de bewaartermijn en het interval.

## Controle achteraf

- De vCenter-adapter staat op gezond en verzamelt gegevens.
- Het capaciteitsdashboard toont voor elk cluster een verwachte resterende tijd.
- Er is een vaste afspraak voor het opvolgen van waarschuwingen.

---
id: virt-vsphere-cross-vcenter-vmotion
title: VM's verplaatsen tussen vCenters met Advanced Cross vCenter vMotion
category: virtualisatie
subcategory: VMware vSphere
description: Eisen en stappen om VM's live of uitgeschakeld te migreren naar een ander, niet-gekoppeld vCenter.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vMotion, vCenter]
tags: [vmotion, cross-vcenter, migratie, advanced-cross-vcenter-vmotion, import, export, vcenter]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moet een VM naar een andere vCenter, bijvoorbeeld bij een nieuwe omgeving of een fusie. Met Advanced Cross vCenter vMotion verplaats je VM's tussen vCenters die niet in dezelfde SSO-domein of Enhanced Linked Mode hoeven te staan.

## Voorwaarden

| Eis | Toelichting |
|---|---|
| Versies | Beide vCenters moeten de functie ondersteunen; kijk naar de compatibiliteit in de documentatie |
| Netwerk | De hosts van beide kanten moeten elkaar bereiken via het vMotion-netwerk |
| Bandbreedte | Houd rekening met een minimum per gelijktijdige vMotion; de documentatie noemt de waarde |
| Tijd | Beide vCenters en hosts hebben dezelfde tijdbron |
| Vertrouwen | De doel-vCenter vraagt om bevestiging van het certificaat |
| VM-hardware | De hardwareversie moet op de doelhost ondersteund zijn |
| Doelnetwerk | Poortgroep en datastore zijn vooraf gekozen |

## Stappen

1. Controleer dat de VM geen onderdelen heeft die niet meekunnen, zoals een gekoppelde ISO of een lokale apparaat-passthrough.
2. Kies bij de VM in de bron-vCenter de optie voor migreren en kies de export naar een andere vCenter Server.
3. Voer het adres en de inloggegevens van de doel-vCenter in, en bevestig het certificaat nadat je de vingerafdruk hebt vergeleken.
4. Kies het doelcluster of de doelhost, de datastore en het netwerk.
5. Kies live migratie of, bij een uitgeschakelde VM, een koude migratie.
6. Controleer de samenvatting en start de taak.

## Aandachtspunten

- Wijzigingen in de inventaris, zoals tags, rechten, DRS-regels en HA-instellingen, gaan niet altijd mee; leg ze van tevoren vast.
- Back-up- en monitoringtools kennen de VM na de verhuizing onder een nieuw object.
- Verplaats eerst één testmachine.
- Een VM met gedeelde schijven of vTPM vraagt extra aandacht.

## Controle achteraf

- De VM staat in de doel-vCenter, is ingeschakeld en bereikbaar.
- De applicatie reageert en het netwerk klopt.
- De VM is uit de bron-vCenter verdwenen.
- Back-up en monitoring zijn aangepast.

---
id: virt-vsphere-latency-sensitivity
title: Latency Sensitivity in vSphere: VM's afstemmen voor realtime- en spraakverkeer
category: virtualisatie
subcategory: VMware vSphere
description: Wat de instelling Latency Sensitivity High doet met CPU en geheugen en welke reserveringen nodig zijn.
kind: reference
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, VMXNET3]
tags: [latency-sensitivity, realtime, voip, cpu-reservering, geheugenreservering, jitter, vmxnet3, tuning]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Spraak, video, handel en meetapparatuur hebben weinig jitter nodig. Met de instelling Latency Sensitivity vraag je ESXi om zo min mogelijk vertraging toe te voegen. Het gaat om voorspelbaarheid, niet om meer snelheid.

## Wat de instelling doet

Latency Sensitivity staat standaard op Normal en kent ook Low, Medium en High. Bij High:

- krijgen de vCPU's exclusieve toegang tot fysieke cores, zodat ze niet gedeeld worden met andere VM's;
- wordt het geheugen vooraf gereserveerd en niet gedeeld of gecomprimeerd;
- worden stappen in de virtualisatielaag weggelaten die vertraging kunnen veroorzaken;
- wordt het gebruik van een snelle netwerkadapter zoals VMXNET3 aanbevolen.

## Voorwaarden

| Eis | Waarom |
|---|---|
| Volledige CPU-reservering | Anders kunnen geen exclusieve cores worden toegewezen |
| Volledige geheugenreservering | Voorkomt swappen en ballooning |
| VMXNET3 als netwerkadapter | Lage overhead voor netwerkverkeer |
| Voldoende vrije cores op de host | Elke vCPU neemt een eigen core in beslag |

## Instellen

1. Zet de VM uit.
2. Reserveer al het geheugen in de VM-instellingen.
3. Reserveer de CPU: het aantal vCPU's maal de kloksnelheid van de host in MHz.
4. Zet bij de geavanceerde VM-opties Latency Sensitivity op High.
5. Start de VM en controleer dat die goed opstart.

## Beperkingen

- Minder consolidatie: de gereserveerde cores zijn niet meer te delen.
- HA en DRS moeten genoeg vrije capaciteit hebben om zulke VM's te herstarten of te verplaatsen.
- Maak er niet voor alle VM's gebruik van; alleen voor de VM's die het nodig hebben.
- Meet voor en na met een tool van de applicatie. Zonder winst haal je de instelling weg.

## Controle achteraf

- De VM start met de gevraagde reserveringen.
- De jitter in de applicatie is lager dan voor de aanpassing.
- De rest van het cluster houdt voldoende ruimte.

---
id: virt-vsphere-dpm-energiebeheer
title: vSphere Distributed Power Management (DPM): hosts automatisch uitschakelen bij lage belasting
category: virtualisatie
subcategory: VMware vSphere
description: Werking van DPM samen met DRS, de manieren om hosts weer te starten (IPMI, iLO, Wake-on-LAN) en de risico's ervan.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, DRS, IPMI]
tags: [dpm, drs, energiebesparing, standby, wake-on-lan, ipmi, ilo, stroomverbruik]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In kantooruren draait een cluster op volle toeren, maar 's nachts blijft er veel capaciteit ongebruikt. DPM zet in rustige uren hosts in standby, zodat je stroom en koeling bespaart, en start ze weer als de vraag toeneemt.

## Werking

DPM maakt deel uit van DRS. DRS verplaatst VM's weg van een weinig belaste host; daarna zet DPM die host in standby. Neemt de belasting toe, of dreigt een HA-grens overschreden te worden, dan wekt DPM een host. Voor het wekken zijn drie methoden mogelijk.

| Methode | Opmerking |
|---|---|
| IPMI | Via de BMC van de server, met IP-adres, MAC-adres en inloggegevens per host |
| iLO | Vergelijkbaar met IPMI, voor servers van HPE |
| Wake-on-LAN | Pakket naar de netwerkkaart; de kaart en de switch moeten dit ondersteunen |

## Inrichten

1. Schakel DRS in op het cluster.
2. Stel per host de wake-methode in, met de gegevens van de BMC als je IPMI of iLO gebruikt.
3. Test per host of hij uit standby terugkomt, vóór je DPM inschakelt.
4. Schakel DPM in en kies het automatiseringsniveau: uit, handmatig of automatisch.
5. Kies de drempel: een conservatieve instelling zet minder hosts uit.

## Risico's

- Vertraging: een host heeft enkele minuten nodig om wakker te worden, dus een plotselinge piek duurt langer dan met alle hosts aan.
- Als de wake-methode mislukt, ontbreekt capaciteit op een kritiek moment.
- Veel uit- en inschakelen belast hardware; sommige leveranciers raden dat af.
- HA-capaciteit moet blijven kloppen; hosts in standby tellen niet mee.
- Controleer of DPM is toegestaan bij gebruik van bijvoorbeeld vSAN of bij bepaalde licenties.

## Beter alternatief

Voor omgevingen met strakke eisen aan beschikbaarheid is een handmatig niveau veiliger: DPM adviseert, en jij beslist.

## Controle achteraf

- Elke host is getest op wakker worden.
- Het automatiseringsniveau en de drempel zijn vastgelegd.
- Na een nacht is te zien dat hosts in standby gingen en 's ochtends terug zijn.
