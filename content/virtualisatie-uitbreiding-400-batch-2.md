---
id: hyperv-storage-qos-beheer
title: Hyper-V Storage QoS plannen en monitoren
category: virtualisatie
subcategory: Hyper-V
description: Gebruik opslagbeleid en metingen om concurrerende VM-schijfbelasting beheersbaar te houden.
kind: procedure
difficulty: gevorderd
tags: [hyper-v, storage, qos, iops]
related: [hyperv-vhdx-beheer-powershell, vsphere-performance-troubleshooting-esxtop]
status: official
source: Microsoft Learn - Storage Quality of Service | https://learn.microsoft.com/en-us/windows-server/storage/storage-qos/storage-qos-overview | official | 2026-12-01
---

Storage Quality of Service (QoS) kan in ondersteunde Hyper-V-opslagomgevingen prestaties voor virtuele schijven begrenzen of als minimumdoel bewaken. Behandel een policy als een beheersmaatregel op gedeelde opslag; een IOPS-limiet maakt een trage fysieke storage-array niet sneller.

## Inrichten en beoordelen

1. Identificeer het cluster- en opslagmodel, de VHD/VHDX-bestanden en de VM-eigenaren. Bevestig eerst of de betreffende storage QoS ondersteunt en waar policies worden beheerd.
2. Verzamel representatieve basismetingen: IOPS, throughput, latency, piekperioden en workloadvensters. Stem doelwaarden af met applicatie-eigenaren; tel niet alleen gemiddelden.
3. Kies een policy die bij het doel past: begrenzing voorkomt dat een workload andere tenants verdringt; een minimumdoel signaleert wanneer een workload onvoldoende service krijgt. Controleer of gedeelde policies de I/O voor aangesloten disks aggregeren.
4. Pas een policy eerst toe op een beperkte, representatieve workload via ondersteunde beheerhulpmiddelen. Documenteer het effect en de terugrolstap.
5. Monitor flows en volume-/clusterstatus tijdens piekbelasting. Onderzoek bij overschrijding ook fysieke storage, multipathing en hostbelasting.
6. Evalueer meldingen, fairness en applicatieresultaat. Pas waarden gecontroleerd aan en herhaal de meting.

> [!LET OP] Beschikbare functies, scope en cmdlets verschillen per Windows Server- en storageversie. Raadpleeg de documentatie van de ingezette release en voer geen generieke IOPS-waarden blind in.

***

---
id: hyperv-dda-apparaat-toewijzen
title: Hyper-V Discrete Device Assignment voorbereiden
category: virtualisatie
subcategory: Hyper-V
description: Beoordeel hardware, beveiliging en VM-beperkingen voordat een PCIe-apparaat rechtstreeks aan een VM wordt toegewezen.
kind: procedure
difficulty: gevorderd
tags: [hyper-v, dda, pcie, gpu]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches]
status: official
source: Microsoft Learn - Deploy devices by using Discrete Device Assignment | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/plan/plan-for-deploying-devices-using-discrete-device-assignment | official | 2026-12-01
source: Microsoft Learn - Deploy graphics devices by using DDA | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/deploying-graphics-devices-using-dda | official | 2026-12-01
---

Discrete Device Assignment (DDA) geeft een VM rechtstreeks toegang tot een volledig PCIe-apparaat. Het is geen algemene versnelling die zonder platformvalidatie kan worden ingeschakeld: hardwarecompatibiliteit, PCIe-isolatie, MMIO-ruimte en beveiligingsimpact bepalen of inzet verantwoord is.

## Voorbereiding

1. Leg workload, apparaatmodel, hostmodel, firmware, VM-generatie en gastbesturingssysteem vast. Controleer expliciet de Microsoft- en hardwareleveranciersmatrix.
2. Controleer of het systeem de vereiste PCIe-isolatie en native control ondersteunt. Gebruik de officiële machine profile-tool op de host om mogelijke apparaten en MMIO-behoefte te beoordelen.
3. Beoordeel de beperking voor de workload: een toegewezen apparaat kan VM-save/restore, live migration, Dynamic Memory of opname in een HA-cluster uitsluiten. Valideer de actuele platformdocumentatie.
4. Beoordeel vertrouwen en toegang. De gast krijgt apparaatfunctionaliteit; firmware-updates of fouten in de gast kunnen stabiliteit beïnvloeden. Wijs DDA alleen toe aan vertrouwde workloads en volg de beveiligingsreview.
5. Plan onderhoudsvenster en rollback: stop de VM, verwijder de apparaatkoppeling met de ondersteunde methode en herstel apparaatbeschikbaarheid aan de host.
6. Test na toewijzing de driver in de gast, workload, herstartgedrag en herstelprocedure. Documenteer resterende beperkingen.

> [!WAARSCHUWING] Gebruik geen `-Force` om hardware- of beveiligingscontroles te omzeilen in productie. Microsoft waarschuwt dat DDA de beveiligingsgrens tussen gast en toegewezen apparaat verandert.

***

---
id: hyperv-shielded-vm-sleutelbeheer
title: Hyper-V Shielded VM en herstelmateriaal beheren
category: virtualisatie
subcategory: Hyper-V
description: Beheer vertrouwensniveau, guardian-relaties en herstelmateriaal voor Shielded VM's.
kind: procedure
difficulty: gevorderd
tags: [hyper-v, shielded-vm, hgs, sleutelbeheer]
related: [hyperv-gen2-secureboot-vtpm, hyperv-replica-live-migration-cluster]
status: official
source: Microsoft Learn - Guarded Fabric and Shielded VM Planning Guide for Tenants | https://learn.microsoft.com/en-us/windows-server/security/guarded-fabric-shielded-vm/guarded-fabric-shielded-vm-planning-for-tenants | official | 2026-12-01
source: Microsoft Learn - Generation 2 Virtual Machine Security Features | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/generation-2-virtual-machine-security-features | official | 2026-12-01
---

Een Shielded VM is bedoeld om VM-data en beheer te beschermen tegen ongewenste toegang vanuit de virtualisatiefabric. Dit legt extra verantwoordelijkheid bij de VM-eigenaar: verlies van shielding-data of eigenaarssleutels kan herstel onmogelijk maken. Maak onderscheid tussen een Shielded VM en een encryption-supported VM; het vertrouwensmodel en de beheerrechten verschillen.

## Beheerproces

1. Bepaal de dreiging en het gewenste beschermingsniveau. Leg vast of fabricbeheerders vertrouwd zijn en welke beheerkanalen de workload nodig heeft.
2. Beheer shielding-data, eigenaarssleutels, guardians en templatevertrouwen als beveiligingsmateriaal: beperkte toegang, versleutelde opslag, gescheiden beheerdersrollen en periodieke herstelcontrole.
3. Registreer welke fabrics/guardians een VM mogen starten en hoe wijziging of vervanging van een host wordt geautoriseerd.
4. Test een migratie naar een geautoriseerde host en controleer dat HGS-attestation en key release slagen. Veronderstel niet dat een lokaal aangemaakte Shielded VM automatisch op andere hosts start.
5. Oefen herstel met een representatieve VM volgens het ondersteunde proces, inclusief toegang tot eigenaarssleutel en shielding-data. Gebruik geen productiesleutel in een testomgeving.
6. Herzie rollen, toegestane guardians en herstelbewijzen na fabricwijziging en sleutelrotatie.

> [!WAARSCHUWING] Sla eigenaarssleutels niet uitsluitend op in dezelfde fabric die ze moeten herstellen. Beveilig ze volgens het organisatiebrede sleutelbeheer- en continuïteitsbeleid.

***

---
id: vsphere-ha-admission-control-capaciteit
title: vSphere HA Admission Control en failovercapaciteit beoordelen
category: virtualisatie
subcategory: vSphere
description: Controleer of een vSphere-cluster voldoende gereserveerde capaciteit heeft om afgesproken hostuitval op te vangen.
kind: procedure
difficulty: gevorderd
tags: [vsphere, ha, admission-control, capaciteit]
related: [vsphere-concepten-esxi-vcenter, high-availability-beschikbaarheid-sla-rekenen]
status: official
source: Broadcom TechDocs - vSphere HA Admission Control | https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-availability/creating-and-using-vsphere-ha-clusters/vsphere-ha-admission-control.html | official | 2026-12-01
---

Admission Control bepaalt of een vSphere HA-cluster nieuwe workloads kan toelaten zonder de ingestelde failovercapaciteit te ondermijnen. Een cluster kan op dit moment genoeg vrije resources tonen en toch niet aan de gewenste hostuitvalgarantie voldoen.

## Beoordelingsprocedure

1. Leg de beschikbaarheidseis vast: hoeveel hostuitval moet het cluster kunnen opvangen en welke VM's zijn bedrijfskritiek?
2. Controleer in vCenter de ingestelde HA Admission Control-policy, clusterresources, toegestane failovers en eventuele expliciete VM-reserveringen.
3. Vergelijk gereserveerde CPU- en geheugencapaciteit met realistische piekbelasting. Controleer ook datastore, netwerk, licentie- en applicatieafhankelijkheden; Admission Control garandeert niet dat al die onderdelen beschikbaar blijven.
4. Beoordeel wat er gebeurt wanneer een host gepland wordt onderhouden of onverwacht uitvalt. Controleer waarschuwingen voor onvoldoende failoverresources en mogelijke plaatsingsbeperkingen.
5. Wijzig de policy alleen na impactanalyse, akkoord van service-eigenaren en een herstelplan. Een soepelere toelating kan de overeengekomen failovercapaciteit verminderen.
6. Verifieer na een wijziging de HA-status, waarschuwingen, resourceverdeling en geplande failoveroefening.

> [!LET OP] Namen en details van Admission Control-methoden variëren per vSphere-release. Volg de productdocumentatie voor de daadwerkelijk gebruikte versie en leg de capaciteitsaanname vast.

***

---
id: vsphere-drs-affinity-regels-beheer
title: vSphere DRS-affinityregels veilig ontwerpen en controleren
category: virtualisatie
subcategory: vSphere
description: Gebruik VM- en hostaffinityregels zonder DRS, HA of clusterbalans onbedoeld te beperken.
kind: procedure
difficulty: gevorderd
tags: [vsphere, drs, affinity, plaatsing]
related: [vsphere-concepten-esxi-vcenter, vsphere-performance-troubleshooting-esxtop]
status: official
source: Broadcom Developer - vSphere API Cluster Rule Information | https://developer.broadcom.com/xapis/vsphere-web-services-api/latest/vim.cluster.RuleInfo.html | official | 2026-12-01
---

DRS-regels sturen VM-plaatsing. Affinity kan VM's samen plaatsen; anti-affinity kan ze scheiden. VM-hostregels kunnen workloads aan een hostgroep koppelen. Te veel of te strikte regels fragmenteren capaciteit en kunnen DRS, HA of onderhoudsacties hinderen.

## Ontwerp- en controlepad

1. Beschrijf het concrete doel: lage communicatievertraging, spreiding van redundante componenten, licentiegrens of hardwareafhankelijkheid. Leg vast welke uitvalssituatie de regel moet doorstaan.
2. Kies een regeltype en strengheid die bij het doel passen. Maak onderscheid tussen een harde “must”-voorwaarde en een voorkeur die het platform onder omstandigheden mag negeren.
3. Controleer groepslidmaatschap, overlappende regels, hostcapaciteit en onderhoudsscenario's. Denk ook na over HA-herstart na hostuitval.
4. Lees clusterlogs en DRS-aanbevelingen na toevoegen of wijzigen. Controleer of VM's daadwerkelijk geplaatst zijn zoals bedoeld en of de regel geen capaciteit blokkeert.
5. Test een gepland onderhoudsscenario of gesimuleerde plaatsingsbeslissing buiten productie. Leg vast wanneer de regel tijdelijk mag worden versoepeld en wie dat goedkeurt.
6. Controleer regels periodiek en verwijder verouderde uitzonderingen na applicatie- of clusterwijzigingen.

> [!WAARSCHUWING] Een anti-affinityregel op VM-niveau vervangt geen architectuur voor foutdomeinen. Controleer dat gescheiden hosts ook niet afhankelijk zijn van dezelfde voeding, rack, storage of netwerkcomponent.

***

---
id: vcenter-filebackup-herstelprocedure
title: vCenter Server Appliance-bestandsback-up en herstel voorbereiden
category: virtualisatie
subcategory: vSphere
description: Richt een controleerbare file-based back-up en hersteltest voor de vCenter Server Appliance in.
kind: procedure
difficulty: gevorderd
tags: [vcenter, backup, herstel, vcsa]
related: [backup-herstelprocedure, vsphere-concepten-esxi-vcenter]
status: official
source: Broadcom KB - Overview of Backup and Restore Options in vCenter Server | https://knowledge.broadcom.com/external/article?articleNumber=318731 | official | 2026-12-01
---

vCenter-beheerdata is essentieel voor centrale inventarisatie en beheer. De VCSA biedt een ondersteunde file-based backup/restore-workflow. Een succesvolle back-uptaak is pas bruikbaar als doelopslag, retentie, toegangsbeveiliging en herstelprocedure ook zijn getest.

## Inrichten en valideren

1. Kies een afzonderlijke back-upbestemming die beschikbaar blijft bij uitval van vCenter en leg netwerkpad, account, encryptie en retentie vast.
2. Gebruik voor file-based backup de VAMI-interface op poort 5480 volgens de documentatie van de geïnstalleerde versie. Gebruik een beveiligd overdrachtsprotocol en valideer certificaten/hostidentiteit.
3. Bewaak jobstatus, vrije ruimte op de bestemming en retentie. Zorg dat meldingen ook aankomen als vCenter zelf niet beschikbaar is.
4. Registreer exacte VCSA-versie/build, FQDN, netwerkgegevens, SSO-domein, backupcataloguslocatie en afhankelijkheden die nodig zijn voor herstel.
5. Oefen herstel in een afgeschermde omgeving of volgens changeproces. Volg de ondersteunde restore-workflow; herstel geen VCSA-backup over de draaiende productieomgeving als test.
6. Controleer na herstel services, inventaris, authenticatie, hosts, certificaten en monitoring. Bewaar resultaat en duur als herstelbewijs.

> [!LET OP] vCenter-configuratieback-up is geen VM- of datastoreback-up. Bescherm de gastworkloads met een daarvoor geschikte back-upoplossing en verwar OVF-export niet met reguliere VM-back-up.

***

---
id: vsphere-key-provider-continuiteit
title: vSphere Key Provider-continuïteit en VM-encryptie borgen
category: virtualisatie
subcategory: vSphere
description: Beheer toegang tot versleutelde VM's door key-provider-back-up, herstel en eigenaarschap vooraf te valideren.
kind: procedure
difficulty: gevorderd
tags: [vsphere, encryptie, key-provider, herstel]
related: [vsphere-concepten-esxi-vcenter, hyperv-gen2-secureboot-vtpm]
status: official
source: Broadcom KB - vSphere Virtual Machine Encryption prerequisites | https://knowledge.broadcom.com/external/article?legacyId=2147566 | official | 2026-12-01
source: VMware - vSphere Native Key Provider Questions & Answers | https://www.vmware.com/docs/vsphere-native-key-provider-nkp-questions-answers | official | 2026-12-01
---

VM-encryptie beschermt data alleen zolang de benodigde sleutel beschikbaar blijft voor geautoriseerde workloads. Het verwijderen of kwijtraken van een key provider kan herstel of starten van versleutelde VM's verhinderen. Behandel key-provider-back-up als kritieke continuïteitsdata, niet als optionele configuratie-export.

## Beheermaatregelen

1. Inventariseer versleutelde VM's, vTPM-afhankelijkheden, providers, key IDs en de verantwoordelijke beheerders. Leg vast welke workloads van elk provider afhangen.
2. Controleer dat de provider actief is en compatibel met de gebruikte vCenter-/ESXi-omgeving. Maak een beveiligde back-up volgens de providerdocumentatie en beperk toegang tot recovery-rollen.
3. Bewaar back-up buiten het vCenter-domein dat ermee beschermd wordt. Registreer locatie, beheerder, toegangsprocedure en periodieke controledatum; bescherm exportbestanden met passende encryptie.
4. Test herstel van providerconfiguratie of sleutelbeschikbaarheid volgens het ondersteunde proces in een niet-productieomgeving.
5. Plan providerrotatie en VM-rekeying als afzonderlijke changes met actuele back-up, impactanalyse en controle van actieve en offline VM's.
6. Verifieer na herstel of wijziging dat de key provider beschikbaar blijft en een representatieve versleutelde VM kan starten.

> [!WAARSCHUWING] Verwijder of reset een key provider niet om een foutmelding te herstellen. Stel eerst vast welke VM's en virtuele TPM's ervan afhankelijk zijn en volg de officiële recovery-instructies.

***

---
id: libvirt-storage-pools-volumes-beheer
title: libvirt-storagepools en volumes gecontroleerd beheren
category: virtualisatie
subcategory: KVM en libvirt
description: Begrijp pool, volume en VM-diskrelaties voordat je opslagcapaciteit of virtuele disks wijzigt.
kind: procedure
difficulty: gemiddeld
tags: [libvirt, kvm, storage, volumes]
related: [kvm-libvirt-virsh-basis, iscsi-nas-san-concepten]
status: official
source: libvirt Documentation - Storage Management | https://libvirt.org/storage.html | official | 2026-12-01
---

libvirt-storagepools bieden een beheerde manier om opslaglocaties te inventariseren en volumes te presenteren aan VM's. Een pool activeren of verwijderen is niet hetzelfde als een disk aanmaken of verwijderen. Controleer altijd de relatie tussen volume, domeinconfiguratie en daadwerkelijke data.

## Veilig beheerproces

1. Inventariseer pooltype, bron, doelpad, mountstatus, vrije ruimte en VM's die volumes gebruiken. Controleer of een externe NFS-, iSCSI- of andere storagebron gezond is.
2. Bekijk pool- en volume-informatie met de inspectiecommando's van `virsh` voordat je iets wijzigt. Vergelijk volume-pad en diskbron in de domeinconfiguratie.
3. Plan capaciteit op basis van provisioned en werkelijk gebruikt volume. Thin provisioning kan schijnbaar vrije capaciteit tonen terwijl fysieke storage volloopt.
4. Maak of vergroot volumes alleen volgens storageformat- en poolondersteuning. Controleer de guest-partitie en filesystem afzonderlijk: hostvolume vergroten maakt de gastfilesystem niet automatisch groter.
5. Verwijder nooit een volume uitsluitend omdat de bijbehorende VM uit lijkt te staan. Controleer snapshots, clones, backupketens en gedeelde verwijzingen.
6. Na wijziging: controleer poolstatus, VM-diskbron, gastzichtbaarheid en beschikbare capaciteit. Documenteer eigenaar en herstelroute.

> [!WAARSCHUWING] Verwijderen van een actief of nog gekoppeld volume kan gegevensverlies veroorzaken. Voer destructieve storageacties alleen uit na bevestigde eigenaar, back-up en changegoedkeuring.

***

---
id: libvirt-cpu-numa-afstemming
title: libvirt CPU-topologie en NUMA-afstemming beoordelen
category: virtualisatie
subcategory: KVM en libvirt
description: Beoordeel vCPU-topologie, hostplaatsing en NUMA voordat CPU-pinning of grote VM-configuraties worden aangepast.
kind: troubleshooting
difficulty: gevorderd
tags: [libvirt, kvm, cpu, numa]
related: [kvm-libvirt-virsh-basis, vsphere-performance-troubleshooting-esxtop]
status: official
source: libvirt Documentation - Domain XML CPU model and topology | https://libvirt.org/formatdomain.html#cpu-model-and-topology | official | 2026-12-01
---

Meer vCPU's garanderen geen hogere prestaties. Een VM kan vertragen door oversubscribed host-CPU, ongunstige NUMA-plaatsing, te strikte pinning of een CPU-model dat niet bij de migratie-eisen past. Meet eerst voordat je de domeinconfiguratie verandert.

## Diagnose

1. Noteer VM-vCPU-topologie, workload, hostbelasting en prestatieperiode. Vergelijk VM-vraag met de fysieke socket-/NUMA-indeling en andere concurrerende VM's.
2. Controleer vanuit hostmonitoring CPU-runqueue/steal, schedulingwachttijd en NUMA-geheugenplaatsing. Gebruik dezelfde meetperiode als de applicatieklacht.
3. Inspecteer de libvirt domain XML op vCPU-aantal, sockets/cores/threads, CPU-model, emulatorpin/vcpupin en NUMA-cellconfiguratie. Pinning kan migratieflexibiliteit en scheduling beperken.
4. Valideer CPU-modelcompatibiliteit tussen migratiehosts. Gebruik alleen een gemeenschappelijk ondersteund model wanneer live migration tussen heterogene hosts vereist is.
5. Test één wijziging in onderhoudsvenster. Verander niet tegelijk vCPU-aantal, pinning en guest-topologie; anders is effect niet te isoleren.
6. Vergelijk na wijziging host- en gastmetingen, latency en migratiegedrag. Herstel de vorige XML/configuratie als de workload verslechtert.

> [!LET OP] NUMA- en pinninginstellingen hangen af van hosthardware, kernel, QEMU/libvirt-versies en workload. Volg de documentatie van de ingezette stack en leg een meetbare reden vast voor iedere vaste binding.

***

---
id: libvirt-snapshot-consistentie-beheer
title: libvirt VM-snapshots en consistentiegrenzen beheren
category: virtualisatie
subcategory: KVM en libvirt
description: Beoordeel snapshottype, guest-consistentie en back-updoel voor je een libvirt snapshot gebruikt.
kind: concept
difficulty: gevorderd
tags: [libvirt, snapshot, qemu, backup]
related: [kvm-libvirt-virsh-basis, backup-herstelprocedure, vmware-snapshots-clones-ovftool]
status: official
source: libvirt Documentation - Domain XML snapshots | https://libvirt.org/formatsnapshot.html | official | 2026-12-01
source: libvirt Documentation - Full disk backup | https://libvirt.org/kbase/live_full_disk_backup.html | official | 2026-12-01
---

Een VM-snapshot legt op een bepaald moment disk- en mogelijk geheugen-/configuratiestatus vast, afhankelijk van methode en storage. Een snapshot is geen vervanging voor een onafhankelijke back-up: hij kan afhankelijk blijven van de basisimage en dezelfde storagefout ondervinden.

## Voor een snapshot

1. Bepaal het doel: korte rollback vóór wijziging, crash-consistent herstelpunt of applicatie-consistente back-up. Kies een methode die dat doel expliciet ondersteunt.
2. Inventariseer alle disks, backing chains, snapshots en VM-status. Controleer vrije ruimte en groeirisico van overlays.
3. Beoordeel guest-consistentie: een snapshot zonder guest quiesce kan vergelijkbaar zijn met plotselinge stroomuitval. Dat is niet automatisch veilig voor databases of transactionele workloads.
4. Leg naam, tijd, eigenaar, wijziging en vervaldatum vast. Definieer vooraf hoe de snapshot wordt teruggezet of samengevoegd.
5. Monitor overlaygroei en disk latency zolang snapshots bestaan. Houd snapshots kortlevend en verwijder ze via ondersteunde libvirt/QEMU-procedures.
6. Test een restore van de aparte back-up. Verifieer applicatieconsistentie en houd de basisimage/backing chain beschikbaar zolang afhankelijkheden bestaan.

> [!WAARSCHUWING] Verwijder of verplaats nooit handmatig backing files uit een snapshotketen. Een onderbroken keten kan de VM-disk onleesbaar maken.

***

---
id: openstack-nova-projectquota-diagnose
title: OpenStack Nova-projectquota en plaatsingsfout diagnosticeren
category: virtualisatie
subcategory: OpenStack
description: Onderscheid quota-uitputting van scheduler- of compute-capaciteitsproblemen bij het starten van Nova-instances.
kind: troubleshooting
difficulty: gemiddeld
tags: [openstack, nova, quota, scheduling]
related: [capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen]
status: official
source: OpenStack Nova Documentation - Quotas | https://docs.openstack.org/nova/latest/user/quotas.html | official | 2026-12-01
---

Een geweigerde instance-aanvraag kan door projectquota, ongeschikte flavor, placement/schedulerfilters, compute-capaciteit of policy komen. Verhoog een limiet niet voordat duidelijk is welk resourceverbruik is bereikt en of het platform de aanvraag inhoudelijk kan plaatsen.

## Triage

1. Noteer project, instance-aanvraag, flavor, foutmelding/request-ID en tijd. Vraag de tenant niet om credentials of tokens in een ticket te plaatsen.
2. Controleer toegewezen en gebruikte quota voor instances, vCPU, RAM en eventuele relevante resources via de OpenStack-client en de toegestane projectscope.
3. Vergelijk de aanvraag met de flavor, image-eisen, hostaggregates/availability zone en eventuele schedulerextra-specs.
4. Als quota niet vol is, laat beheerlogs de schedulerbeslissing volgen. Controleer compute-resourcebeschikbaarheid, placement inventory, filters, traits en service health.
5. Als quota wel vol is, controleer oude/ongebruikte resources met de projecteigenaar en overeengekomen retentie. Vraag een goedgekeurde verhoging aan op basis van capaciteitsplanning.
6. Herhaal de aanvraag na goedgekeurde correctie en bevestig dat instance in BUILD naar ACTIVE gaat en op het bedoelde netwerk/storage landt.

> [!LET OP] Nova-quota en netwerk-/block-storagequota kunnen door afzonderlijke OpenStack-services worden beheerd. Controleer de foutbron voordat je een quota in een ander project of service wijzigt.

***

---
id: openstack-server-groups-affinity
title: OpenStack server groups voor spreiding en plaatsing gebruiken
category: virtualisatie
subcategory: OpenStack
description: Gebruik Nova server groups om instanceplaatsing te sturen en toets de beperkingen van de gekozen policy.
kind: procedure
difficulty: gemiddeld
tags: [openstack, nova, affinity, foutdomein]
related: [vsphere-drs-affinity-regels-beheer, ha-dr-p2v-v2v-concept]
status: official
source: OpenStack Nova Documentation - Server Groups | https://docs.openstack.org/nova/latest/user/server-groups.html | official | 2026-12-01
---

Nova server groups geven aan hoe instances ten opzichte van elkaar geplaatst moeten worden. `affinity` vraagt dezelfde compute-host; `anti-affinity` vraagt spreiding over hosts. Dit zijn schedulingregels en vormen op zichzelf geen volledige HA-oplossing of garantie dat hosts verschillende racks, voedingen of storagepaden gebruiken.

## Ontwerp en gebruik

1. Bepaal waarom instances bij elkaar of juist gescheiden moeten staan. Voor redundante replicas is spreiding meestal het doel; voor latencygevoelige componenten kan samenplaatsing gewenst zijn.
2. Bespreek de policy met OpenStack-beheerder: quota voor server groups, API microversion, schedulerondersteuning en beschikbaarheid van geschikte compute-hosts.
3. Maak de groep met de goedgekeurde policy via de OpenStack CLI/API. Controleer eerst gebruikte CLI-versie en API-versie; syntax en policyopties kunnen per release veranderen.
4. Maak of plaats instances met de groepsverwijzing en controleer de feitelijke hypervisor-hosts in beheerinventaris. Bevestig dat anti-affinity niet is afgezwakt of genegeerd.
5. Beoordeel failover als een host uitvalt of capaciteit schaars wordt. Controleer of resterende hosts de hele groep kunnen dragen.
6. Documenteer groepseigenaar, doel, uitzonderingen en verwijdermoment. Verwijder groepen pas nadat afhankelijkheden zijn gecontroleerd.

> [!LET OP] OpenStack-documentatie waarschuwt dat server groups niet op zichzelf als HA-mechanisme moeten worden vertrouwd. Gebruik availability zones en expliciete foutdomeinen waar die beschikbaar zijn.

***
