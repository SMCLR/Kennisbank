---
id: virtualisatie-esxi-vm-autostart-shutdown
title: Automatisch starten en afsluiten van VM's op een standalone ESXi-host
category: virtualisatie
subcategory: vmware vsphere
description: Stappenplan voor autostartvolgorde en vertragingen op een losse ESXi-host.
kind: procedure
platform: VMware ESXi 8
difficulty: beginner
tech: [VMware ESXi, vSphere]
tags: [esxi, autostart, vm, opstartvolgorde, shutdown]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een stroomstoring of reboot van een losse ESXi-host starten VM's niet vanzelf. Met autostart bepaal je welke VM's opstarten, in welke volgorde en hoe ze netjes afsluiten. Zo staat een domeincontroller of DNS-server er al voordat de applicatieserver opstart.

## Werkwijze

Autostart werkt op een host die niet door vSphere HA wordt beheerd. In een HA-cluster neemt HA het herstarten over, dus gebruik je daar andere instellingen.

1. Open de ESXi Host Client en ga naar Beheren, tabblad Systeem, Automatisch starten.
2. Kies Instellingen bewerken en zet automatisch starten aan.
3. Stel de standaardvertragingen in (start- en stopvertraging) en de stopactie.
4. Selecteer een VM via Virtuele machines, Acties, Automatisch starten en kies de positie.

| Instelling | Betekenis |
| --- | --- |
| Automatisch starten | VM start mee met de host, in de ingestelde volgorde |
| Willekeurige volgorde | VM start zonder vaste positie na de geordende VM's |
| Niet automatisch | VM wordt niet gestart of gestopt door de host |
| Vertraging | Wachttijd voordat de volgende VM start of stopt |
| Stopactie | Uitschakelen, onderbreken, gast afsluiten of geen |

Kies als stopactie bij voorkeur gast afsluiten. Dat vereist werkende VMware Tools in de VM.

## Via de opdrachtregel

```bash safe
vim-cmd hostsvc/autostartmanager/get_autostartseq
vim-cmd hostsvc/autostartmanager/get_defaults
```

```bash change admin
vim-cmd hostsvc/autostartmanager/enable_autostart true
```

Plan de volgorde logisch: eerst DNS en Active Directory, daarna databases, tot slot applicatie- en webservers. Houd de vertraging ruim genoeg dat de vorige dienst echt draait.

## Controle achteraf

- Controleer in het tabblad Automatisch starten dat de volgorde klopt.
- Draai `get_autostartseq` en vergelijk met je plan.
- Test tijdens een onderhoudsvenster door de host te herstarten en de opstarttijden te noteren.
- Controleer dat VMware Tools in elke VM de status Actief meldt.

---
id: virtualisatie-vcsa-installatie-twee-fasen
title: vCenter Server Appliance installeren: stage 1 en stage 2
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft de uitrol van de VCSA, inclusief sizing, DNS-eisen en SSO-domein.
kind: procedure
platform: VMware vCenter Server 8
difficulty: gemiddeld
tech: [VMware vCenter, VCSA, DNS]
tags: [vcsa, vcenter, installatie, stage1, stage2]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De VCSA wordt in twee fasen geinstalleerd. In stage 1 wordt de appliance als VM uitgerold, in stage 2 wordt de vCenter-software ingesteld. Goede voorbereiding voorkomt dat stage 2 halverwege mislukt.

## Voorbereiding

| Onderdeel | Eis |
| --- | --- |
| DNS | Forward- en reverse-record voor de FQDN van de appliance |
| Tijd | Doelhost en beheerstation hebben dezelfde, juiste tijd |
| Opslag | Een datastore met voldoende ruimte voor de gekozen grootte |
| Sizing | Tiny, small, medium, large of x-large, naar aantal hosts en VM's |
| Netwerk | Vast IP-adres, subnetmasker, gateway en DNS-server |

Controleer de DNS-records vooraf:

```powershell safe
Resolve-DnsName vcenter.lab.local
Resolve-DnsName 192.0.2.10
```

## Stage 1: uitrollen

1. Mount de VCSA-ISO op je beheerstation en start de installer in de map vcsa-ui-installer.
2. Kies Install en geef de doelhost of doel-vCenter op.
3. Geef de appliance een naam en een root-wachtwoord.
4. Kies de deployment size en de storage size.
5. Kies datastore en netwerk en vul FQDN en IP-gegevens in.

## Stage 2: configureren

1. Stel NTP in en schakel SSH alleen in als je dat nodig hebt.
2. Kies een nieuw SSO-domein, bijvoorbeeld vsphere.local, of sluit aan bij een bestaand SSO-domein.
3. Geef een wachtwoord voor de SSO-beheerder op.
4. Beslis over deelname aan het klantverbeteringsprogramma en rond af.

Installeren via de opdrachtregel kan ook met een JSON-sjabloon:

```bash safe
vcsa-deploy install --accept-eula --acknowledge-ceip --verify-template-only vcenter.json
```

## Controle achteraf

- Open de vSphere Client op poort 443 en log in met de SSO-beheerder.
- Open het beheerportaal op poort 5480 en controleer de status.
- Voeg een host toe en controleer dat de naamresolutie werkt.
- Neem een bestandsback-up van de appliance zodra alles werkt.

---
id: virtualisatie-vcenter-enhanced-linked-mode
title: vCenter Enhanced Linked Mode: meerdere vCenters samen beheren
category: virtualisatie
subcategory: vmware vsphere
description: Legt uit hoe gekoppelde vCenters één SSO-domein en gezamenlijke inventaris delen.
kind: concept
platform: VMware vCenter Server 8
difficulty: gemiddeld
tech: [VMware vCenter, SSO, vSphere]
tags: [enhanced-linked-mode, vcenter, sso, multi-site, rechten]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Enhanced Linked Mode (ELM) log je eenmaal in en beheer je de inventaris van meerdere vCenter Servers vanuit een scherm. Dat is nuttig bij meerdere locaties of gescheiden omgevingen die toch centraal beheer nodig hebben.

## Hoe het werkt

Gekoppelde vCenters delen hetzelfde vCenter Single Sign-On-domein. Hierdoor delen ze gebruikers, groepen, rollen en rechten. Ook licenties en labels zijn in alle vCenters van het domein zichtbaar.

| Onderdeel | Gedrag in ELM |
| --- | --- |
| Aanmelden | Een keer inloggen geeft toegang tot alle vCenters |
| Rollen en rechten | Gedeeld over het SSO-domein |
| Licenties | Zichtbaar en toewijsbaar vanuit elk vCenter |
| Labels en categorieen | Gedeeld |
| Inventaris | Beheerd per vCenter, getoond in een weergave |
| Hoge beschikbaarheid | Niet gedeeld: elk vCenter heeft eigen back-up en herstel |

ELM verbindt beheer, maar het is geen vorm van failover. Valt een vCenter uit, dan blijven de andere werken, maar de VM's van dat vCenter worden niet automatisch overgenomen.

## Koppelen

Je koppelt tijdens de installatie, in stage 2 van de VCSA-uitrol, door aan te sluiten bij een bestaand SSO-domein. Je geeft dan de FQDN van het bestaande vCenter en de SSO-gegevens op.

1. Zorg dat beide vCenters dezelfde of een compatibele versie draaien.
2. Controleer tijd en DNS op beide appliances.
3. Neem een bestandsback-up van het bestaande vCenter voordat je een nieuwe koppelt.
4. Rol het nieuwe vCenter uit en kies aansluiten bij een bestaand SSO-domein.

Een vCenter uit de koppeling halen kan met het hulpmiddel cmsso-util op de appliance.

```bash safe
/usr/lib/vmware-vmafd/bin/vmafd-cli get-domain-name --server-name localhost
```

## Controle achteraf

- Log in op een vCenter en controleer dat de andere vCenters in de inventaris verschijnen.
- Controleer dat een ingestelde rol overal beschikbaar is.
- Test de aanmelding met een AD-gebruiker op beide locaties.
- Controleer dat elk vCenter een eigen geplande back-up heeft.

---
id: virtualisatie-vcenter-certificaten-vmca
title: vCenter-certificaten en de VMware Certificate Authority (VMCA)
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft certificaatmodi in vCenter en hoe je verlopen certificaten voorkomt.
kind: concept
platform: VMware vCenter Server 8
difficulty: gevorderd
tech: [VMware vCenter, VMCA, PKI]
tags: [vmca, certificaten, vcenter, pki, vecs]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

vCenter gebruikt certificaten voor vrijwel alle communicatie met hosts en onderdelen. Standaard geeft de VMware Certificate Authority (VMCA) die certificaten uit. Dit artikel legt de modi uit en beschrijft hoe je verloop op tijd ziet aankomen.

## Certificaatmodi

| Modus | Uitleg | Wanneer |
| --- | --- | --- |
| VMCA-modus | VMCA is zelf de uitgever (standaard) | Kleine omgevingen, lab |
| VMCA als subCA | VMCA krijgt een tussencertificaat van je eigen CA | Vertrouwen via de bedrijfs-CA |
| Eigen certificaten | Je vervangt certificaten door certificaten van je CA | Strikte eisen aan PKI |

Bij VMCA als subCA vertrouwen clients automatisch alle certificaten, omdat ze naar je bedrijfs-CA terugleiden. Dat is vaak de beste balans.

## Certificaten bekijken

Certificaten staan in de VMware Endpoint Certificate Store (VECS). Op de appliance bekijk je de stores:

```bash safe
/usr/lib/vmware-vmafd/bin/vecs-cli store list
/usr/lib/vmware-vmafd/bin/vecs-cli entry list --store MACHINE_SSL_CERT --text
```

In de vSphere Client vind je ze onder Beheer, Certificaten, Certificaatbeheer. Daar zie je de vervaldatum per certificaat.

## Vernieuwen

De vSphere Client biedt een knop om het machine-SSL-certificaat te vernieuwen. Voor geavanceerde acties bestaat het hulpprogramma certificate-manager:

```bash change admin
/usr/lib/vmware-vmca/bin/certificate-manager
```

Het hulpprogramma toont een menu met opties zoals het vervangen van het machine-SSL-certificaat. Neem altijd eerst een back-up of snapshot van de appliance, want een mislukte vervanging kan services laten stoppen.

## Verloop voorkomen

- Zet een kalenderitem ruim voor de vervaldatum.
- Gebruik de vCenter-alarmen voor certificaatverloop.
- Controleer ook de certificaten van ESXi-hosts, die vCenter apart beheert.
- Documenteer welke CA wat uitgeeft.

## Controle achteraf

- Open de vSphere Client in een browser en controleer dat het slotje geldig is.
- Controleer in Certificaatbeheer de nieuwe vervaldatum.
- Controleer dat alle vCenter-services starten.
- Verbind een ESXi-host opnieuw als die certificaatfouten meldt.

---
id: virtualisatie-vsphere-host-profiles
title: Host Profiles: ESXi-configuratie standaardiseren en controleren
category: virtualisatie
subcategory: vmware vsphere
description: Laat zien hoe je een referentieconfiguratie vastlegt en afwijkingen op hosts opspoort.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vCenter, ESXi, Host Profiles]
tags: [host-profile, compliance, drift, esxi, standaardisatie]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig geconfigureerde hosts gaan in de loop der tijd van elkaar verschillen. Een Host Profile legt de configuratie van een referentiehost vast en controleert of andere hosts er nog mee overeenkomen. Dat maakt afwijkingen zichtbaar voordat ze tot storingen leiden.

## Stappenplan

1. Richt een referentiehost volledig in: netwerk, opslag, NTP, syslog en beveiliging.
2. Klik met rechts op de host en kies Host Profiles, Extract Host Profile.
3. Geef het profiel een duidelijke naam.
4. Koppel het profiel aan een cluster of aan losse hosts via Attach Host Profile.
5. Vul de hostspecifieke gegevens in, zoals het IP-adres van de beheerinterface.
6. Voer een compliance-controle uit.
7. Herstel afwijkingen met Remediate. Hiervoor moet een host vaak in onderhoudsmodus.

| Begrip | Betekenis |
| --- | --- |
| Referentiehost | Host waaruit het profiel wordt gehaald |
| Host Customization | Waarden die per host verschillen |
| Compliance | Vergelijking van host en profiel |
| Remediate | Past de hostconfiguratie aan het profiel aan |

## Aandachtspunten

- Controleer eerst op een testhost of de remediation niet ongewenst netwerkinstellingen wijzigt.
- Een profiel kan wachtwoorden, NTP en loghosts bevatten. Controleer wat je vastlegt.
- Importeer en exporteer profielen om ze te bewaren.
- Bij vSphere 8 kunnen clusters die met een image beheerd worden, met configuratieprofielen werken. Het gedrag verschilt per versie, dus lees de documentatie van je versie.

Een kleine controle op de host zelf toont wat een profiel zou instellen:

```bash safe
esxcli system ntp get
esxcli system syslog config get
```

## Controle achteraf

- Voer na de remediation opnieuw een compliance-controle uit en controleer dat alle hosts Compliant zijn.
- Controleer dat de hosts nog bereikbaar zijn en dat opslag en netwerk werken.
- Plan een periodieke controle, bijvoorbeeld maandelijks.
- Werk het profiel bij als de referentie bewust verandert.

---
id: virtualisatie-esxi-partities-bootbank-osdata-bootmedium
title: ESXi-opslagindeling: bootbanks, OSDATA, coredump en een geschikt bootmedium
category: virtualisatie
subcategory: vmware vsphere
description: Verklaart de partitie-indeling van ESXi en waarom USB- en SD-boot worden afgeraden.
kind: reference
platform: VMware ESXi 8
difficulty: gevorderd
tech: [VMware ESXi, opslag, UEFI]
tags: [esxi, bootbank, osdata, coredump, usb-boot]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten hoe ESXi zijn bootmedium indeelt, helpt bij storingen, upgrades en bij de keuze van hardware. Sinds ESXi 7 schrijft het systeem meer naar het bootmedium dan eerder, en dat heeft gevolgen voor USB- en SD-kaarten.

## Indeling

| Onderdeel | Doel |
| --- | --- |
| Systeemboot | Bootloader (EFI-partitie) |
| Bootbank 1 en 2 | Twee kopieen van het ESXi-image, voor upgrade en terugval |
| OSDATA | Variabele data: logs, scratch, configuratie, VMware Tools |
| Coredump | Ruimte voor een crashdump bij een paarse schermfout |

Bij een upgrade schrijft ESXi het nieuwe image naar de niet-actieve bootbank. Lukt de start niet, dan gaat de host terug naar de vorige. OSDATA is groter dan de oude scratchpartitie en wordt vaak beschreven.

## Bekijken op de host

```bash safe
esxcli storage filesystem list
esxcli system coredump partition get
esxcli system coredump file list
ls -l /bootbank /altbootbank
```

In de uitvoer van de eerste opdracht zie je de volumes BOOTBANK1, BOOTBANK2 en OSDATA.

## Geschikt bootmedium

USB- en SD-kaarten slijten snel door de vele schrijfacties en worden door Broadcom afgeraden als primair bootmedium voor ESXi 7 en 8. Kies in plaats daarvan:

- Een lokale SSD of M.2-schijf, bij voorkeur gespiegeld.
- Een BOSS-kaart of vergelijkbare hardware-RAID-module van de leverancier.
- Een SAN-boot, als het ontwerp dat vereist.

Is USB of SD tijdelijk onvermijdelijk, verplaats dan de logs en scratch naar een datastore of een syslog-server, zodat de kaart minder schrijfwerk krijgt.

## Controle achteraf

- Controleer dat OSDATA voldoende vrije ruimte heeft.
- Controleer dat een coredumpbestemming is ingesteld.
- Controleer dat de host na een herstart in de juiste bootbank start.
- Controleer in de hardware-bewaking de gezondheid van het bootmedium.

---
id: virtualisatie-esxi-lockdown-mode
title: ESXi Lockdown Mode: normal, strict en exception users
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft hoe lockdown mode directe hosttoegang beperkt en hoe je het veilig inschakelt.
kind: procedure
platform: VMware ESXi 8
difficulty: gevorderd
tech: [VMware ESXi, vCenter, beveiliging]
tags: [lockdown, esxi, hardening, dcui, toegang]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Lockdown mode dwingt beheer van een ESXi-host via vCenter af en blokkeert directe toegang. Zo verklein je het aanvalsoppervlak: aanvallers kunnen niet zomaar via SSH, de Host Client of de DCUI binnenkomen.

## Wat de modi doen

| Modus | Gedrag |
| --- | --- |
| Uit | Alle toegangswegen werken met geldige rechten |
| Normal | Beheer via vCenter. De DCUI blijft bereikbaar voor root en gebruikers in DCUI.Access |
| Strict | De DCUI-service wordt gestopt. Alleen vCenter en exception users hebben toegang |

Exception users zijn lokale accounts die ook bij lockdown mogen inloggen, bijvoorbeeld een back-up- of monitoringaccount. Houd deze lijst zo kort mogelijk.

## Inschakelen

In de vSphere Client kies je de host, Configureren, Beveiligingsprofiel, Lockdown Mode, Bewerken. Kies Normal of Strict. Exception users beheer je op dezelfde plek.

Op de host zelf, of met PowerCLI:

```powershell change admin
$esx = Get-VMHost -Name esx01.lab.local
$esx.ExtensionData.EnterLockdownMode()
$esx.ExtensionData.Config.LockdownMode
```

## Waarschuwing

Schakel lockdown mode pas in als de host stabiel in vCenter staat. Gaat vCenter uit de lucht met Strict aan, dan heb je geen DCUI meer. Je kunt dan nog terug via SSH of de ESXi Shell met een exception user, mits die diensten draaien. Zonder die route kan alleen een herinstallatie uitkomst bieden. Bewaar daarom een break-glass-account en test de toegang vooraf.

## Terugdraaien

```powershell change admin
$esx.ExtensionData.ExitLockdownMode()
```

## Controle achteraf

- Controleer in de vSphere Client dat de modus de verwachte waarde heeft.
- Probeer SSH met root en controleer dat die wordt geweigerd.
- Test een exception user voor het beoogde doel.
- Noteer wie de break-glass-gegevens beheert.

---
id: virtualisatie-esxi-active-directory-koppelen
title: ESXi-host koppelen aan Active Directory en de groep ESX Admins
category: virtualisatie
subcategory: vmware vsphere
description: Stappenplan voor AD-authenticatie op ESXi en de risico's van de standaard beheergroep.
kind: procedure
platform: VMware ESXi 8
difficulty: gevorderd
tech: [VMware ESXi, Active Directory, Kerberos]
tags: [esxi, active-directory, esx-admins, authenticatie, domein]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ESXi-host kan lid worden van een Active Directory-domein, zodat beheerders met hun eigen account inloggen in plaats van met het gedeelde root-wachtwoord. Het koppelen heeft ook een beveiligingsrisico dat je moet kennen.

## Voorwaarden

- DNS op de host wijst naar een domeincontroller.
- De tijd van host en domeincontroller wijkt minder dan vijf minuten af, anders mislukt Kerberos.
- Je hebt een AD-account met rechten om computers aan het domein toe te voegen.

```bash safe
esxcli network ip dns server list
esxcli system ntp get
```

## Koppelen

In de vSphere Client: host, Configureren, Systeem, Verificatieservices, Domein toevoegen. Vul domeinnaam en een account in. Met PowerCLI en een inloggegevensobject:

```powershell change admin
$cred = Get-Credential
Get-VMHost esx01.lab.local | Get-VMHostAuthentication | Set-VMHostAuthentication -JoinDomain -Domain lab.local -Credential $cred
```

Ken daarna rechten toe aan een AD-groep via een rol op de host of in vCenter.

## Het risico van ESX Admins

Een host die lid is van een domein geeft standaard de beheerdersrol aan de AD-groep met de naam ESX Admins. Wie in de domeinomgeving een groep met die naam kan aanmaken of lid van kan worden, krijgt zo volledige controle over de host. Dit is in 2024 gemeld als kwetsbaarheid (CVE-2024-37085). Voer daarom de patch van de leverancier door en stel dit in:

| Instelling (geavanceerd) | Advies |
| --- | --- |
| Config.HostAgent.plugins.hostsvc.esxAdminsGroupAutoAdd | Uitschakelen, zodat de groep niet automatisch beheerder wordt |
| Config.HostAgent.plugins.hostsvc.esxAdminsGroup | Eigen, beveiligde groepsnaam, indien je de functie gebruikt |

```bash safe
esxcli system settings advanced list -o /Config/HostAgent/plugins/hostsvc/esxAdminsGroup
```

Maak ook in AD de groep ESX Admins zelf aan met beperkte leden, zodat niemand anders de naam kan innemen.

## Controle achteraf

- Controleer dat de host als lid van het domein wordt getoond.
- Test het inloggen met een AD-account dat wel en een dat geen rechten heeft.
- Controleer de twee geavanceerde instellingen op elke host.
- Controleer de leden van de beheergroep in AD.

---
id: virtualisatie-vsphere-replication-concept
title: vSphere Replication: VM-replicatie, RPO en herstel
category: virtualisatie
subcategory: vmware vsphere
description: Legt uit hoe hypervisor-gebaseerde replicatie werkt en hoe je een VM herstelt.
kind: concept
platform: VMware vSphere Replication 8
difficulty: gemiddeld
tech: [vSphere Replication, vCenter, herstel]
tags: [replication, rpo, disaster-recovery, vm, herstel]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

vSphere Replication kopieert per VM de gewijzigde gegevens naar een tweede locatie of datastore. Zo heb je een herstelpunt als de primaire opslag of locatie uitvalt. Het werkt op hypervisorniveau, onafhankelijk van het type opslag.

## Hoe het werkt

De oplossing bestaat uit een virtuele appliance per vCenter. Een filter in de hypervisor houdt wijzigingen bij en stuurt die naar de doelkant. Bij herstel start je op het doel een VM op basis van de gerepliceerde schijven.

| Begrip | Betekenis |
| --- | --- |
| RPO | Maximale hoeveelheid data die je mag verliezen, uitgedrukt in tijd |
| Point-in-time instances | Meerdere herstelpunten bewaren |
| Quiescing | VM vlak voor een punt in rust brengen voor consistente data |
| Initial full sync | Eerste volledige kopie van de schijven |

Kies de RPO naar bedrijfsbehoefte. De kortste en langste toegestane waarden hangen af van de versie en het opslagtype, dus lees de documentatie van jouw versie.

## Instellen

1. Rol de appliance uit op beide locaties en koppel de sites.
2. Zorg dat de netwerkpoorten tussen de sites open staan. Volgens de documentatie gaat het onder meer om TCP 31031 en 44046 voor replicatieverkeer.
3. Klik met rechts op de VM, kies Alle vSphere Replication-acties, Replicatie configureren.
4. Kies doel, doeldatastore, RPO en eventueel quiescing.

## Herstellen

Kies op de doelkant Herstellen en bepaal of je de laatste gegevens of de meest recente gesynchroniseerde punt wilt gebruiken. Schakel de oorspronkelijke VM eerst uit als die nog bereikbaar is, om dubbele identiteiten te voorkomen. Een volledig geautomatiseerd failoverplan met volgorde en netwerkaanpassing vraagt een apart hulpmiddel zoals Site Recovery Manager.

## Controle achteraf

- Controleer dat de status Actief is en de laatste synchronisatie binnen de RPO ligt.
- Test een herstel naar een apart testnetwerk, zonder de productie te raken.
- Noteer de herstelduur en vergelijk die met de eis.
- Controleer na een test dat de testkopie wordt verwijderd.

---
id: virtualisatie-esxi-vib-image-profiles-drivers
title: ESXi-drivers en VIB's beheren met esxcli software en image profiles
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft hoe je drivers en pakketten op ESXi bekijkt, installeert en verwijdert.
kind: command
platform: VMware ESXi 8
difficulty: gevorderd
tech: [VMware ESXi, esxcli, VIB]
tags: [vib, esxcli, driver, image-profile, acceptance-level]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Drivers en extra software komen op ESXi als VIB-pakketten. Dit artikel laat zien hoe je ze bekijkt en bijwerkt, bijvoorbeeld na een nieuwe netwerkkaart of een firmware-update. Staat de host onder beheer van vSphere Lifecycle Manager met een image, gebruik dan dat image en pas niet handmatig pakketten aan.

## Bekijken

```bash safe
esxcli software vib list
esxcli software vib get -n <pakketnaam>
esxcli software profile get
esxcli software acceptance get
esxcli network nic list
esxcli system module list
```

Het acceptatieniveau bepaalt welke pakketten zijn toegestaan.

| Niveau | Bron |
| --- | --- |
| VMwareCertified | Door VMware getest |
| VMwareAccepted | Door VMware goedgekeurd |
| PartnerSupported | Ondersteund door een partner |
| CommunitySupported | Zonder ondersteuning van VMware of partner |

## Installeren van een driver

Plaats de offline bundle (zip) op een datastore en gebruik de eerste opdracht om te controleren wat er gebeurt.

```bash change admin
esxcli system maintenanceMode set --enable true
esxcli software vib install -d /vmfs/volumes/datastore1/driver-bundle.zip --dry-run
esxcli software vib install -d /vmfs/volumes/datastore1/driver-bundle.zip
reboot
```

## Verwijderen

```bash change admin
esxcli software vib remove -n <pakketnaam>
```

## Waarschuwing: image profile installeren

Het commando `esxcli software profile install` vervangt het gehele image en kan bestaande VIB's, zoals drivers van de leverancier, verwijderen. Gebruik voor een gewone update `esxcli software profile update`. Controleer eerst welke profielen een depot bevat:

```bash safe
esxcli software sources profile list -d /vmfs/volumes/datastore1/ESXi-update.zip
```

## Controle achteraf

- Draai `esxcli software vib list` en zoek de nieuwe versie.
- Controleer met `esxcli network nic list` dat de kaart zichtbaar is en de link op Up staat.
- Zet de host uit onderhoudsmodus.
- Controleer de leverancierscompatibiliteit van driver en firmware.
