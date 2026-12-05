---
id: ad-fsmo-rollen-netdom-ntdsutil
title: Active Directory FSMO-rollen beheren, overdragen en overnemen (netdom, PowerShell en ntdsutil)
category: windows-server
subcategory: Active Directory
description: Overzicht van de vijf FSMO-rollen in Active Directory, het opvragen van rolhouders met netdom en PowerShell, gepland overdragen (transfer) en geforceerd overnemen (seize) bij een defecte domeincontroller.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, netdom, ntdsutil, Windows Server]
tags: [fsmo, operations master, schema master, domain naming master, pdc emulator, pdce, rid master, infrastructure master, netdom query fsmo, ntdsutil, Move-ADDirectoryServerOperationMasterRole, transfer, seize, overdragen, overnemen, domeincontroller, dc migratie, active directory, metadata cleanup, global catalog]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag, windows-time-w32tm-ntp-domein, ad-sites-and-services-subnetten, windows-server-backup-wbadmin]
rights: Domain Admins (domeinrollen), Enterprise Admins (Domain Naming Master) en Schema Admins (Schema Master)
status: official
errorcodes: []
source: Microsoft Learn - Active Directory FSMO roles in Windows | https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/fsmo-roles | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Move-ADDirectoryServerOperationMasterRole | https://learn.microsoft.com/en-us/powershell/module/activedirectory/move-addirectoryserveroperationmasterrole | official | niet live gecontroleerd (2026-12)
---
## Doel

Active Directory werkt grotendeels volgens een multi-mastermodel: elke beschrijfbare domeincontroller (DC) kan gebruikers aanmaken en wachtwoorden wijzigen. Voor vijf specifieke taken zou gelijktijdige bewerking op meerdere DC's echter tot conflicten leiden (zoals dubbele SID's of conflicterende schemawijzigingen). Daarom zijn er vijf **FSMO-rollen** (*Flexible Single Master Operations*, ook wel *Operations Masters*): elke rol staat op precies één DC tegelijk.

Wanneer gebruik je dit artikel?
- Je wilt uitzoeken welke domeincontroller de huidige rolhouders zijn (bijvoorbeeld voor onderhoud of het configureren van NTP).
- Je gaat een oude domeincontroller uitfaseren of vervangen en moet de FSMO-rollen netjes verplaatsen (**transfer**).
- Een domeincontroller met FSMO-rollen is blijvend defect en moet in een noodsituatie worden overgenomen (**seize**).

## De vijf FSMO-rollen

| Rol | Bereik | Taak in het kort | Benodigde rechten |
| --- | --- | --- | --- |
| **Schema Master** | Forest (1 per forest) | Beheert wijzigingen aan het AD-schema (nieuwe objectklassen en attributen, bijv. bij een nieuwe Windows Server-versie of Exchange). | Schema Admins |
| **Domain Naming Master** | Forest (1 per forest) | Keurt het toevoegen en verwijderen van domeinen en applicatiepartities in het forest goed. | Enterprise Admins |
| **PDC Emulator (PDCE)** | Domein (1 per domein) | Verwerkt urgente wachtwoordwijzigingen en account lockouts, vormt de hoogste interne tijdbron voor het domein en is de standaard DC waarop GPO's worden bewerkt. | Domain Admins |
| **RID Master** | Domein (1 per domein) | Deelt unieke blokken van Relative ID's (standaard 500 per pool) uit aan elke DC, zodat nieuw aangemaakte objecten unieke SID's krijgen. | Domain Admins |
| **Infrastructure Master** | Domein (1 per domein) | Werkt verwijzingen naar objecten uit andere domeinen bij (zoals groepslidmaatschappen tussen domeinen). | Domain Admins |

> [!INFO] In een omgeving met meerdere domeinen mag de **Infrastructure Master** niet op een Global Catalog (GC) staan, tenzij alle DC's in het domein Global Catalog zijn. In een enkelvoudig domein (zoals de meeste MKB-omgevingen) mag de Infrastructure Master gewoon samen met de GC op dezelfde DC draaien.

## Huidige FSMO-rolhouders opvragen

Vraag vanaf een domeincontroller of beheerwerkstation met RSAT eerst op welke servers de rollen beheren.

Met `netdom` krijg je in één oogopslag alle vijf rollen:

```cmd safe
netdom query fsmo
```

Met PowerShell vraag je de forest- en domeinrollen gestructureerd op (handig voor documentatie en scripts):

```powershell safe
Get-ADForest | Select-Object Name, SchemaMaster, DomainNamingMaster
Get-ADDomain | Select-Object DNSRoot, PDCEmulator, RIDMaster, InfrastructureMaster
```

## Gepland overdragen (Transfer)

Gebruik een **transfer** wanneer de huidige rolhouder nog bereikbaar en gezond is (bijvoorbeeld bij een migratie van Windows Server 2019 naar 2022). Tijdens een transfer worden eerst de laatste wijzigingen gerepliceerd voordat de rol verhuist.

1. Controleer eerst de replicatiegezondheid met `repadmin /replsummary` (geen fouten) en controleer of de doel-DC bereikbaar is.
2. Draag de gewenste rollen over met `Move-ADDirectoryServerOperationMasterRole`. Gebruik altijd de volledige rolnamen voor leesbaarheid en gebruik **nooit** `-Force` bij een normale overdracht.

Domeinrollen overdragen naar `SRV-DC02`:

```powershell change admin
Move-ADDirectoryServerOperationMasterRole -Identity 'SRV-DC02' `
  -OperationMasterRole PDCEmulator, RIDMaster, InfrastructureMaster
```

Forestrollen overdragen naar `SRV-DC02` (vereist lidmaatschap van Schema Admins en Enterprise Admins):

```powershell change admin
Move-ADDirectoryServerOperationMasterRole -Identity 'SRV-DC02' `
  -OperationMasterRole SchemaMaster, DomainNamingMaster
```

Opties uitgelegd:
- `-Identity`: de doel-DC die de rollen ontvangt (hostnaam, FQDN of Distinguished Name).
- `-OperationMasterRole`: één of meer rollen; je mag ook de cijfers `0` t/m `4` gebruiken (`0` = PDCEmulator, `1` = RIDMaster, `2` = InfrastructureMaster, `3` = SchemaMaster, `4` = DomainNamingMaster), maar voluit geschreven voorkomt vergissingen.
- `-Confirm:$false`: optioneel om de bevestigingsvraag per rol over te slaan in geautomatiseerde draaiboeken.

## Geforceerd overnemen (Seize) in een noodsituatie

Gebruik een **seize** alleen als de oorspronkelijke FSMO-houder definitief verloren is (bijvoorbeeld onherstelbare hardware- of opslagcrash) en niet meer kan worden opgestart.

> [!GEVAAR] Breng een domeincontroller waarvan FSMO-rollen zijn overgenomen (vooral Schema Master, Domain Naming Master of RID Master) **nooit meer online** in hetzelfde netwerk. Dat kan leiden tot dubbele RID-pools en ernstige replicatieconflicten. Formatteer de defecte server en voer een metadata cleanup uit voor het achtergebleven DC-object.

### Seize met PowerShell (aanbevolen)

Door `-Force` toe te voegen aan `Move-ADDirectoryServerOperationMasterRole` probeert PowerShell eerst een normale transfer en forceert bij onbereikbaarheid een seize:

```powershell danger admin
Move-ADDirectoryServerOperationMasterRole -Identity 'SRV-DC02' `
  -OperationMasterRole PDCEmulator, RIDMaster, InfrastructureMaster, SchemaMaster, DomainNamingMaster `
  -Force
```

### Seize met `ntdsutil` (klassieke methode)

Als de ActiveDirectory PowerShell-module niet beschikbaar is, kun je `ntdsutil` gebruiken op de doel-DC. In het interactieve menu geef je deze opdrachten achtereenvolgens in:

```cmd danger admin
ntdsutil
roles
connections
connect to server srv-dc02.contoso.local
quit
seize pdc
seize rid master
seize infrastructure master
seize naming master
seize schema master
quit
quit
```

> [!TIP] Twijfel je in `ntdsutil` over de exacte schrijfwijze van een subcommando (zoals `seize naming master` in plaats van het oudere `domain naming master`)? Typ op de `fsmo maintenance:`-prompt een vraagteken `?` om alle geldige opdrachten voor jouw Windows Server-versie te tonen.

## Voorbeelduitvoer

Uitvoer van `netdom query fsmo` nadat alle vijf rollen succesvol zijn verplaatst naar `SRV-DC02`:

```text output
Schema master               srv-dc02.contoso.local
Domain naming master        srv-dc02.contoso.local
PDC                         srv-dc02.contoso.local
RID pool manager            srv-dc02.contoso.local
Infrastructure master       srv-dc02.contoso.local
The command completed successfully.
```

## Veelvoorkomende fouten

- **Toegang geweigerd (`Access is denied`) bij Schema Master of Domain Naming Master.** Domain Admins-rechten zijn onvoldoende voor forestrollen. Voeg je beheeraccount tijdelijk toe aan **Schema Admins** en **Enterprise Admins**, meld je opnieuw aan (zodat je Kerberos-token wordt bijgewerkt) en verwijder het account na afloop weer uit die groepen.
- **Tijdssynchronisatie klopt niet meer na verplaatsen van PDC Emulator.** De nieuwe PDC Emulator staat standaard nog op `NT5DS` (domeinhiërarchie) terwijl de oude nog extern synchroniseert. Stel de nieuwe PDC Emulator direct in op een externe NTP-bron en zet de oude terug op `domhier` (zie het artikel over `w32tm`).
- **Oude DC blijft als spookobject in AD staan na een seize.** Verwijder het oude serverobject uit **Active Directory Users and Computers** (en **Active Directory Sites and Services**) of voer een metadata cleanup uit met `ntdsutil`, en ruim verouderde DNS-records op.
- **Onbedoelde seize door `-Force`.** Gebruik `-Force` nooit tijdens gepland onderhoud. Als een normale transfer faalt terwijl de oude DC aan staat, los dan eerst het netwerk-, DNS- of replicatieprobleem op.

## Controle achteraf

1. Draai `netdom query fsmo` op **alle** overgebleven domeincontrollers en controleer dat elke DC dezelfde nieuwe rolhouders rapporteert.
2. Controleer de AD-replicatie met `repadmin /replsummary` en `dcdiag /test:KnowsOfRoleHolders /test:FsmoCheck`.
3. Controleer bij een verplaatste **PDC Emulator** de tijdconfiguratie met `w32tm /query /source` en `w32tm /monitor`.
4. Controleer het logboek **Directory Service** op fouten over FSMO-rollen of RID-toewijzing.

---
id: ad-recycle-bin-objecten-herstellen
title: Active Directory Recycle Bin inschakelen en verwijderde objecten herstellen
category: windows-server
subcategory: Active Directory
description: De Active Directory Recycle Bin inschakelen via PowerShell of ADAC, verwijderde gebruikers, groepen en OU's inclusief groepslidmaatschappen terugzetten en het verschil met tombstones begrijpen.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell, ADAC, Windows Server]
tags: [ad recycle bin, prullenbak, verwijderde gebruiker herstellen, deleted object, Restore-ADObject, Get-ADObject, Enable-ADOptionalFeature, tombstone, deleted object lifetime, msDS-deletedObjectLifetime, adac, active directory administrative center, CN=Deleted Objects, ou herstellen, sid behouden, authoritative restore]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [ad-gebruikers-groepen-powershell, ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag, windows-server-backup-wbadmin, backup-herstelprocedure]
rights: Enterprise Admins (voor het inschakelen van de Recycle Bin); Domain Admins of gedelegeerde herstelrechten (voor objecten herstellen)
status: official
errorcodes: []
source: Microsoft Learn - Enable-ADOptionalFeature | https://learn.microsoft.com/en-us/powershell/module/activedirectory/enable-adoptionalfeature | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Restore-ADObject | https://learn.microsoft.com/en-us/powershell/module/activedirectory/restore-adobject | official | niet live gecontroleerd (2026-12)
---
## Doel

Een per ongeluk verwijderd gebruikersaccount, een beveiligingsgroep of een complete Organizational Unit (OU) kan grote verstoring veroorzaken. Maak je het account opnieuw aan, dan krijgt het een nieuwe **SID** (*Security Identifier*): NTFS-rechten, mailboxkoppelingen en profielen sluiten niet meer aan. Met de **Active Directory Recycle Bin** herstel je verwijderde objecten snel en volledig met behoud van hun originele SID, attributen en groepslidmaatschappen — zonder een tijdrovende *authoritative restore* vanuit een back-up.

Wanneer gebruik je dit artikel?
- Je richt een nieuw AD-forest in en wilt de AD Recycle Bin direct preventief aanzetten.
- Een gebruiker, computeraccount, groep of OU is per ongeluk verwijderd en moet volledig worden teruggezet.

## Levenscyclus van een verwijderd AD-object

| Status | Zonder Recycle Bin | Met Recycle Bin ingeschakeld |
| --- | --- | --- |
| **Actief object** | Normaal zichtbaar in AD. | Normaal zichtbaar in AD. |
| **Deleted object** | Overgeslagen (gaat direct naar tombstone). | Blijft bewaard in `CN=Deleted Objects` met **alle attributen en groepslidmaatschappen** voor de *Deleted Object Lifetime* (standaard 180 dagen). Direct herstelbaar. |
| **Tombstone / Recycled** | Meeste attributen en groepslidmaatschappen zijn verwijderd; volledig herstel vereist System State-back-up. | Na afloop van de *Deleted Object Lifetime* worden attributen gestript (`isRecycled = TRUE`) en is herstel via Recycle Bin niet meer mogelijk. |
| **Fysiek verwijderd** | Na *Tombstone Lifetime* definitief uit de database verwijderd. | Na nogmaals de *Tombstone Lifetime* definitief uit de database verwijderd. |

> [!WAARSCHUWING] Het inschakelen van de Active Directory Recycle Bin is **onomkeerbaar** voor het hele forest. Zodra de functie actief is, kan deze niet meer worden uitgeschakeld. Controleer vooraf of het **Forest Functional Level** minimaal **Windows Server 2008 R2** is en of alle domeincontrollers gezond repliceren.

## Stap 1: Status controleren en Recycle Bin inschakelen

Controleer het Forest Functional Level en of de Recycle Bin al is ingeschakeld (als `EnabledScopes` leeg is, staat de functie nog uit):

```powershell safe
Get-ADForest | Select-Object Name, ForestMode
Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin Feature"' | Select-Object Name, EnabledScopes
```

Schakel de Recycle Bin in via PowerShell (uitvoeren als lid van **Enterprise Admins**):

```powershell change admin
$forestName = (Get-ADForest).Name
Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' `
  -Scope ForestOrConfigurationSet `
  -Target $forestName
```

Alternatief via de GUI: open **Active Directory Administrative Center (ADAC)**, klik links op de domeinnaam (bijv. `contoso (local)`) en klik in het rechter takenpaneel op **Enable Recycle Bin**. Wacht daarna tot de wijziging is gerepliceerd naar alle domeincontrollers.

## Stap 2: Verwijderde objecten zoeken en herstellen

### Verwijderde objecten opvragen

Gebruik `-IncludeDeletedObjects` om in de container `CN=Deleted Objects` te zoeken. AD plakt bij verwijdering een suffix (`\0ADEL:<GUID>`) aan de naam van het object; zoeken op `SamAccountName` of met een wildcard op `Name` werkt daarom het betrouwbaarst:

```powershell safe
Get-ADObject -Filter 'isDeleted -eq $true -and Name -ne "Deleted Objects"' -IncludeDeletedObjects `
  -Properties LastKnownParent, SamAccountName, whenChanged |
  Select-Object Name, SamAccountName, ObjectClass, LastKnownParent, whenChanged, ObjectGUID
```

Gericht zoeken naar een specifieke gebruiker (bijv. `j.devries`):

```powershell safe
Get-ADObject -Filter 'SamAccountName -eq "j.devries"' -IncludeDeletedObjects `
  -Properties LastKnownParent, Deleted, whenChanged
```

### Een gebruiker, groep of computer herstellen

Standaard zet `Restore-ADObject` het object terug in zijn oorspronkelijke OU (`LastKnownParent`):

```powershell change admin
Get-ADObject -Filter 'SamAccountName -eq "j.devries"' -IncludeDeletedObjects |
  Restore-ADObject
```

Wil je het object in een andere OU terugzetten (bijvoorbeeld omdat de oude OU niet meer bestaat), gebruik dan `-TargetPath`:

```powershell change admin
Get-ADObject -Filter 'SamAccountName -eq "j.devries"' -IncludeDeletedObjects |
  Restore-ADObject -TargetPath 'OU=Hersteld,DC=contoso,DC=local'
```

### Een verwijderde OU inclusief inhoud herstellen

Bij een verwijderde OU moet je **eerst de bovenliggende OU herstellen** en daarna pas de onderliggende objecten. Anders geeft `Restore-ADObject` een fout omdat de oorspronkelijke doelmap nog ontbreekt.

```powershell change admin
# 1. Herstel eerst de verwijderde OU zelf
$ou = Get-ADObject -Filter 'Name -like "Verkoop*" -and ObjectClass -eq "organizationalUnit"' -IncludeDeletedObjects
$ou | Restore-ADObject

# 2. Herstel daarna alle verwijderde objecten die in die OU stonden
Get-ADObject -Filter 'LastKnownParent -eq "OU=Verkoop,OU=Afdelingen,DC=contoso,DC=local"' -IncludeDeletedObjects |
  Restore-ADObject
```

> [!TIP] Ook via **Active Directory Administrative Center (ADAC)** kun je objecten grafisch herstellen: ga naar het domein, open de container **Deleted Objects**, klik rechts op het object en kies **Restore** of **Restore To...**.

## Voorbeelduitvoer

Uitvoer van het opzoeken van een verwijderde gebruiker in `CN=Deleted Objects`:

```text output
Deleted           : True
DistinguishedName : CN=Jan de Vries\0ADEL:4b9a8e12-3c4d-4f10-9a11-7e5f2c8d1a00,CN=Deleted Objects,DC=contoso,DC=local
LastKnownParent   : OU=Verkoop,OU=Gebruikers,DC=contoso,DC=local
Name              : Jan de Vries
                    DEL:4b9a8e12-3c4d-4f10-9a11-7e5f2c8d1a00
ObjectClass       : user
ObjectGUID        : 4b9a8e12-3c4d-4f10-9a11-7e5f2c8d1a00
SamAccountName    : j.devries
whenChanged       : 1-12-2026 09:42:18
```

## Veelvoorkomende fouten

- **Recycle Bin stond nog niet aan op het moment van verwijderen.** Objecten die zijn verwijderd *voordat* de Recycle Bin werd ingeschakeld, zijn al tombstones zonder volledige attributen. Deze kun je niet meer volledig via de Recycle Bin terughalen; daarvoor heb je een System State-back-up nodig.
- **Herstellen faalt met melding over ontbrekende parent (`Directory object not found` / `Operation error`).** De oorspronkelijke OU is ook verwijderd of hernoemd. Herstel eerst de OU of geef `-TargetPath` mee naar een bestaande OU.
- **Geen resultaten zichtbaar met `Get-ADObject -IncludeDeletedObjects`.** Je voert het commando uit zonder voldoende rechten (Domain Admins of gedelegeerde leesrechten op `CN=Deleted Objects`), of de *Deleted Object Lifetime* is al verstreken.
- **Verwijderen niet voorkomen bij kritieke OU's.** Schakel op belangrijke OU's altijd **Protect object from accidental deletion** in (`Set-ADOrganizationalUnit -ProtectedFromAccidentalDeletion $true`) als eerste verdedigingslinie.

## Controle achteraf

1. Controleer of het object weer actief aanwezig is in de juiste OU met `Get-ADUser -Identity 'j.devries' -Properties MemberOf, Enabled`.
2. Verifieer of alle oorspronkelijke groepslidmaatschappen en attributen (zoals e-mailadres, profielpad en UPN) intact zijn.
3. Laat de gebruiker testen of aanmelden en toegang tot netwerkshares en applicaties weer normaal werken.
4. Controleer of de Recycle Bin na inschakeling op alle DC's zichtbaar is in `EnabledScopes`.

---
id: ad-sites-and-services-subnetten
title: Active Directory Sites and Services: sites, subnetten en replicatiekoppelingen
category: windows-server
subcategory: Active Directory
description: Active Directory-sites, IP-subnetten en site links configureren met PowerShell en Sites and Services zodat clients zich aanmelden bij een lokale domeincontroller en inter-site replicatie beheerst verloopt.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell, DNS, Windows Server]
tags: [ad sites and services, dssite.msc, sites, subnetten, subnets, site link, replicatie, inter-site, intra-site, kcc, istg, bridgehead, dc locator, nltest, dsgetsite, Get-ADReplicationSite, New-ADReplicationSubnet, New-ADReplicationSiteLink, default-first-site-name, wan, netlogon.log, NO_CLIENT_SITE]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [ad-replicatie-repadmin-dcdiag, ad-ds-forest-installeren, ad-fsmo-rollen-netdom-ntdsutil, subnetting-cidr, ip-adresplan-sjabloon, dns-server-zones-records]
rights: Enterprise Admins (of gedelegeerde rechten op de Configuration-partitie)
status: official
errorcodes: [NO_CLIENT_SITE]
source: Microsoft Learn - Active Directory Replication Concepts | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/replication/active-directory-replication-concepts | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - ActiveDirectory PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Active Directory kent een **logische structuur** (forest, domeinen, OU's) en een **fysieke structuur** (sites, IP-subnetten en site links). Met **Active Directory Sites and Services** (`dssite.msc`) koppel je fysieke IP-subnetten aan locaties (sites). Dat dient twee belangrijke doelen:

1. **Snelle lokale authenticatie (DC Locator):** een client kijkt op basis van zijn eigen IP-adres in welke site hij zit en kiest een domeincontroller in diezelfde site, in plaats van over een trage WAN- of VPN-verbinding aan te melden. Ook diensten als DFS Namespaces gebruiken sites om de dichtstbijzijnde fileserver te kiezen.
2. **Beheerste replicatie over WAN-lijnen:** binnen een site wordt direct gerepliceerd; tussen sites wordt replicatieverkeer gecomprimeerd en volgens een schema en kostenmodel verstuurd.

## Intra-site versus inter-site replicatie

| Eigenschap | Intra-site (binnen één site) | Inter-site (tussen sites via Site Link) |
| --- | --- | --- |
| **Aanname netwerk** | Snel, betrouwbaar LAN | Langzamere of duurdere WAN-/VPN-verbinding |
| **Compressie** | Nee (laag CPU-gebruik) | Ja (sterke datareductie bij grotere updates) |
| **Timing** | Notificatie-gebaseerd (standaard ca. 15 seconden na wijziging) | Periodiek op schema (standaard elke 180 minuten; minimum 15 minuten) |
| **Topologiebeheer** | Automatisch (ringtopologie) door de **KCC** (*Knowledge Consistency Checker*) | Automatisch via **ISTG** (*Inter-Site Topology Generator*) en **Bridgehead servers** |
| **Kostenmodel** | Niet van toepassing | Op basis van `Cost` (standaard `100`; lagere kosten hebben voorkeur) |

> [!TIP] Beschik je over een snelle glasvezelverbinding tussen vestigingen en wil je dat wachtwoord- of GPO-wijzigingen sneller tussen sites repliceren? Verlaag het interval naar `15` minuten of schakel op de Site Link *Change Notification* in (door bit `1` op het attribuut `options` te zetten).

## Huidige sites, subnetten en site links bekijken

Bekijk de bestaande fysieke topologie via PowerShell:

```powershell safe
Get-ADReplicationSite -Filter * | Select-Object Name, Description
Get-ADReplicationSubnet -Filter * | Select-Object Name, Site, Location
Get-ADReplicationSiteLink -Filter * | Select-Object Name, Cost, ReplicationFrequencyInMinutes, SitesIncluded
```

## Sites, subnetten en site links configureren

In dit praktijkvoorbeeld richten we een hoofdkantoor (`10.10.10.0/24`) en een vestiging in Rotterdam (`10.10.20.0/24`) in, elk met een eigen domeincontroller.

### 1. Standaardsite hernoemen en nieuwe site aanmaken

Hernoem `Default-First-Site-Name` naar een duidelijke locatienaam en maak een tweede site aan:

```powershell change admin
Get-ADReplicationSite -Identity 'Default-First-Site-Name' |
  Rename-ADObject -NewName 'Hoofdkantoor'

New-ADReplicationSite -Name 'Vestiging-Rotterdam' `
  -Description 'Nevenvestiging Rotterdam'
```

### 2. IP-subnetten toevoegen en koppelen aan de juiste site

Voeg **alle** client-, server-, Wi-Fi- en VPN-subnetten toe (in CIDR-notatie). AD kiest bij overlappende subnetten altijd het meest specifieke subnet (*longest prefix match*).

```powershell change admin
New-ADReplicationSubnet -Name '10.10.10.0/24' `
  -Site 'Hoofdkantoor' `
  -Location 'Utrecht Server- en Client-LAN'

New-ADReplicationSubnet -Name '10.10.20.0/24' `
  -Site 'Vestiging-Rotterdam' `
  -Location 'Rotterdam LAN'
```

### 3. Site Link aanmaken en replicatie-interval instellen

Koppel de sites met een Site Link over IP en stel kosten en interval (in minuten) in:

```powershell change admin
New-ADReplicationSiteLink -Name 'HK-Rotterdam' `
  -SitesIncluded 'Hoofdkantoor', 'Vestiging-Rotterdam' `
  -Cost 100 `
  -ReplicationFrequencyInMinutes 30 `
  -InterSiteTransportProtocol IP
```

### 4. Domeincontroller naar de juiste site verplaatsen

Staat `SRV-DC02` fysiek in Rotterdam maar nog in de site `Hoofdkantoor`? Verplaats het serverobject en laat de KCC de replicatieverbindingen herberekenen:

```powershell change admin
Move-ADDirectoryServer -Identity 'SRV-DC02' -Site 'Vestiging-Rotterdam'
```

```cmd change admin
repadmin /kcc *
```

## Ontbrekende subnetten opsporen (`NO_CLIENT_SITE`)

Wanneer een client zich aanmeldt vanuit een nieuw VLAN of een VPN-pool die niet in AD Sites and Services staat, logt de domeincontroller een `NO_CLIENT_SITE`-melding in `C:\Windows\debug\netlogon.log`. Controleer dit periodiek op je domeincontrollers:

```powershell safe admin
Select-String -Path 'C:\Windows\debug\netlogon.log' -Pattern 'NO_CLIENT_SITE' |
  Select-Object -Last 20
```

Voeg elk teruggevonden ontbrekend IP-subnet toe aan de meest nabije site.

## Voorbeelduitvoer

Controle vanaf een werkstation in Rotterdam met `nltest /dsgetdc:contoso.local` om te zien of zowel de client als de gebruikte DC in dezelfde site zitten:

```text output
           DC: \\SRV-DC02.contoso.local
      Address: \\10.10.20.10
     Dom Guid: 8a1f3d20-7b4c-4e89-a123-9c8b7a6d5e4f
     Dom Name: contoso.local
  Forest Name: contoso.local
 Dc Site Name: Vestiging-Rotterdam
Our Site Name: Vestiging-Rotterdam
        Flags: PDC GC DS LDAP KDC TIMESERV WRITABLE DNS_DC DNS_DOMAIN DNS_FOREST CLOSE_SITE FULL_SECRET WS DS_8 DS_9 DS_10
The command completed successfully
```

Let op de regels `Dc Site Name`, `Our Site Name` en de vlag `CLOSE_SITE`: deze bevestigen dat de client een lokale DC in zijn eigen site gebruikt.

## Veelvoorkomende fouten

- **Clients melden zich aan bij een DC op een andere vestiging.** Het client-subnet (bijvoorbeeld een nieuw Wi-Fi-VLAN of VPN-adresreeks) ontbreekt in AD Sites and Services. Controleer `nltest /dsgetsite` op de client en zoek naar `NO_CLIENT_SITE` in `netlogon.log` op de DC's.
- **Nieuwe DC geplaatst, maar hij staat nog in de verkeerde site.** Als het subnet van de nieuwe vestiging niet *vooraf* was aangemaakt vóór de DC-promotie, plaatst AD de DC in `Default-First-Site-Name` (of de site van de bron-DC). Verplaats de DC met `Move-ADDirectoryServer` en controleer daarna de DNS SRV-records onder `_sites`.
- **Handmatig aangemaakte replicatieverbindingen (Connection Objects) blokkeren de KCC.** Maak alleen handmatige verbindingen als er een aantoonbare reden voor is; laat standaard de KCC de topologie beheren.
- **Vestiging zonder eigen DC gekoppeld aan een aparte site zonder Site Link-kosten.** Maak gerust een aparte site aan voor een nevenvestiging zonder lokale DC (bijvoorbeeld voor DFS of SCCM), maar zorg dat deze via een Site Link met lage kosten is verbonden met de dichtstbijzijnde site die wél een DC heeft.

## Controle achteraf

1. Draai op een client in elke vestiging `nltest /dsgetsite` en `nltest /dsgetdc:contoso.local` en controleer dat `Our Site Name` en `Dc Site Name` overeenkomen.
2. Controleer met `repadmin /showconn` of de KCC automatisch geldige replicatieverbindingen tussen de sites heeft opgebouwd.
3. Controleer de replicatiegezondheid over alle sites met `repadmin /replsummary` en `dcdiag /e /q`.
4. Controleer of `netlogon.log` op de domeincontrollers geen nieuwe `NO_CLIENT_SITE`-regels meer logt voor bekende netwerken.

---
id: kerberos-ntlm-authenticatie-klist
title: Kerberos- en NTLM-authenticatie begrijpen en troubleshooten met klist
category: windows-server
subcategory: Active Directory
description: Werking van Kerberos (KDC, TGT, TGS, SPN) en NTLM in een Windows-domein, oorzaken van onbedoelde terugval naar NTLM en praktisch troubleshooten van tickets en SPN's met klist en setspn.
kind: troubleshooting
platform: Windows Server 2016/2019/2022, Windows 10/11
difficulty: gevorderd
tech: [Kerberos, NTLM, Active Directory, klist, setspn]
tags: [kerberos, ntlm, ntlmv2, kdc, tgt, tgs, ticket, klist, klist purge, klist tgt, klist sessions, setspn, spn, service principal name, krbtgt, poort 88, clock skew, tijdsverschil, dubbele spn, fallback, authenticatie, 4768, 4769, 4771, 4776, KRB_AP_ERR_SKEW, KDC_ERR_PREAUTH_FAILED]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [windows-time-w32tm-ntp-domein, windows-security-event-ids-4624-4625, aanmelden-domeinverbinding-diagnosepad, ad-replicatie-repadmin-dcdiag, net-use-systeemfouten-5-53-67-1219-1326]
rights: Standaardgebruiker (eigen tickets bekijken en legen); lokale administrator (machine-tickets met -li 0x3e7); Domain Admins (SPN's aanpassen)
status: official
errorcodes: [0x6, 0x7, 0x18, 0x25, 4768, 4769, 4771, 4776]
source: Microsoft Learn - Kerberos Authentication Overview | https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - klist command reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/klist | official | niet live gecontroleerd (2026-12)
---
## Doel

In een Active Directory-domein is **Kerberos** (TCP/UDP-poort 88) het standaard en aanbevolen authenticatieprotocol. Toch valt Windows in bepaalde situaties stilzwijgend terug op het verouderde **NTLM**, of mislukt aanmelden bij een fileserver, website of SQL-server zonder duidelijke melding. Met dit artikel begrijp je de ticketstroom van Kerberos, herken je waarom NTLM-terugval optreedt en spoor je problemen op met `klist`, `setspn` en Security Event IDs.

## Hoe Kerberos werkt (in drie stappen)

1. **TGT aanvragen (`AS-REQ` / `AS-REP`):** bij het aanmelden bewijst de gebruiker zijn identiteit aan het **KDC** (*Key Distribution Center*, draait op elke DC). Na controle geeft het KDC een **TGT** (*Ticket Granting Ticket*) terug, versleuteld met de geheime sleutel van het `krbtgt`-account.
2. **Service Ticket aanvragen (`TGS-REQ` / `TGS-REP`):** wil de gebruiker een netwerkshare openen op `SRV-FS01`, dan stuurt de client zijn TGT plus de **SPN** (*Service Principal Name*, bijv. `cifs/srv-fs01.contoso.local`) naar het KDC. Het KDC controleert of die SPN uniek in AD staat en geeft een **Service Ticket (TGS)** uit, versleuteld met de sleutel van de doelserver.
3. **Toegang tot de dienst (`AP-REQ` / `AP-REP`):** de client toont het Service Ticket rechtstreeks aan `SRV-FS01`. De doelserver ontsleutelt het ticket met zijn eigen sleutel en controleert de groepslidmaatschappen in het ticket (PAC). De doelserver hoeft de DC hiervoor niet opnieuw te benaderen.

## Kerberos versus NTLM

| Kenmerk | Kerberos v5 | NTLM (NTLMv2) |
| --- | --- | --- |
| **Werking** | Ticketgebaseerd met centrale KDC | Challenge-response zonder tickets |
| **Wederzijdse authenticatie** | Ja (client verifieert ook de server) | Nee (kwetsbaarder voor spoofing en NTLM-relay) |
| **Naam of IP** | Vereist DNS-naam/FQDN + geregistreerde SPN | Werkt ook op IP-adres of buiten het domein |
| **Tijdgevoeligheid** | Streng: maximaal **5 minuten** klokverschil | Niet afhankelijk van tijdssynchronisatie |
| **Veiligheidsstatus** | Aanbevolen standaard (AES-128/AES-256) | Verouderd; beperk gebruik waar mogelijk |

## Stapsgewijs diagnosepad

### Stap 1: Kerberos-tickets bekijken met `klist`

Open op de client (als de getroffen gebruiker) een terminal en bekijk de gecachte tickets:

```cmd safe
klist
```

Bekijk details van alleen de TGT (waaronder encryptietype, vervaltijd en de KDC-server die het ticket uitgaf):

```cmd safe
klist tgt
```

**Beslismoment:**
- Zie je **helemaal geen tickets** of mislukt `klist tgt`? Dan ben je mogelijk lokaal aangemeld, is het KDC (poort 88) onbereikbaar, of is het klokverschil groter dan 5 minuten. Controleer eerst de tijd (`w32tm /query /status`) en DNS.
- Heb je wel een geldige TGT (`krbtgt/CONTOSO.LOCAL`), maar staat er geen ticket voor de doelserver (bijv. `cifs/srv-fs01.contoso.local`) nadat je de dienst opende? Dan is er waarschijnlijk terugval naar NTLM opgetreden. Ga naar **Stap 2**.

### Stap 2: Testen of een Service Ticket opgehaald kan worden

Vraag rechtstreeks een Service Ticket aan voor de gewenste dienst (vervang `cifs/srv-fs01.contoso.local` door de betreffende SPN, bijv. `HTTP/intranet.contoso.local` of `MSSQLSvc/srv-sql01.contoso.local:1433`):

```cmd safe
klist get cifs/srv-fs01.contoso.local
```

**Beslismoment:**
- Lukt `klist get`, maar gebruikt de gebruiker toch NTLM? Controleer of de gebruiker verbinding maakt op **IP-adres** (zoals `\\10.10.10.20\Data`) of via een **DNS-alias (CNAME)** waarvoor geen SPN is geregistreerd. Gebruik de echte FQDN of registreer de ontbrekende SPN.
- Geeft `klist get` een fout (zoals `0x7` / `KDC_ERR_S_PRINCIPAL_UNKNOWN`)? Ga naar **Stap 3** om SPN's te controleren.

### Stap 3: SPN's controleren en dubbele SPN's opsporen met `setspn`

Controleer welke SPN's op de doelserver of het serviceaccount staan:

```cmd safe
setspn -L SRV-FS01
```

Zoek in het hele domein of forest naar **dubbele SPN's** (een klassieke oorzaak waardoor Kerberos direct faalt):

```cmd safe
setspn -X -F
```

Zoek welk AD-object eigenaar is van een specifieke SPN:

```cmd safe
setspn -Q HTTP/intranet.contoso.local
```

Moet je een ontbrekende SPN toevoegen aan een serviceaccount of computeraccount, gebruik dan altijd `-S` (controleert eerst op duplicaten) in plaats van `-A`:

```cmd change admin
setspn -S HTTP/intranet.contoso.local CONTOSO\svc_iis
```

### Stap 4: Verouderde tickets legen met `klist purge`

Na een wijziging aan SPN's of groepslidmaatschappen kunnen verouderde tickets in de cache zitten. Wis de Kerberos-tickets van de huidige gebruiker:

```cmd change
klist purge
```

Heb je een **computeraccount** toegevoegd aan een nieuwe AD-groep (bijvoorbeeld voor een GPO-filter of een computer-share) en wil je het computer-ticket vernieuwen zonder te herstarten? Wis dan de tickets van de `LocalSystem`-sessie (`0x3e7`) in een verhoogde terminal:

```cmd change admin
klist -li 0x3e7 purge
```

> [!LET OP] Voor nieuwe gebruikersgroepen in het lokale Windows-toegangstoken van reeds geopende processen is `klist purge` soms niet genoeg; laat de gebruiker in dat geval volledig af- en opnieuw aanmelden.

## Belangrijke Kerberos-foutcodes en Security Event IDs

| Code / Event ID | Naam / Betekenis | Veelvoorkomende oorzaak |
| --- | --- | --- |
| `0x6` | `KDC_ERR_C_PRINCIPAL_UNKNOWN` | Gebruikers- of computeraccount bestaat niet of is fout gespeld. |
| `0x7` | `KDC_ERR_S_PRINCIPAL_UNKNOWN` | Gevraagde SPN ontbreekt in AD of staat op het verkeerde account. |
| `0x18` | `KDC_ERR_PREAUTH_FAILED` | Onjuist wachtwoord, verlopen wachtwoord of niet-ondersteund encryptietype. |
| `0x25` | `KRB_AP_ERR_SKEW` | Tijdsverschil tussen client en DC is groter dan 5 minuten. |
| Event `4768` | TGT aangevraagd | Controleer op de DC de `Result Code` (`0x0` = geslaagd). |
| Event `4769` | Service Ticket (TGS) aangevraagd | Toont voor welke SPN en met welk encryptietype een ticket is uitgegeven. |
| Event `4771` | Kerberos pre-authenticatie mislukt | Vaak fout wachtwoord, geblokkeerd account of brute-force poging. |
| Event `4776` | NTLM-authenticatie gevalideerd | Helpt opsporen welke clients en applicaties nog terugvallen op NTLM. |

## Voorbeelduitvoer

Voorbeelduitvoer van `klist` op een domeingekoppelde client met een geldige TGT en een Service Ticket voor een fileserver:

```text output
Current LogonId is 0:0x1b4f92

Cached Tickets: (2)

#0>     Client: j.devries @ CONTOSO.LOCAL
        Server: krbtgt/CONTOSO.LOCAL @ CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96
        Ticket Flags 0x40e10000 -> forwardable renewable initial pre_authent name_canonicalize
        Start Time: 12/1/2026 8:30:12 (local)
        End Time:   12/1/2026 18:30:12 (local)
        Renew Time: 12/8/2026 8:30:12 (local)
        Session Key Type: AES-256-CTS-HMAC-SHA1-96
        Cache Flags: 0x1 -> PRIMARY
        Kdc Called: SRV-DC01.contoso.local

#1>     Client: j.devries @ CONTOSO.LOCAL
        Server: cifs/srv-fs01.contoso.local @ CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96
        Ticket Flags 0x40a50000 -> forwardable renewable pre_authent ok_as_delegate name_canonicalize
        Start Time: 12/1/2026 8:31:04 (local)
        End Time:   12/1/2026 18:30:12 (local)
        Renew Time: 12/8/2026 8:30:12 (local)
        Session Key Type: AES-256-CTS-HMAC-SHA1-96
        Cache Flags: 0
        Kdc Called: SRV-DC01.contoso.local
```

## Veelvoorkomende fouten

- **Verbinden op IP-adres in plaats van DNS-naam.** Bij `\\10.10.10.20\Data` kan Windows geen SPN opzoeken en valt automatisch terug op NTLM. Gebruik altijd de hostnaam of FQDN (`\\srv-fs01.contoso.local\Data`).
- **Dubbele SPN na herinstallatie of verplaatsing van een service.** Als dezelfde SPN op zowel een computeraccount als een serviceaccount staat, weigert het KDC een Service Ticket uit te geven. Spoor dit op met `setspn -X -F` en verwijder de overtollige registratie met `setspn -D`.
- **Tijdsverschil groter dan 5 minuten.** Zelfs als naamresolutie en wachtwoord kloppen, weigert Kerberos authenticatie met `0x25` (`KRB_AP_ERR_SKEW`). Controleer de tijd op zowel client als DC.
- **Verouderd RC4-encryptietype in plaats van AES.** Zie je in `klist` nog `RSADSI RC4-HMAC(NT)` bij een applicatieaccount? Controleer of AES-128/AES-256 op het betreffende AD-account is toegestaan (`msDS-SupportedEncryptionTypes`) en test na wijziging opnieuw.

## Controle achteraf

1. Draai `klist` na het openen van de netwerkshare of webapplicatie en bevestig dat er een geldig Service Ticket staat met `AES-256-CTS-HMAC-SHA1-96`.
2. Draai `setspn -X -F` en controleer dat er `0` dubbele SPN's worden gevonden.
3. Controleer het Security-logboek op de domeincontroller op Event ID `4769` (geslaagd Kerberos Service Ticket) en verifieer dat Event ID `4776` (NTLM) voor deze dienst niet meer optreedt.

---
id: windows-time-w32tm-ntp-domein
title: Windows Time (w32tm) en NTP-tijdssynchronisatie in een Active Directory-domein
category: windows-server
subcategory: Active Directory
description: Tijdssynchronisatie in Active Directory (NT5DS-hiërarchie) configureren en controleren met w32tm, een externe NTP-bron instellen op de PDC Emulator en tijdsverschillen op domeincontrollers, VM's en clients oplossen.
kind: procedure
platform: Windows Server 2016/2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [Windows Time, w32tm, NTP, Active Directory, PowerShell]
tags: [w32tm, windows time, w32time, ntp, nt5ds, pdc emulator, tijdssynchronisatie, klokverschil, clock skew, stratum, pool.ntp.org, time.windows.com, udp 123, vm ic time synchronization, hyper-v tijd, local cmos clock, kerberos tijd, stripchart, resync]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [kerberos-ntlm-authenticatie-klist, ad-fsmo-rollen-netdom-ntdsutil, ad-replicatie-repadmin-dcdiag, gpo-troubleshooting-loopback-wmi-filters, cisco-logging-klok-ntp, event-viewer-get-winevent-wevtutil]
rights: Lokale administrator (voor wijzigen en forceren van tijdinstellingen); Domain Admins op de PDC Emulator
status: official
errorcodes: [0x800705B4]
source: Microsoft Learn - Windows Time service tools and settings (w32tm) | https://learn.microsoft.com/en-us/windows-server/networking/windows-time-service/windows-time-service-tools-and-settings | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - How the Windows Time service works | https://learn.microsoft.com/en-us/windows-server/networking/windows-time-service/how-the-windows-time-service-works | official | niet live gecontroleerd (2026-12)
---
## Doel

Exacte tijdssynchronisatie is onmisbaar in een Active Directory-domein. **Kerberos** staat maximaal 5 minuten klokverschil toe voordat aanmelden en replicatie mislukken; daarnaast zijn logcorrelatie (SIEM), certificaten, MFA-tokens en AD-conflictoplossing afhankelijk van een gelijke klok op alle systemen. Met `w32tm` configureer en controleer je de **Windows Time-service (`W32Time`)** volgens de officiële AD-tijdhiërarchie.

Wanneer gebruik je dit artikel?
- Bij het inrichten van een nieuw domein of na het verplaatsen van de FSMO-rol **PDC Emulator**.
- Wanneer clients of servers tijdsverschillen vertonen, `Local CMOS Clock` als tijdbron melden of Kerberos-fouten (`0x25` / `KRB_AP_ERR_SKEW`) optreden.
- Bij gevirtualiseerde domeincontrollers op Hyper-V of VMware ESXi.

## De Active Directory-tijdhiërarchie (NT5DS)

| Laag in het domein | Tijdbron (`Type`) | Synchroniseert met |
| --- | --- | --- |
| **PDC Emulator (forest-root)** | `NTP` (handmatig ingesteld) | Betrouwbare externe NTP-server (bijv. `nl.pool.ntp.org` via UDP-poort 123) of een eigen interne NTP-appliance/router. |
| **Overige domeincontrollers** | `NT5DS` (domeinhiërarchie) | Automatisch met de PDC Emulator van hun eigen domein (of bij child-domeinen met de bovenliggende PDC Emulator). |
| **Member servers en clients** | `NT5DS` (domeinhiërarchie) | Automatisch met een beschikbare domeincontroller in hun eigen AD-site. |

> [!WAARSCHUWING] Configureer **nooit** handmatig externe NTP-servers op individuele domeinclients of reguliere domeincontrollers. Alleen de **PDC Emulator van het forest-rootdomein** haalt de tijd extern op; alle andere machines volgen automatisch via `NT5DS`.

## Huidige tijdstatus en bron opvragen

Controleer eerst welke server de PDC Emulator is (`netdom query fsmo`) en vraag daarna op de server of client de status van `W32Time` op:

```cmd safe
w32tm /query /status
w32tm /query /source
```

Voor de volledige configuratie en externe NTP-peers:

```cmd safe
w32tm /query /configuration
w32tm /query /peers
```

Controleer in één keer alle domeincontrollers in het domein en hun onderlinge tijdafwijking:

```cmd safe
w32tm /monitor
```

## Externe NTP-bron instellen op de PDC Emulator

Voer deze stappen uit op de domeincontroller met de **PDC Emulator**-rol (controleer eerst of uitgaand **UDP-poort 123** openstaat in de firewall richting je NTP-bronnen).

1. Stel de externe NTP-servers in en markeer deze DC als betrouwbare tijdbron (`/reliable:YES`):

```cmd change admin
w32tm /config /manualpeerlist:"0.nl.pool.ntp.org,0x8 1.nl.pool.ntp.org,0x8 2.nl.pool.ntp.org,0x8" /syncfromflags:manual /reliable:YES /update
```

Verklaring van de opties en NTP-vlaggen:
- `/manualpeerlist:"..."`: lijst met NTP-servers gescheiden door spaties.
- `,0x8`: gebruikt standaard NTP-clientmodus (vaak aanbevolen voor publieke NTP-pools). De vlag `,0x1` gebruikt het *SpecialPollInterval* uit het register; `,0x9` combineert `0x1 + 0x8`.
- `/syncfromflags:manual`: synchroniseert met de opgegeven peerlijst in plaats van het domein.
- `/reliable:YES`: adverteert deze DC als betrouwbare tijdbron in Active Directory.
- `/update`: laat de `W32Time`-service de nieuwe configuratie direct inlezen.

2. Herstart de service en forceer een directe synchronisatie:

```powershell change admin
Restart-Service -Name W32Time
w32tm /resync /rediscover
```

3. Meet rechtstreeks de afwijking tussen de PDC Emulator en de externe NTP-server:

```cmd safe
w32tm /stripchart /computer:0.nl.pool.ntp.org /dataonly /samples:5
```

## Oude PDC Emulator of ontregelde client terugzetten op domeinhiërarchie

Heb je de PDC Emulator verplaatst naar een andere DC, zet de **oude** PDC Emulator dan terug naar `NT5DS` zodat hij geen tweede concurrerende tijdbron vormt:

```cmd change admin
w32tm /config /syncfromflags:domhier /reliable:NO /update
```

Op een reguliere member server of Windows-client die per ongeluk op handmatige NTP of lokale klok staat:

```powershell change admin
w32tm /config /syncfromflags:domhier /update
Restart-Service -Name W32Time
w32tm /resync /rediscover
```

> [!TIP] Wil je dat een nieuwe PDC Emulator bij een FSMO-verhuizing automatisch de juiste NTP-instellingen krijgt? Richt dan een GPO in op de OU **Domain Controllers** met het WMI-filter `SELECT * FROM Win32_ComputerSystem WHERE DomainRole = 5` (zie het artikel over GPO troubleshooting en WMI-filters).

## Aandachtspunt bij gevirtualiseerde domeincontrollers

Op een VM (Hyper-V of VMware ESXi) kan de hypervisor de gastklok periodiek overschrijven met de tijd van de host. Als die hypervisor zelf lid is van het domein, ontstaat een **tijdslus** waarbij de klok langzaam wegloopt.

- **VMware ESXi:** schakel op DC-VM's in de VMware Tools-instellingen *Synchronize guest time with host* (periodieke synchronisatie) uit.
- **Hyper-V:** voorkom dat de Hyper-V-tijdprovider de domeintijd van een draaiende DC overschrijft (bijv. door `VMICTimeProvider` uit te schakelen of de integratieservice voor lopende tijdssynchronisatie aan te passen).

> [!VERIFIEER] De exacte Microsoft-aanbeveling voor Hyper-V *Time Synchronization* Integration Services op een gevirtualiseerde DC (de integratieservice uitvinken versus ingeschakeld laten voor boot/resume en alleen `VMICTimeProvider` uitschakelen in het register) verschilt per Windows Server- en Hyper-V-versie. Controleer voor productieomgevingen de actuele richtlijn op Microsoft Learn voor jouw Hyper-V-versie.

## Voorbeelduitvoer

Gezonde uitvoer van `w32tm /query /status` op de PDC Emulator (`SRV-DC01`) na configuratie:

```text output
Leap Indicator: 0(no warning)
Stratum: 3 (secondary reference - syncd by (S)NTP)
Precision: -23 (119.209ns per tick)
Root Delay: 0.0184326s
Root Dispersion: 0.0421850s
ReferenceId: 0xC000020A (source IP:  192.0.2.10)
Last Successful Sync Time: 1-12-2026 10:12:44
Source: 0.nl.pool.ntp.org,0x8
Poll Interval: 10 (1024s)
```

Let op drie waarden: `Stratum` ligt tussen 2 en 4 (niet `0` of `15`), `Source` toont de externe NTP-server (op andere DC's en clients staat hier de naam van de bovenliggende DC, en **niet** `Local CMOS Clock`), en `Last Successful Sync Time` is recent.

## Veelvoorkomende fouten

- **`Source: Local CMOS Clock` of `Free-running System Clock`.** De PDC Emulator heeft geen externe peer geconfigureerd of UDP-poort 123 wordt geblokkeerd door de firewall. Test bereikbaarheid met `w32tm /stripchart /computer:0.nl.pool.ntp.org /dataonly /samples:3`; fout `0x800705B4` (time-out) wijst bijna altijd op een firewallblokkade op UDP 123.
- **Client weigert te synchroniseren omdat de klok al uren of dagen afwijkt.** Windows Time weigert standaard grote sprongen (`MaxPosPhaseCorrection` / `MaxNegPhaseCorrection`). Corrigeer de klok eerst handmatig grofweg binnen enkele minuten (met `Set-Date` op de client) en voer daarna `w32tm /resync /force` uit.
- **Service `W32Time` staat uit of op handmatig op een client.** Controleer met `Get-Service W32Time` of de service draait (op domeinclients start deze vaak via een *Trigger Start* zodra er netwerk is).
- **Verkeerde tijdzone ingesteld.** NTP werkt altijd in UTC; een afwijking van exact 1 of 2 uur is geen NTP-fout, maar een verkeerde tijdzone of zomertijdinstelling. Controleer met `Get-TimeZone` en herstel met `Set-TimeZone -Id 'W. Europe Standard Time'`.

## Controle achteraf

1. Draai `w32tm /query /status` op de PDC Emulator en bevestig dat `Source` naar de externe NTP-server wijst en `Last Successful Sync Time` recent is.
2. Draai `w32tm /monitor` en controleer dat alle overige DC's een kleine offset (enkele milliseconden) ten opzichte van de PDC Emulator tonen zonder `ICMP`-/NTP-fouten.
3. Draai op een testclient `w32tm /query /source` en controleer dat een interne domeincontroller wordt genoemd.
4. Controleer het **System**-logboek op bron `Microsoft-Windows-Time-Service` via Event Viewer of `Get-WinEvent`.

---
id: dhcp-failover-reservations-scopes
title: DHCP Failover, reserveringen, exclusions en superscopes configureren
category: windows-server
subcategory: DHCP
description: Hoge beschikbaarheid voor Windows Server DHCP inrichten met DHCP Failover (Load Balance en Hot Standby), reserveringen, uitsluitingen, superscopes en replicatie beheren met PowerShell.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [DHCP, PowerShell, Windows Server]
tags: [dhcp, dhcp failover, load balance, hot standby, mclt, state switchover, reservation, reservering, exclusion, uitsluiting, superscope, Add-DhcpServerv4Failover, Add-DhcpServerv4Reservation, Add-DhcpServerv4ExclusionRange, Invoke-DhcpServerv4FailoverReplication, Get-DhcpServerv4Lease, Backup-DhcpServer, ip helper, poort 647]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [dhcp-scope-beheren, dhcp-dora, dhcp-opties-lease-gedrag, dhcp-probleem-169-254-diagnosepad, cisco-dhcp-server-relay-ip-helper, high-availability-beschikbaarheid-sla-rekenen]
rights: Lid van de groep DHCP Administrators (en Domain Admins voor het autoriseren van een DHCP-server in Active Directory)
status: official
errorcodes: []
source: Microsoft Learn - Understand and Deploy DHCP Failover | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn338978(v=ws.11) | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - DhcpServer PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een enkele DHCP-server is een *single point of failure*: valt die server uit, dan kunnen nieuwe werkstations en mobiele apparaten geen IP-adres meer krijgen en raken bestaande clients hun verbinding kwijt zodra hun lease verloopt. Met **DHCP Failover** werken twee Windows Server DHCP-servers samen op dezelfde IPv4-scopes zonder verspilling van IP-adressen. Daarnaast behandel je in dit artikel het beheren van **exclusions**, **reserveringen**, **superscopes** en configuratiereplicatie.

> [!INFO] Windows Server DHCP Failover ondersteunt uitsluitend **IPv4-scopes** (tussen maximaal twee DHCP-servers per relatie). Voor het installeren van de DHCP-rol en het aanmaken van je eerste scope, zie het artikel over DHCP-scopes beheren.

## DHCP Failover-modi: Load Balance versus Hot Standby

| Eigenschap | Load Balance (standaard) | Hot Standby |
| --- | --- | --- |
| **Werking** | Beide servers delen tegelijk IP-leases uit uit dezelfde scope (standaard 50% / 50%). | De primaire (*Active*) server deelt alle leases uit; de *Standby*-server springt alleen bij als de primaire uitvalt. |
| **Gereserveerd adresdeel** | Geen verspilling; volledige pool actief verdeeld via hashing van het client-MAC. | Standaard 5% van de scope gereserveerd voor directe uitgifte door de standby-server tijdens een onderbreking. |
| **Typische inzet** | Twee DHCP-servers op dezelfde locatie of in hetzelfde datacenter. | Hoofdkantoor (actief) met een back-up DHCP-server op een tweede locatie (standby). |

Belangrijke begrippen bij DHCP Failover:
- **MCLT (*Maximum Client Lead Time*, standaard 1 uur):** de extra leasetijd die een server mag uitdelen zonder bevestiging van zijn partner, én de wachttijd na een partneruitval voordat de overblijvende server de volledige pool mag overnemen.
- **State Switchover Interval:** wachttijd waarna een server automatisch van `COMMUNICATION INTERRUPTED` overgaat naar `PARTNER DOWN` (mits `AutoStateTransition` op `$true` staat).
- **Synchronisatiepoort:** failover-partners communiceren over **TCP-poort 647** (beveiligd met een gedeeld geheim, *Shared Secret*).

## Voorwaarden vóór je DHCP Failover inricht

1. Op beide servers (`SRV-DHCP01` en `SRV-DHCP02`) is de rol `DHCP` geïnstalleerd en geautoriseerd in Active Directory (`Add-DhcpServerInDC`).
2. De systeemklok van beide servers loopt gelijk (afwijking kleiner dan 1 minuut; anders weigert de failover-relatie te starten).
3. **TCP-poort 647** is toegestaan tussen beide servers in de Windows Firewall en eventuele netwerkfirewalls.
4. De scope bestaat op de primaire server (`SRV-DHCP01`) en nog **niet** op de partner (`SRV-DHCP02`); bij het aanmaken kopieert Failover de scope automatisch naar de partner.
5. Bij meerdere VLAN's staan op de router of Layer 3-switch **beide** DHCP-servers als `ip helper-address` (DHCP Relay) geconfigureerd.

## DHCP Failover configureren met PowerShell

Een **Load Balance**-failoverrelatie (50/50) aanmaken voor scope `10.10.20.0`:

```powershell change admin
Add-DhcpServerv4Failover -ComputerName 'SRV-DHCP01.contoso.local' `
  -Name 'FO-DHCP01-DHCP02' `
  -PartnerServer 'SRV-DHCP02.contoso.local' `
  -ScopeId 10.10.20.0 `
  -LoadBalancePercent 50 `
  -MaxClientLeadTime 01:00:00 `
  -AutoStateTransition $true `
  -StateSwitchoverInterval 00:30:00 `
  -SharedSecret 'GebruikEenSterkGedeeldGeheim!'
```

Wil je in plaats daarvan **Hot Standby** (met 5% standby-reserve), vervang dan `-LoadBalancePercent 50` door `-ServerRole Active -ReservePercent 5`.

Een extra bestaande scope later toevoegen aan dezelfde failover-relatie:

```powershell change admin
Add-DhcpServerv4FailoverScope -ComputerName 'SRV-DHCP01.contoso.local' `
  -Name 'FO-DHCP01-DHCP02' `
  -ScopeId 10.10.30.0
```

Failover-status en instellingen bekijken:

```powershell safe
Get-DhcpServerv4Failover -ComputerName 'SRV-DHCP01.contoso.local' |
  Select-Object Name, PartnerServer, Mode, State, LoadBalancePercent, MaxClientLeadTime
```

## Exclusions, reserveringen en superscopes

| Mechanisme | Doel | Praktijkvoorbeeld |
| --- | --- | --- |
| **Exclusion range** | Blok IP-adressen binnen de scope dat DHCP **nooit** uitdeelt. | Statisch ingestelde servers, switches en gateways (`10.10.20.1` t/m `10.10.20.30`). |
| **Reservation** | Koppelt één vast IP-adres aan het MAC-adres (`ClientId`) van een apparaat; de client krijgt wel alle DHCP-opties (DNS, gateway) mee. | Netwerkprinters, camera's, access points of PIN-terminals. |
| **Superscope** | Groepeert meerdere IPv4-scopes voor één fysiek netwerk (multinetting) als een subnet vol raakt. | Tijdelijke noodoplossing; in een schoon ontwerp splits je liever op met een nieuw VLAN. |

Een uitsluitingsreeks (exclusion) toevoegen:

```powershell change admin
Add-DhcpServerv4ExclusionRange -ScopeId 10.10.20.0 `
  -StartRange 10.10.20.1 `
  -EndRange 10.10.20.30
```

Een reservering handmatig aanmaken op basis van het MAC-adres:

```powershell change admin
Add-DhcpServerv4Reservation -ScopeId 10.10.20.0 `
  -IPAddress 10.10.20.50 `
  -ClientId '00-11-22-33-44-55' `
  -Name 'PRT-BALIE01' `
  -Description 'Netwerkprinter receptie'
```

Of een bestaande actieve lease direct omzetten naar een vaste reservering (scheelt overtypen van MAC-adressen):

```powershell change admin
Get-DhcpServerv4Lease -ScopeId 10.10.20.0 -IPAddress 10.10.20.51 |
  Add-DhcpServerv4Reservation
```

## Configuratiewijzigingen repliceren naar de failover-partner

> [!WAARSCHUWING] DHCP Failover repliceert alleen **actieve leases** automatisch in realtime. Nieuwe **reserveringen, exclusions en gewijzigde scope-opties** worden **niet** vanzelf naar de partner gekopieerd!

Repliceer na elke configuratiewijziging (zoals een nieuwe printerreservering of gewijzigde DNS-optie) altijd expliciet de failover-relatie:

```powershell change admin
Invoke-DhcpServerv4FailoverReplication -ComputerName 'SRV-DHCP01.contoso.local' `
  -Name 'FO-DHCP01-DHCP02' -Force
```

Maak vóór grote wijzigingen of periodiek een back-up van de DHCP-configuratie en leasedatabase:

```powershell change admin
Backup-DhcpServer -ComputerName 'SRV-DHCP01.contoso.local' -Path 'D:\Backups\DHCP'
```

## Voorbeelduitvoer

Gezonde uitvoer van `Get-DhcpServerv4Failover` en controle van een reservering:

```text output
Name              : FO-DHCP01-DHCP02
PartnerServer     : SRV-DHCP02.contoso.local
Mode              : LoadBalance
State             : Normal
LoadBalancePercent: 50
MaxClientLeadTime : 01:00:00
AutoStateTransition : True
StateSwitchoverInterval : 00:30:00
```

## Veelvoorkomende fouten

- **Reservering werkt alleen soms (50% van de tijd).** Je hebt de reservering op `SRV-DHCP01` aangemaakt, maar niet gerepliceerd naar `SRV-DHCP02`. Zodra `SRV-DHCP02` de client bedient, geeft deze een willekeurig ander IP. Draai `Invoke-DhcpServerv4FailoverReplication`.
- **Failover-relatie blijft op `COMMUNICATION INTERRUPTED` staan.** Controleer of de `DHCPServer`-service op beide servers draait, of TCP-poort 647 openstaat (`Test-NetConnection SRV-DHCP02 -Port 647`) en of de systeemtijd op beide servers minder dan 1 minuut verschilt.
- **Clients in een ander VLAN krijgen geen adres bij uitval van de primaire DHCP-server.** Op de router of Layer 3-switch stond alleen het IP-adres van `SRV-DHCP01` als `ip helper-address`. Voeg ook een tweede `ip helper-address` toe voor `SRV-DHCP02`.
- **Foutmelding dat de scope al bestaat op de partner bij het opzetten van Failover.** Verwijder eerst de lege/dubbele scope op de partner-server of schakel een oude split-scope uit voordat je `Add-DhcpServerv4Failover` uitvoert.

## Controle achteraf

1. Controleer op beide servers met `Get-DhcpServerv4Failover` dat `State` op `Normal` staat.
2. Vergelijk reserveringen en opties op beide servers (`Get-DhcpServerv4Reservation -ComputerName SRV-DHCP01 -ScopeId 10.10.20.0` en idem voor `SRV-DHCP02`).
3. Test de failover gecontroleerd in een onderhoudsvenster: stop tijdelijk `DHCPServer` op `SRV-DHCP01`, voer op een testclient `ipconfig /release` en `ipconfig /renew` uit, controleer dat `SRV-DHCP02` een geldig adres levert en start `SRV-DHCP01` weer.

---
id: dns-forwarders-conditional-reverse-lookup
title: Windows DNS: Forwarders, Conditional Forwarders en Reverse Lookup-zones
category: windows-server
subcategory: DNS
description: Externe naamresolutie inrichten met forwarders en root hints, domeinspecifieke doorsturing met conditional forwarders en IP-naar-naam-omzetting (PTR) met reverse lookup-zones in Windows Server DNS.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [DNS, PowerShell, Active Directory, Windows Server]
tags: [dns, forwarder, conditional forwarder, root hints, reverse lookup, ptr, in-addr.arpa, ip6.arpa, Add-DnsServerForwarder, Add-DnsServerConditionalForwarderZone, Add-DnsServerPrimaryZone, Add-DnsServerResourceRecordPtr, scavenging, aging, Resolve-DnsName, split-brain dns, naamresolutie]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [dns-server-zones-records, dns-resolving-proces, dns-recordtypen-uitleg, dns-werkt-niet-diagnosepad, nslookup-dig, ad-ds-forest-installeren]
rights: Lid van de groep DNSAdmins of Domain Admins (voor AD-geïntegreerde zones)
status: official
errorcodes: []
source: Microsoft Learn - DnsServer PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/dnsserver/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - DNS in Windows Server | https://learn.microsoft.com/en-us/windows-server/networking/dns/dns-top | official | niet live gecontroleerd (2026-12)
---
## Doel

Een interne Active Directory DNS-server beheert zijn eigen domeinzone (zoals `contoso.local`), maar moet ook vragen oplossen die hij niet zelf host: publieke internetdomeinen, domeinen van een partnerorganisatie over een VPN-tunnel én het vertalen van IP-adressen terug naar hostnamen (PTR). In dit artikel richt je **Forwarders**, **Root Hints**, **Conditional Forwarders** en **Reverse Lookup-zones** in met PowerShell.

## Forwarders, Root Hints en Conditional Forwarders vergeleken

| Mechanisme | Wanneer gebruikt door DNS-server? | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| **Forwarder** | Voor alle onbekende externe namen die niet in een lokale zone of conditional forwarder staan. | Snelle respons via grote upstream-cache; firewall hoeft UDP/TCP 53 alleen naar de forwarder open te zetten. | Afhankelijk van de gekozen upstream DNS-server (configureer altijd minstens twee IP's). |
| **Root Hints** | Als er geen forwarders zijn ingesteld of als geen enkele forwarder reageert (en `UseRootHint` aan staat). | Geen afhankelijkheid van één externe DNS-aanbieder; vraagt zelf vanaf de root-servers (`.`) naar beneden. | DNS-server moet rechtstreeks UDP/TCP 53 naar internet mogen versturen. |
| **Conditional Forwarder** | Alleen voor **één specifiek opgegeven domein** (bijv. `partner.local` of een Azure Private DNS-zone). | Stuurt specifieke interne/partnerdomeinen direct naar de juiste gezaghebbende DNS-servers zonder ze op internet te zoeken. | Gebruik `-ReplicationScope Domain` of `Forest` zodat alle AD DNS-servers de regel automatisch overnemen. |

> [!TIP] Zet publieke DNS-servers zoals `1.1.1.1` of `9.9.9.9` **uitsluitend** als DNS-forwarder op je Windows DNS-server — nooit op de netwerkkaart van clients of domeincontrollers zelf. Clients moeten altijd interne AD DNS-servers aanspreken.

## Stap 1: Forwarders en Root Hints bekijken en configureren

Bekijk de huidige forwarders en controleer of Root Hints aanwezig zijn:

```powershell safe
Get-DnsServerForwarder
Get-DnsServerRootHint | Select-Object -First 5
```

Stel twee betrouwbare externe forwarders in (vervangt bestaande lijst; `-UseRootHint $true` houdt Root Hints actief als noodfallback):

```powershell change admin
Set-DnsServerForwarder -IPAddress 1.1.1.1, 9.9.9.9 -UseRootHint $true
```

Wil je een extra forwarder toevoegen zonder de huidige lijst te overschrijven, gebruik dan `Add-DnsServerForwarder`:

```powershell change admin
Add-DnsServerForwarder -IPAddress 10.10.10.1 -PassThru
```

## Stap 2: Conditional Forwarder aanmaken

Stel dat je via een site-to-site VPN of AD-trust systemen in het domein `partner.local` moet bereiken, waarvan de DNS-servers draaien op `10.20.10.10` en `10.20.10.11`. Maak een AD-geïntegreerde Conditional Forwarder aan:

```powershell change admin
Add-DnsServerConditionalForwarderZone -Name 'partner.local' `
  -MasterServers 10.20.10.10, 10.20.10.11 `
  -ReplicationScope Domain
```

Opties uitgelegd:
- `-Name`: het exacte doel-domein waarvoor queries worden doorgestuurd.
- `-MasterServers`: een of meer IP-adressen van de doel-DNS-servers (liefst minstens twee voor redundantie).
- `-ReplicationScope`: `Domain` (alle DNS-servers in dit domein) of `Forest` (alle DNS-servers in het hele forest). Zonder deze parameter blijft de conditional forwarder alleen lokaal op één server staan.

## Stap 3: Reverse Lookup-zone en PTR-records inrichten

Een **Reverse Lookup-zone** vertaalt een IP-adres terug naar een hostnaam via **PTR-records**. Voor IPv4 worden de netwerk-octetten omgekeerd onder `.in-addr.arpa`: het subnet `10.10.20.0/24` krijgt dus de zonenaam `20.10.10.in-addr.arpa`.

Waarom zijn Reverse Lookup-zones nuttig?
- `nslookup` toont de echte naam van de DNS-server in plaats van `Server: UnKnown`.
- Beheer-, logging- en SIEM-tools kunnen IP-adressen direct vertalen naar leesbare hostnamen.
- Bepaalde netwerkdiensten, mailservers en authenticatiecontroles verwachten geldige PTR-records.

Maak een AD-geïntegreerde Reverse Lookup-zone aan voor `10.10.20.0/24` (PowerShell zet het netwerkadres automatisch om naar `20.10.10.in-addr.arpa`):

```powershell change admin
Add-DnsServerPrimaryZone -NetworkId '10.10.20.0/24' `
  -ReplicationScope Domain `
  -DynamicUpdate Secure
```

Voeg handmatig een PTR-record toe voor een bestaande server (`10.10.20.15` naar `srv-app01.contoso.local`):

```powershell change admin
Add-DnsServerResourceRecordPtr -Name '15' `
  -ZoneName '20.10.10.in-addr.arpa' `
  -PtrDomainName 'srv-app01.contoso.local'
```

Of maak een nieuw A-record direct **inclusief** bijbehorend PTR-record aan (vereist dat de reverse lookup-zone al bestaat):

```powershell change admin
Add-DnsServerResourceRecordA -Name 'srv-app02' `
  -ZoneName 'contoso.local' `
  -IPv4Address '10.10.20.16' `
  -CreatePtr
```

## Kort over Aging en Scavenging

In dynamische zones (waar Windows-clients en DHCP zelf A- en PTR-records registreren) blijven oude records van uitgefaseerde pc's vaak achter. Met **Aging** (op de zone) en **Scavenging** (op de server) ruimt DNS verouderde dynamische records automatisch op.

Controleer de huidige scavenging-status:

```powershell safe
Get-DnsServerScavenging
Get-DnsServerZoneAging -Name 'contoso.local'
```

> [!LET OP] Schakel de daadwerkelijke **Scavenging-taak** (`Set-DnsServerScavenging -ScavengingState $true`) altijd maar op **één** DNS-server binnen je Active Directory-domein in, zodat meerdere DC's elkaar niet onnodig in de weg zitten. Statische records zonder tijdstempel worden door scavenging met rust gelaten.

## Voorbeelduitvoer

Test van zowel een Reverse Lookup (PTR) als een Conditional Forwarder met `Resolve-DnsName`:

```powershell safe
Resolve-DnsName -Name '10.10.20.15' -Type PTR -Server 'SRV-DC01'
Resolve-DnsName -Name 'app.partner.local' -Type A -Server 'SRV-DC01'
```

```text output
Name                           Type   TTL   Section    NameHost
----                           ----   ---   -------    --------
15.20.10.in-addr.arpa          PTR    3600  Answer     srv-app01.contoso.local


Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
app.partner.local                              A      1200  Answer     10.20.10.45
```

## Veelvoorkomende fouten

- **`nslookup` meldt `Default Server: UnKnown`.** De Reverse Lookup-zone voor het subnet van je DNS-server ontbreekt, of het PTR-record van de DNS-server zelf staat er niet in. Maak de reverse zone aan en voeg het PTR-record voor de DC toe (of draai `ipconfig /registerdns` op de DC).
- **Conditional Forwarder geeft een time-out of `Unable to resolve` bij aanmaken.** De firewall blokkeert UDP/TCP-poort 53 over de VPN-tunnel richting de doel-DNS-server, of de doelserver staat recursie/queries vanaf jouw bron-IP niet toe. Test eerst met `Test-NetConnection 10.20.10.10 -Port 53`.
- **Conditional Forwarder werkt maar op één domeincontroller.** Bij het aanmaken is `-ReplicationScope` vergeten, waardoor hij alleen lokaal op één server staat. Sla de conditional forwarder op in Active Directory (`Domain` of `Forest`).
- **Externe domeinen laden traag of wisselend.** Eén van de ingestelde forwarders is onbereikbaar; DNS wacht eerst op de time-out van de eerste forwarder voordat hij de tweede probeert. Verwijder dode forwarders met `Remove-DnsServerForwarder` en test elke forwarder afzonderlijk.
- **`-CreatePtr` mislukt bij het aanmaken van een A-record.** De bijbehorende Reverse Lookup-zone voor dat IP-subnet bestaat nog niet. Maak eerst de zone aan met `Add-DnsServerPrimaryZone -NetworkId ...`.

## Controle achteraf

1. Test externe naamresolutie vanaf een client en vanaf de DNS-server: `Resolve-DnsName www.microsoft.com -Server SRV-DC01`.
2. Test elke Conditional Forwarder op **alle** domeincontrollers om te bevestigen dat de AD-replicatie is gelukt.
3. Test een Reverse Lookup voor je servers met `Resolve-DnsName 10.10.20.15 -Type PTR` en open `nslookup` om te controleren dat je DNS-server met zijn FQDN verschijnt.
4. Controleer de lijst met zones en forwarders met `Get-DnsServerZone` en `Get-DnsServerForwarder`.

---
id: gpo-troubleshooting-loopback-wmi-filters
title: GPO troubleshooting: verwerkingsvolgorde, Loopback Processing en WMI-filters
category: windows-server
subcategory: Groepsbeleid
description: Systematisch diagnosepad voor Group Policy-problemen met LSDOU-volgorde, Security Filtering (Authenticated Users), WMI-filters, Loopback Processing (Replace en Merge), gpresult en het Group Policy Operational-logboek.
kind: troubleshooting
platform: Windows Server 2016/2019/2022, Windows 10/11
difficulty: gevorderd
tech: [Group Policy, Active Directory, PowerShell, WMI, gpresult]
tags: [gpo, group policy, groepsbeleid, troubleshooting, lsdou, loopback, loopback processing, replace, merge, wmi filter, wql, security filtering, authenticated users, domain computers, gpresult, gpupdate, rsop, Get-GPResultantSetOfPolicy, block inheritance, enforced, slow link, sysvol, rds, 1058, 1030, 1129]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [gpo-beheer-powershell, gpupdate-gpresult, ad-replicatie-repadmin-dcdiag, rds-rollen-licenties-concept, powershell-cim-wmi-systeeminventaris, event-viewer-get-winevent-wevtutil]
rights: Lokale administrator (voor computer-RSoP met gpresult /h); Domain Admins of gedelegeerde GPMC-rechten (voor GPO- en WMI-filterbeheer)
status: official
errorcodes: [1058, 1030, 1129]
source: Microsoft Learn - Group Policy processing and precedence | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn581922(v=ws.11) | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Configure user Group Policy loopback processing mode | https://learn.microsoft.com/en-us/troubleshoot/windows-server/group-policy/loopback-processing-of-group-policy | official | niet live gecontroleerd (2026-12)
---
## Doel

Een Group Policy Object (GPO) dat niet wordt toegepast — of juist onbedoeld op de verkeerde computers of gebruikers landt — behoort tot de meest voorkomende storingen in Windows-domeinen. Omdat GPO's worden beïnvloed door erfvolgorde, Security Filtering, WMI-filters, Loopback Processing en SYSVOL-replicatie, helpt een vast diagnosepad je de echte oorzaak snel te vinden in plaats van te gokken.

## Verwerkingsvolgorde (LSDOU), Block Inheritance en Enforced

Windows verwerkt GPO's in vaste volgorde van algemeen naar specifiek (**LSDOU**). Bij conflicterende instellingen wint het beleid dat als **laatste** wordt toegepast:

1. **L — Local:** lokaal groepsbeleid op de computer zelf.
2. **S — Site:** GPO's gekoppeld aan de Active Directory-site van de computer.
3. **D — Domain:** GPO's gekoppeld op domeinniveau.
4. **OU — Organizational Unit:** van de bovenste (parent) OU naar de diepste (child) OU. Binnen dezelfde OU geldt de **Link Order**: het **laagste** nummer (`1`) heeft de hoogste prioriteit en overschrijft hogere nummers.

Twee uitzonderingen op LSDOU:
- **Block Inheritance** (op een OU): blokkeert alle overgeërfde GPO's van hogere niveaus.
- **Enforced** (op een GPO-link): negeert *Block Inheritance* en wint altijd van GPO's op lagere niveaus. Gebruik *Enforced* spaarzaam, anders wordt de uiteindelijke uitkomst lastig te overzien.

## Loopback Processing: Replace versus Merge

Standaard ontvangt een gebruiker alleen de **User Configuration** van GPO's die gekoppeld zijn aan de OU waarin zijn **gebruikersaccount** staat. Op een **Remote Desktop-server (RDS)**, kiosk-pc of klassikale computer wil je echter vaak dat gebruikersinstellingen (zoals beperkte startmenu's, printers of omleidingen) worden bepaald door de **computer** waarop wordt ingelogd.

Daarvoor schakel je **Loopback Processing** in op een GPO gekoppeld aan de **computer-OU**:
`Computer Configuration > Policies > Administrative Templates > System > Group Policy > Configure user Group Policy loopback processing mode`

| Modus | Gedrag | Wanneer gebruiken? |
| --- | --- | --- |
| **Replace** | Negeert de normale gebruikers-GPO's uit de gebruikers-OU volledig; alleen de *User Configuration* van GPO's op de computer-OU wordt toegepast. | Kiosk-pc's, examen- of vergadercomputers en streng afgeschermde RDS-servers waar geen normale kantoor-GPO's mogen lekken. |
| **Merge** | Past eerst de normale gebruikers-GPO's toe en daarna de *User Configuration* van de computer-OU. Bij conflicten wint de computer-OU. | RDS-servers waar gebruikers hun reguliere instellingen behouden, aangevuld met enkele specifieke RDS-aanpassingen. |

## WMI-filters bouwen en vooraf testen

Met een **WMI-filter** koppel je een WQL-query (meestal in namespace `root\CIMv2`) aan een GPO. Alleen computers waarvoor de query minstens één resultaat oplevert (`True`) passen de GPO toe.

Veelgebruikte praktijkvoorbeelden:

| Doelgroep | WQL-query (`root\CIMv2`) |
| --- | --- |
| **Alleen de PDC Emulator (bijv. voor NTP-GPO)** | `SELECT * FROM Win32_ComputerSystem WHERE DomainRole = 5` |
| **Alleen werkstations (geen servers)** | `SELECT * FROM Win32_OperatingSystem WHERE ProductType = "1"` |
| **Alleen Member Servers (geen DC's)** | `SELECT * FROM Win32_OperatingSystem WHERE ProductType = "3"` |
| **Alleen Windows 11-werkstations (build 22000+)** | `SELECT Version, ProductType FROM Win32_OperatingSystem WHERE Version LIKE "10.0.2%" AND ProductType = "1"` |

Test een WMI-query **altijd eerst** veilig met PowerShell op een doelcomputer voordat je het filter aan een productie-GPO koppelt:

```powershell safe
Get-CimInstance -Namespace 'root\cimv2' -Query 'SELECT Version, ProductType FROM Win32_OperatingSystem WHERE Version LIKE "10.0.2%" AND ProductType = "1"'
```

> [!LET OP] Elk gekoppeld WMI-filter wordt bij elke GPO-verversing opnieuw geëvalueerd en vertraagt het aanmelden als de query zwaar is. Gebruik nooit `Win32_Product` in een WMI-filter en kies waar mogelijk eerst voor een schone OU-structuur of Security Filtering.

## Stapsgewijs diagnosepad

### Stap 1: Resultant Set of Policy (RSoP) opvragen op de client

Open een verhoogde terminal op de getroffen pc (als de gebruiker of met `/user`) en maak een volledig HTML-rapport voor zowel computer- als gebruikersbeleid:

```cmd safe admin
gpresult /h C:\Temp\gpo-rapport.html /f
```

Of bekijk direct in de console welke GPO's zijn toegepast én welke zijn **uitgefilterd**:

```cmd safe admin
gpresult /r /scope:computer
gpresult /r /scope:user
```

**Beslismoment:**
- Staat de verwachte GPO onder **Applied Group Policy Objects**, maar werkt de instelling toch niet? Open `C:\Temp\gpo-rapport.html` en controleer onder **Winning GPO** of een andere GPO dezelfde instelling overschrijft (LSDOU / Link Order).
- Staat de GPO onder **The following GPOs were not applied because they were filtered out**? Lees de reden:
  - `Filtering: Denied (Security)` -> ga naar **Stap 2**.
  - `Filtering: Denied (WMI Filter)` -> test de WQL-query uit het WMI-filter op deze machine met `Get-CimInstance`.
  - `Filtering: Empty` of `Disabled` -> controleer of de instellingen in het juiste deel (Computer vs. User) staan en of dat deel niet is uitgeschakeld.
- Komt de GPO helemaal niet voor in de lijst? Controleer de OU-locatie van computer/gebruiker, of de link is ingeschakeld (*Link Enabled*), of *Block Inheritance* actief is, of ga naar **Stap 3** (replicatie/netwerk).

### Stap 2: Security Filtering en de MS16-072-leesrechten controleren

Als je een **User GPO** met Security Filtering beperkt tot één beveiligingsgroep (bijv. `GG-Verkoop`) en **Authenticated Users** verwijdert, stopt de GPO met werken! Sinds beveiligingsupdate MS16-072 haalt het **computeraccount** de GPO-bestanden eerst op uit SYSVOL.

Controleer daarom de machtigingen van de GPO via PowerShell:

```powershell safe
Get-GPPermission -Name 'GPO-Verkoop-Printers' -All |
  Select-Object Trustee, Permission
```

De oplossing: laat de doelgroep (`GG-Verkoop`) staan op **Read + Apply Group Policy**, en voeg op het tabblad **Delegation** (of via PowerShell) expliciet **Read** (zonder Apply) toe voor **Authenticated Users** of **Domain Computers**:

```powershell change admin
Set-GPPermission -Name 'GPO-Verkoop-Printers' `
  -TargetName 'Domain Computers' `
  -TargetType Group `
  -PermissionLevel GpoRead
```

### Stap 3: AD-versie en SYSVOL-versie vergelijken

Een GPO bestaat uit twee delen: het object in Active Directory (**GPC**) en de bestanden in `\\contoso.local\SYSVOL` (**GPT**). Als de versienummers ongelijk zijn, hapert DFSR/SYSVOL-replicatie.

```powershell safe
Get-GPO -Name 'GPO-RDS-Loopback' |
  Select-Object DisplayName, GpoStatus,
    @{Name='CompDS';Expression={$_.Computer.DSVersion}},
    @{Name='CompSysvol';Expression={$_.Computer.SysvolVersion}},
    @{Name='UserDS';Expression={$_.User.DSVersion}},
    @{Name='UserSysvol';Expression={$_.User.SysvolVersion}}
```

Zijn `DSVersion` en `SysvolVersion` ongelijk, onderzoek dan eerst de AD- en SYSVOL-replicatie met `repadmin /replsummary` en `dcdiag /test:DFSREvent`.

### Stap 4: Group Policy-logboek inspecteren

Lees de meest recente fouten en waarschuwingen uit het specifieke Group Policy Operational-logboek op de client:

```powershell safe admin
Get-WinEvent -LogName 'Microsoft-Windows-GroupPolicy/Operational' -MaxEvents 30 |
  Where-Object { $_.LevelDisplayName -in 'Error', 'Warning' } |
  Select-Object TimeCreated, Id, LevelDisplayName, Message |
  Format-Table -Wrap
```

Veelvoorkomende systeemfouten (System-logboek, bron `GroupPolicy`):
- **Event ID `1058`:** Windows kan `gpt.ini` niet lezen uit SYSVOL (vaak ontbrekende Read-rechten door MS16-072, SYSVOL-probleem of geblokkeerde SMB/poort 445).
- **Event ID `1030`:** opvragen van de GPO-lijst bij de DC mislukt (DNS, LDAP of Kerberos-probleem).
- **Event ID `1129`:** verwerking mislukt door gebrek aan netwerkverbinding met een domeincontroller tijdens het opstarten.

## Voorbeelduitvoer

Fragment van `gpresult /r /scope:user` op een RDS-server waarop Loopback Processing actief is en twee GPO's zijn uitgefilterd:

```text output
USER SETTINGS
--------------
    CN=Jan de Vries,OU=Verkoop,OU=Gebruikers,DC=contoso,DC=local
    Last time Group Policy was applied: 1-12-2026 at 09:50:14
    Group Policy was applied from:      srv-dc01.contoso.local
    Group Policy slow link threshold:   500 kbps
    Domain Name:                        CONTOSO
    Domain Type:                        Windows 2008 or later

    Applied Group Policy Objects
    -----------------------------
        GPO-RDS-Loopback-Replace
        GPO-RDS-Startmenu-Beperkt

    The following GPOs were not applied because they were filtered out
    -------------------------------------------------------------------
        GPO-Verkoop-Printers
            Filtering:  Denied (Security)

        GPO-Win11-Taakbalk
            Filtering:  Denied (WMI Filter)
```

## Veelvoorkomende fouten

- **`Authenticated Users` verwijderd bij Security Filtering van een User GPO.** Zonder `Read`-rechten voor `Domain Computers` of `Authenticated Users` faalt de GPO met `Denied (Security)` of Event ID `1058`.
- **Loopback Processing ingesteld, maar User-instellingen staan in een GPO op de gebruikers-OU.** Bij Loopback (`Replace`) kijkt Windows naar de *User Configuration* van GPO's op de **computer-OU** (de OU waar de RDS-server of kiosk-pc in staat).
- **GPO past pas na de tweede herstart toe door Fast Logon Optimization.** Windows wacht bij het opstarten niet altijd op het netwerk voordat het inlogscherm verschijnt. Voor kritieke opstart-GPO's (zoals software-uitrol of schijfverbindingen) kun je het beleid *Always wait for the network at computer startup and logon* inschakelen.
- **Nieuwe groepslidmaatschappen werken niet direct voor een Computer GPO.** Een computeraccount ververst zijn Kerberos-groepslidmaatschappen pas na een herstart of na `klist -li 0x3e7 purge` gevolgd door `gpupdate /force`.

## Controle achteraf

1. Draai `gpupdate /force` op de doelcomputer (of herstart bij computer-opstartbeleid) en controleer dat zowel Computer- als User-beleid zonder foutmelding slagen.
2. Genereer opnieuw `gpresult /h C:\Temp\gpo-rapport.html /f` en verifieer dat de beoogde GPO onder **Applied** staat en als **Winning GPO** wordt getoond bij de instelling.
3. Controleer dat er geen nieuwe fouten (`1058`, `1030`, `1129`) verschijnen in het Group Policy-logboek.

---
id: windows-server-core-sconfig
title: Windows Server Core beheren met sconfig, PowerShell en extern beheer
category: windows-server
subcategory: Serverbeheer
description: Basisconfiguratie van een Windows Server Core-installatie zonder GUI met sconfig, netwerk- en domeinkoppeling via PowerShell, en beheer op afstand met WinRM, RSAT en Windows Admin Center.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server Core, sconfig, PowerShell, WinRM, RSAT]
tags: [server core, windows server core, sconfig, headless, zonder gui, minimale installatie, ip instellen, New-NetIPAddress, Rename-Computer, Add-Computer, Set-DnsClientServerAddress, winrm, Enable-PSRemoting, rsat, windows admin center, firewall, Install-WindowsFeature, shutdown, herstarten]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [windows-server-rollen-installeren, windows-admin-center-concept, powershell-remoting-invoke-command, windows-firewall-regels, hardening-checklist-windows-linux, remote-desktop-inschakelen-gebruiken]
rights: Lokale administrator (voor systeemconfiguratie) en Domain Admins of gedelegeerde rechten (voor domeinkoppeling)
status: official
errorcodes: []
source: Microsoft Learn - Server Core overview | https://learn.microsoft.com/en-us/windows-server/administration/server-core/what-is-server-core | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Configure a Server Core installation with SConfig | https://learn.microsoft.com/en-us/windows-server/administration/server-core/server-core-sconfig | official | niet live gecontroleerd (2026-12)
---
## Doel

**Windows Server Core** is de minimale installatie-optie van Windows Server zonder lokale grafische bureaubladomgeving (*Desktop Experience*). Er zijn geen Verkenner, startmenu of lokale Server Manager. Dat levert belangrijke voordelen op voor productieservers (zoals domeincontrollers, DNS-, DHCP-, Hyper-V- en fileservers):

- **Kleiner aanvalsoppervlak:** minder grafische componenten en browsers betekent minder potentiële kwetsbaarheden.
- **Minder updates en herstarts:** beveiligingspatches voor GUI-onderdelen zijn niet van toepassing.
- **Lager resourceverbruik:** minder geheugen- en schijfgebruik dan Desktop Experience.

> [!INFO] Sinds Windows Server 2016 kun je na installatie **niet** meer wisselen tussen Server Core en Desktop Experience. Maak deze keuze bewust tijdens de installatie. Een Server Core-machine beheer je na de eerste inrichting voornamelijk op afstand via PowerShell Remoting, RSAT of Windows Admin Center.

## Eerste inrichting met `sconfig`

In **Windows Server 2022** start `sconfig` na het aanmelden automatisch in een PowerShell-venster. In **Windows Server 2019** start je `sconfig` handmatig vanuit de opdrachtprompt (`cmd`).

| Optie | Onderdeel | Waarvoor gebruik je het? |
| --- | --- | --- |
| `1` | Domain/Workgroup | Server toevoegen aan een Active Directory-domein of werkgroep. |
| `2` | Computer name | Hostnaam instellen (bijv. `SRV-CORE01`; vereist herstart). |
| `3` | Add local administrator | Extra lokaal of domeinbeheeraccount toevoegen. |
| `4` | Configure remote management | Extern beheer via PowerShell, Server Manager en ping (ICMP) toestaan. |
| `5` | Update settings | Updatebeleid kiezen (automatisch, alleen downloaden of handmatig). |
| `6` | Install updates | Direct Windows Updates zoeken en installeren. |
| `7` | Remote Desktop | RDP inschakelen (kies bij voorkeur voor Network Level Authentication). |
| `8` | Network settings | Netwerkadapter kiezen, statisch IP-adres, subnetmasker, gateway en DNS instellen. |
| `9` | Date and time | Datum, tijd en tijdzone aanpassen (opent een klein venster `timedate.cpl`). |
| `10` | Telemetry settings | Diagnostische gegevensinstellingen aanpassen. |
| `11` | Windows activation | Productsleutel invoeren en Windows activeren. |
| `12`–`14` | Log off / Restart / Shut down | Afmelden, netjes herstarten of afsluiten. |
| `15` | Exit to command line (PowerShell) | Terugkeren naar de PowerShell-prompt (typ `sconfig` om weer te openen). |

Wil je op Windows Server 2022 voorkomen dat `sconfig` automatisch opent bij elke aanmelding (zodat je direct een PowerShell-prompt krijgt):

```powershell change admin
Set-SConfig -AutoLaunch $false
```

> [!VERIFIEER] De cmdlet `Set-SConfig -AutoLaunch` is beschikbaar vanaf Windows Server 2022 (waar `sconfig` in PowerShell is herschreven). Op Windows Server 2019 is `sconfig` een los script en start het niet automatisch.

## Dezelfde basisconfiguratie met PowerShell

Voor herhaalbare uitrol of sneller beheer kun je de volledige basisinrichting direct vanuit PowerShell uitvoeren (kies optie `15` in `sconfig`).

### 1. Netwerkkaart, statisch IP-adres en DNS instellen

Bekijk eerst de naam (`InterfaceAlias`) en het huidige adres van de netwerkadapter:

```powershell safe
Get-NetAdapter | Select-Object Name, Status, MacAddress, LinkSpeed
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

Stel statisch IPv4-adres, standaardgateway en interne DNS-servers in (vervang `Ethernet0` en de IP-adressen door jouw waarden):

```powershell change admin
New-NetIPAddress -InterfaceAlias 'Ethernet0' `
  -IPAddress '10.10.10.25' `
  -PrefixLength 24 `
  -DefaultGateway '10.10.10.1'

Set-DnsClientServerAddress -InterfaceAlias 'Ethernet0' `
  -ServerAddresses ('10.10.10.10', '10.10.10.11')
```

### 2. Tijdzone, hostnaam en domeinkoppeling

Stel de juiste tijdzone in, hernoem de server en koppel aan het domein (beide vragen om een herstart):

```powershell change admin
Set-TimeZone -Id 'W. Europe Standard Time'
Rename-Computer -NewName 'SRV-CORE01' -Restart
```

Na het herstarten koppel je de server aan het Active Directory-domein:

```powershell change admin
Add-Computer -DomainName 'contoso.local' -Credential (Get-Credential) -Restart
```

### 3. Extern beheer inschakelen (WinRM, RSAT en Windows Admin Center)

PowerShell Remoting (WinRM) staat standaard al aan op Windows Server, maar je kunt het expliciet verifiëren of herstellen. Schakel daarnaast alleen de firewallgroepen in die je voor extern beheer vanaf een beheerstation nodig hebt:

```powershell change admin
Enable-PSRemoting -Force
Enable-NetFirewallRule -DisplayGroup 'Windows Remote Management'
Enable-NetFirewallRule -DisplayGroup 'Remote Event Log Management'
```

### 4. Rollen installeren

Installeer rollen en eventuele CLI-/PowerShell-beheertools direct vanaf de server (of op afstand via `Invoke-Command`):

```powershell change admin
Install-WindowsFeature -Name DNS, DHCP -IncludeManagementTools
```

### Noodtip: consolevenster per ongeluk gesloten

Heb je het enige PowerShell- of CMD-venster gesloten en zie je alleen een zwart scherm?
1. Druk op `Ctrl+Alt+Del` (in een VM via het hypervisor-menu *Send Ctrl+Alt+Del*).
2. Kies **Task Manager**.
3. Klik op **File > Run new task** en start `powershell` of `sconfig`.

## Voorbeelduitvoer

Startscherm van `sconfig` op een ingerichte Windows Server 2022 Core-server:

```text output
===============================================================================
                        Server Configuration
===============================================================================
1) Domain/workgroup:                    Domain: contoso.local
2) Computer name:                       SRV-CORE01
3) Add local administrator
4) Configure remote management:         Enabled
5) Update settings:                     DownloadOnly
6) Install updates
7) Remote Desktop:                      Enabled (NLA)
8) Network settings
9) Date and time
10) Telemetry settings:                 Security
11) Windows activation
12) Log off user
13) Restart server
14) Shut down server
15) Exit to command line (PowerShell)

Enter number to select an option:
```

## Veelvoorkomende fouten

- **Domeinkoppeling (`Add-Computer`) mislukt met melding dat het domein niet gevonden kan worden.** De DNS-instelling van de netwerkkaart wijst nog naar DHCP of een publieke DNS-server in plaats van naar de interne AD DNS-server. Controleer met `Get-DnsClientServerAddress` en test `Resolve-DnsName contoso.local`.
- **Fout bij `New-NetIPAddress` dat het adres of de gateway al bestaat.** Verwijder eerst een oud statisch IP-adres (`Remove-NetIPAddress`) of schakel DHCP uit op de interface (`Set-NetIPInterface -InterfaceAlias 'Ethernet0' -Dhcp Disabled`) voordat je het nieuwe adres instelt.
- **Server Manager of RSAT vanaf een beheerwerkstation meldt `RPC Server unavailable` of `WinRM cannot process the request`.** De netwerkverbinding op de Server Core-host staat mogelijk op het profiel `Public` in plaats van `Domain`/`Private`, waardoor de Windows Firewall extern beheer blokkeert. Controleer met `Get-NetConnectionProfile`.
- **Verwachting dat lokale MMC-consoles zoals `diskmgmt.msc` of `eventvwr.msc` lokaal openen.** Server Core bevat deze GUI-snap-ins niet. Beheer ze vanaf een beheerstation met RSAT, via Windows Admin Center of met PowerShell (`Get-Disk`, `Get-WinEvent`).

## Controle achteraf

1. Controleer IP-configuratie en DNS met `Get-NetIPConfiguration` en test domeinbereikbaarheid met `Test-ComputerSecureChannel`.
2. Test vanaf een beheerwerkstation of extern beheer werkt met `Enter-PSSession -ComputerName SRV-CORE01` en voeg de server toe aan **Server Manager** of **Windows Admin Center**.
3. Controleer dat alle kritieke Windows Updates zijn geïnstalleerd (via `sconfig` optie `6`) en dat de juiste rollen draaien met `Get-WindowsFeature | Where-Object Installed`.

---
id: windows-server-storage-spaces-dedup
title: Windows Server Storage Spaces en Data Deduplication inrichten
category: windows-server
subcategory: Bestandsdiensten
description: Fysieke schijven bundelen tot een Storage Pool met veerkrachtige virtuele schijven (Simple, Mirror, Parity) via Storage Spaces, en opslagruimte besparen met Data Deduplication op een Windows Server-fileserver.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Storage Spaces, Data Deduplication, PowerShell, NTFS, ReFS, Windows Server]
tags: [storage spaces, storage pool, virtual disk, mirror, parity, simple, thin provisioning, fixed, data deduplication, deduplicatie, dedup, FS-Data-Deduplication, New-StoragePool, New-VirtualDisk, Enable-DedupVolume, Start-DedupJob, Get-DedupStatus, ddpeval, opslag, fileserver, software raid]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [fileserver-agdlp-smbshare, windows-server-rollen-installeren, raid-niveaus-0-1-5-6-10-vergelijking, capaciteitsplanning, windows-diskpart-schijfbeheer, windows-server-backup-wbadmin]
rights: Lokale administrator op de bestandsserver
status: official
errorcodes: []
source: Microsoft Learn - Storage Spaces overview | https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Understand Data Deduplication | https://learn.microsoft.com/en-us/windows-server/storage/data-deduplication/understand | official | niet live gecontroleerd (2026-12)
---
## Doel

Op een Windows Server-bestandsserver wil je opslag zowel **betrouwbaar** als **efficiënt** inrichten. Dit artikel behandelt twee ingebouwde opslagfuncties van Windows Server die vaak samen worden ingezet:

1. **Storage Spaces:** bundelt losse fysieke schijven softwarematig in een **Storage Pool** en maakt daarop fouttolerante virtuele schijven aan (vergelijkbaar met RAID, maar flexibeler uit te breiden).
2. **Data Deduplication:** bespaart aanzienlijk veel schijfruimte door dubbele datablokken op een datavolume maar één keer op te slaan.

## Deel 1: Storage Spaces — opbouw en redundantietypen

Storage Spaces werkt in vier lagen:
1. **Fysieke schijven:** ongeformatteerde schijven zonder partities, rechtstreeks aangesloten via SATA/SAS/HBA (JBOD) — **niet** achter een hardware-RAID-controller.
2. **Storage Pool:** een gezamenlijke opslagcapaciteit gevormd uit meerdere fysieke schijven.
3. **Virtual Disk (Storage Space):** een logische schijf uit de pool met een gekozen redundantietype (*Resiliency*) en toewijzingsmethode (*Provisioning*: `Fixed` of `Thin`).
4. **Volume:** een GPT-partitie geformatteerd met **NTFS** of **ReFS** en voorzien van een schijfletter of koppelpunt.

| Resiliency-type | Vergelijkbaar met | Min. schijven | Fouttolerantie | Netto capaciteit | Beste inzet |
| --- | --- | --- | --- | --- | --- |
| **Simple** | RAID 0 | 1 | Geen (0 schijven) | 100% | Tijdelijke data / scratch; nooit voor belangrijke productiebestanden. |
| **Two-way Mirror** | RAID 1 / 10 | 2 | 1 schijf | 50% | Algemene fileshares en workloads met veel willekeurige lees-/schrijf-I/O. |
| **Three-way Mirror** | 3-weg mirror | 5 | 2 schijven | 33% | Kritieke data met hoge beschikbaarheidseis. |
| **Single Parity** | RAID 5 | 3 | 1 schijf | (N-1)/N | Archieven, media, ISO's en back-ups (lagere random-schrijfsnelheid). |
| **Dual Parity** | RAID 6 | 7 | 2 schijven | (N-2)/N | Grote archief- of back-upvolumes. |

Keuze tussen **Fixed** en **Thin provisioning**:
- **Fixed:** reserveert direct de volledige grootte in de pool. Voorspelbaar en voorkomt dat volumes onverwacht vastlopen door een volle pool.
- **Thin:** gebruikt in de pool alleen ruimte die daadwerkelijk is beschreven; je kunt later eenvoudig schijven aan de pool toevoegen. Monitor vrije poolcapaciteit actief om vollopen te voorkomen.

### Storage Pool, Virtual Disk en Volume aanmaken

1. Controleer welke fysieke schijven geschikt zijn (`CanPool` moet `True` zijn):

```powershell safe admin
Get-PhysicalDisk -CanPool $true |
  Select-Object FriendlyName, MediaType, BusType, @{Name='SizeGB';Expression={[math]::Round($_.Size/1GB,1)}}, OperationalStatus
```

2. Maak een Storage Pool aan met alle beschikbare schijven:

```powershell change admin
$disks = Get-PhysicalDisk -CanPool $true
New-StoragePool -FriendlyName 'Pool-Data01' `
  -StorageSubsystemFriendlyName 'Windows Storage*' `
  -PhysicalDisks $disks
```

3. Maak een **Mirror** Virtual Disk aan, initialiseer als GPT en formatteer als NTFS-volume (`E:`):

```powershell change admin
New-VirtualDisk -StoragePoolFriendlyName 'Pool-Data01' `
  -FriendlyName 'VDisk-Shares' `
  -ResiliencySettingName Mirror `
  -ProvisioningType Fixed `
  -Size 500GB

Get-VirtualDisk -FriendlyName 'VDisk-Shares' |
  Get-Disk |
  Initialize-Disk -PartitionStyle GPT -PassThru |
  New-Partition -DriveLetter E -UseMaximumSize |
  Format-Volume -FileSystem NTFS -NewFileSystemLabel 'Shares' -Confirm:$false
```

4. Status controleren en een defecte schijf vervangen:

```powershell safe admin
Get-StoragePool -FriendlyName 'Pool-Data01' | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size, AllocatedSize
Get-VirtualDisk -FriendlyName 'VDisk-Shares' | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, OperationalStatus
```

Bij een defecte schijf in een Mirror- of Parity-pool: voeg eerst een gezonde vervangende schijf toe (`Add-PhysicalDisk`), markeer de kapotte schijf als `Retired` (`Set-PhysicalDisk -Usage Retired`), herstel de virtuele schijf (`Repair-VirtualDisk -FriendlyName 'VDisk-Shares'`) en verwijder daarna de kapotte schijf met `Remove-PhysicalDisk`.

## Deel 2: Data Deduplication inrichten

**Data Deduplication** werkt *post-process* (achteraf via achtergrondtaken): bestanden worden opgesplitst in blokken (*chunks* van 32 tot 128 KB). Identieke chunks worden maar één keer opgeslagen in de verborgen map `System Volume Information\Dedup\ChunkStore` en vervangen door verwijzingen (*reparse points*).

| UsageType | Geschikt voor | Typische ruimtebesparing (indicatief) |
| --- | --- | --- |
| `Default` | Algemene bestandsserver (kantoorbestanden, gebruikersmappen, software-installers, ISO's) | Ca. 30%–50% |
| `HyperV` | VDI-opslag en VHDX-bibliotheken | Ca. 70%–90% |
| `Backup` | Gevirtualiseerde back-upopslag (DPM, back-upbestanden) | Ca. 60%–85% |

> [!WAARSCHUWING] Schakel Data Deduplication **nooit** in op het systeem- of opstartvolume (`C:\`, dit wordt niet ondersteund) en sluit mappen met live databases (zoals SQL Server of Exchange) of zwaar versleutelde bestanden uit. Op Windows Server 2016 werkt Data Deduplication alleen op NTFS; vanaf Windows Server 2019 wordt ook ReFS ondersteund.

### Data Deduplication installeren, inschatten en inschakelen

1. Installeer de functie `FS-Data-Deduplication`:

```powershell change admin
Install-WindowsFeature -Name FS-Data-Deduplication
```

2. Schat vóór inschakelen de verwachte ruimtewinst in met `ddpeval.exe` (leest alleen, wijzigt geen data):

```cmd safe admin
ddpeval.exe E:
```

3. Schakel Data Deduplication in op volume `E:` en stel een minimale bestandsleeftijd (standaard 3 dagen, zodat actief bewerkte bestanden met rust worden gelaten) en eventuele uitgesloten mappen in:

```powershell change admin
Enable-DedupVolume -Volume 'E:' -UsageType Default
Set-DedupVolume -Volume 'E:' -MinimumFileAgeDays 3 -ExcludeFolder 'E:\Databases'
```

4. Start handmatig een eerste optimalisatietaak en bekijk de voortgang en het geplande schema:

```powershell change admin
Start-DedupJob -Volume 'E:' -Type Optimization
```

```powershell safe admin
Get-DedupJob
Get-DedupStatus | Select-Object Volume, FreeSpace, SavedSpace, SavingsRate, OptimizedFilesCount
Get-DedupSchedule
```

De vier deduplicatie-jobtypen:
- **Optimization:** splitst bestanden ouder dan `MinimumFileAgeDays` op en verplaatst unieke chunks naar de ChunkStore.
- **GarbageCollection:** geeft schijfruimte definitief vrij van chunks die niet meer worden gebruikt nadat bestanden zijn verwijderd (draait standaard wekelijks).
- **Scrubbing:** controleert de integriteit van chunks in de ChunkStore en herstelt beschadigingen waar mogelijk.
- **Unoptimization:** draait deduplicatie volledig terug als je de functie van een volume wilt verwijderen (let op: vereist voldoende vrije schijfruimte voor de volledige ongecomprimeerde data!).

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-VirtualDisk` en `Get-DedupStatus` op bestandsserver `SRV-FS01`:

```text output
FriendlyName ResiliencySettingName OperationalStatus HealthStatus    Size
------------ --------------------- ----------------- ------------    ----
VDisk-Shares Mirror                OK                Healthy      500 GB


Volume               FreeSpace           SavedSpace SavingsRate OptimizedFilesCount
------               ---------           ---------- ----------- -------------------
E:                312458723328         184920145920          42              148320
```

In dit voorbeeld heeft Data Deduplication op volume `E:` `42%` schijfruimte bespaard (circa `172 GB` aan `SavedSpace` over `148.320` bestanden).

## Veelvoorkomende fouten

- **Fysieke schijven tonen `CanPool: False`.** Er staat nog een bestaande partitie of metadata op de schijf, of de schijf is een opstartschijf. Controleer eerst heel zorgvuldig met `Get-Disk` of er geen belangrijke data op staat, en wis een lege schijf pas daarna (`Clear-Disk -Number X -RemoveData` of `Reset-PhysicalDisk`).
- **Verwijderen van grote mappen levert niet direct vrije schijfruimte op.** De onderliggende chunks worden pas fysiek vrijgegeven wanneer de **GarbageCollection**-taak draait. Forceer deze zo nodig met `Start-DedupJob -Volume 'E:' -Type GarbageCollection -Full`.
- **Thin-provisioned Storage Pool raakt vol en volumes gaan offline.** Een thin virtual disk kan groter zijn geconfigureerd dan de fysieke pool. Voeg tijdig extra fysieke schijven toe aan de pool (`Add-PhysicalDisk`) en monitor `AllocatedSize` versus `Size`.
- **Storage Spaces gecombineerd met een hardware-RAID-controller.** Hardware-RAID verbergt de echte schijfstatus en kan tot ernstige prestatie- en herstelproblemen leiden. Stel de controller in op HBA/pass-through-modus of kies voor óf hardware-RAID óf Storage Spaces — niet beide tegelijk.

## Controle achteraf

1. Controleer met `Get-StoragePool`, `Get-VirtualDisk` en `Get-PhysicalDisk` dat alle onderdelen de status `Healthy` en `OK` hebben.
2. Controleer met `Get-DedupStatus` en `Get-DedupVolume` dat deduplicatie actief is op het juiste datavolume (`Enabled: True`), dat uitgesloten mappen correct zijn ingesteld en dat de geplande taken (`Get-DedupSchedule`) voor *BackgroundOptimization*, *WeeklyGarbageCollection* en *WeeklyScrubbing* ingeschakeld zijn.
3. Controleer dat je back-upoplossing (zoals Windows Server Backup) het gededupliceerde volume correct kan back-uppen en test een bestandsherstel.
